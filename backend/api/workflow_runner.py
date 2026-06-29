"""Real execution engine for the combined Engine + AI-Logic workflow graph.

Called by the ``run_workflow_worker`` management command. Walks the workflow's
node graph in topological order (reusing ``views._graph_to_steps``) and executes
each node:

* **Engine / orchestration** nodes (trigger, fetch, condition, approval, notify,
  integration, update) run as structured, side-effect-free steps that pass a
  shared ``context`` dict between nodes and log their intended action. No real
  Teams/ERP/CRM credentials are wired, so a web-triggered run cannot touch
  external systems.
* **AI** nodes do real work: ground the prompt with the lexical RAG
  (``views._retrieve_chunks``), screen input + output through the guardrails
  (``views._run_guardrails``), and call Claude via the Anthropic SDK.

Degrades gracefully: without ANTHROPIC_API_KEY the run still completes — AI
nodes are marked ``skipped`` with a clear note — so the orchestration demo stays
useful (mirrors the MinIO/Langfuse/heuristic fallbacks elsewhere in the app).
"""
import time
import json
import traceback

from django.conf import settings
from django.utils import timezone


# Node types that belong to the orchestration ("engine") layer.
_ENGINE_TYPES = {"trigger", "fetch", "condition", "approval", "notify", "integration", "update"}

# Per-AI-task system prompts, keyed by config.task.
_AI_SYSTEM = {
    "extract": "You extract structured fields from business documents. Return concise key/value findings.",
    "compare": "You compare a document against reference data (e.g. a purchase order) and report matches and discrepancies.",
    "detect": "You detect anomalies, fraud signals, or risks in the provided business data. Be specific and concise.",
    "explain": "You explain the risk or reasoning behind a decision in plain business language.",
    "summarize": "You write a short, clear summary of the provided information for a business reader.",
    "classify": "You classify or route the input into the most appropriate category. Return the category and a one-line rationale.",
}
_DEFAULT_AI_SYSTEM = "You are an AI step inside a business automation workflow. Complete the task concisely."


def _now():
    return timezone.now()


def _append_log(run, text):
    """Append a line to the run log and persist just that field (live UI poll)."""
    run.log = (run.log or "") + text + "\n"
    run.save(update_fields=["log"])


def _layer(node_type):
    return "ai" if node_type == "ai" else "engine"


def _ordered_nodes(workflow):
    """Topologically-ordered node steps. Reuses the graph walk from views."""
    from .views import _graph_to_steps
    if workflow.nodes:
        return _graph_to_steps(workflow.nodes, workflow.edges)
    return workflow.steps or []


# --- engine node executors -------------------------------------------------
# Each returns (status, output, detail). They never touch external systems.

def _exec_trigger(node, context, run):
    cfg = node.get("config") or {}
    context["trigger"] = {"source": run.trigger_source, "config": cfg}
    return "ok", f"Triggered via {run.trigger_source}", json.dumps(cfg) if cfg else ""


def _exec_fetch(node, context, run):
    cfg = node.get("config") or {}
    source = cfg.get("source") or cfg.get("target") or "source system"
    payload = {"fetched_from": source, "records": cfg.get("records", 1)}
    context.setdefault("data", {})[node.get("name") or "fetch"] = payload
    return "ok", f"Fetched data from {source}", ""


def _exec_condition(node, context, run):
    cfg = node.get("config") or {}
    expr = cfg.get("expression") or cfg.get("condition") or ""
    branch = "true" if not expr else f"evaluated: {expr}"
    return "ok", f"Condition {branch}", expr


def _exec_approval(node, context, run):
    cfg = node.get("config") or {}
    approver = cfg.get("approver") or "Manager"
    context["approval"] = {"approver": approver, "decision": "approved"}
    return "ok", f"Auto-approved (demo) by {approver}", ""


def _exec_notify(node, context, run):
    cfg = node.get("config") or {}
    channel = cfg.get("channel") or cfg.get("target") or "email"
    return "ok", f"[intended] Notify via {channel}", "no external send (demo)"


def _exec_integration(node, context, run):
    cfg = node.get("config") or {}
    target = cfg.get("target") or "external system"
    return "ok", f"[intended] Push to {target}", "no external call (demo)"


def _exec_update(node, context, run):
    cfg = node.get("config") or {}
    target = cfg.get("target") or "record"
    return "ok", f"[intended] Update {target}", "no external write (demo)"


_ENGINE_DISPATCH = {
    "trigger": _exec_trigger,
    "fetch": _exec_fetch,
    "condition": _exec_condition,
    "approval": _exec_approval,
    "notify": _exec_notify,
    "integration": _exec_integration,
    "update": _exec_update,
}


# --- AI node executor ------------------------------------------------------

def _build_ai_prompt(node, context):
    cfg = node.get("config") or {}
    task = cfg.get("task") or "process"
    name = node.get("name") or task
    parts = [f"Task: {name} ({task})."]
    prior = context.get("outputs") or []
    if prior:
        parts.append("Upstream results:")
        for p in prior[-4:]:
            parts.append(f"- {p[:400]}")
    if context.get("data"):
        parts.append("Fetched data: " + json.dumps(context["data"])[:600])
    parts.append("Produce the result for this task concisely.")
    return "\n".join(parts), task


def _exec_ai(node, context, run):
    from .views import _retrieve_chunks, _run_guardrails

    prompt, task = _build_ai_prompt(node, context)

    # RAG grounding — prepend top retrieved snippets when documents exist.
    try:
        chunks = _retrieve_chunks(prompt, top_k=3)
    except Exception:
        chunks = []
    if chunks:
        grounding = "\n".join(f"[{c['document']} v{c['version']}] {c['snippet']}" for c in chunks)
        prompt = f"Reference context:\n{grounding}\n\n{prompt}"

    # Guardrail input — block before spending a model call.
    gin = _run_guardrails(prompt)
    if gin["verdict"] == "blocked":
        return "error", "Blocked by input guardrails", f"triggered: {gin['triggered_count']}"

    if not settings.ANTHROPIC_API_KEY:
        return "skipped", "AI skipped — ANTHROPIC_API_KEY not configured", ""

    try:
        import anthropic
        client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
        system = _AI_SYSTEM.get(task, _DEFAULT_AI_SYSTEM)
        msg = client.messages.create(
            model=settings.WORKFLOW_AGENT_MODEL,
            max_tokens=settings.WORKFLOW_MAX_AI_TOKENS,
            system=system,
            messages=[{"role": "user", "content": prompt}],
        )
        text = "".join(getattr(b, "text", "") for b in msg.content if getattr(b, "type", "") == "text").strip()
    except Exception as exc:
        return "error", f"AI call failed: {exc}", ""

    # Guardrail output — redact if blocked.
    gout = _run_guardrails(text)
    detail = ""
    if gout["verdict"] == "blocked":
        text = gout["redacted_text"]
        detail = "output redacted by guardrails"

    context.setdefault("outputs", []).append(text)
    context["last_ai"] = text
    return "ok", text, detail


# --- main entrypoint -------------------------------------------------------

def execute_run(run):
    """Execute a claimed (Running) WorkflowRun across its node graph."""
    workflow = run.workflow
    walk = _ordered_nodes(workflow)

    context = {
        "workflow": workflow.name,
        "trigger": {"source": run.trigger_source, "config": workflow.trigger_config or {}},
        "data": {},
        "outputs": [],
    }
    deadline = time.monotonic() + settings.WORKFLOW_RUN_TIMEOUT
    step_results = []

    _append_log(run, f"[start] {workflow.name} — {len(walk)} node(s)")
    if not walk:
        _append_log(run, "No nodes configured.")

    try:
        for i, step in enumerate(walk, 1):
            if time.monotonic() > deadline:
                raise TimeoutError(
                    f"Run exceeded WORKFLOW_RUN_TIMEOUT ({settings.WORKFLOW_RUN_TIMEOUT}s).")

            ntype = step.get("type") or "ai"
            name = step.get("name") or ntype or f"Node {i}"
            t0 = time.monotonic()
            if ntype == "ai":
                status, output, detail = _exec_ai(step, context, run)
            else:
                fn = _ENGINE_DISPATCH.get(ntype)
                if fn is None:
                    status, output, detail = "ok", f"Step '{name}'", ""
                else:
                    status, output, detail = fn(step, context, run)
            ms = round((time.monotonic() - t0) * 1000)

            entry = {
                "step": i, "name": name, "type": ntype, "layer": _layer(ntype),
                "status": status, "output": (output or "")[:2000], "detail": detail, "ms": ms,
            }
            step_results.append(entry)
            run.step_results = step_results
            run.save(update_fields=["step_results"])
            mark = {"ok": "✓", "skipped": "⏭", "error": "✗"}.get(status, "·")
            _append_log(run, f"[{i}] {mark} {name} ({ntype}) -> {status} [{ms}ms]")

        run.status = "Succeeded"
        run.finished_at = _now()
        run.save(update_fields=["status", "finished_at"])
        _append_log(run, "[done] workflow run succeeded")
    except Exception as exc:
        run.status = "Failed"
        run.finished_at = _now()
        run.step_results = step_results
        run.save(update_fields=["status", "finished_at", "step_results"])
        _append_log(run, f"[failed] {exc}")
        _append_log(run, traceback.format_exc())
