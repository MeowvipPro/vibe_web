"""Autonomous Claude agent execution for tickets.

Called by the `run_ticket_worker` management command. Each run clones the
configured target repo into a throwaway sandbox, then drives the Claude Agent
SDK (which itself spawns the Claude Code CLI) with edit + command permissions
confined to that sandbox. The produced git diff + summary are stored on the
TicketRun; the ticket lands in ``Review`` for a human to inspect — never
auto-merged.

The feature degrades gracefully: without ANTHROPIC_API_KEY (or if the SDK / CLI
isn't installed) the run is marked Failed with a clear message and the rest of
the board keeps working.
"""
import os
import asyncio
import subprocess
import traceback

from django.conf import settings
from django.utils import timezone


def _now():
    return timezone.now()


def _append_log(run, text):
    """Append a line to the run log and persist just that field (live UI poll)."""
    run.log = (run.log or "") + text + "\n"
    run.save(update_fields=["log"])


def build_prompt(ticket):
    """Compose the agent instruction from the ticket + its comments."""
    lines = [
        "You are an autonomous engineering agent working inside an isolated, "
        "throwaway clone of a git repository. Complete the ticket below by making "
        "focused changes directly in this working directory. You may read, edit, "
        "and create files and run shell commands. Keep changes minimal and scoped "
        "to the ticket. Do NOT commit, push, or open PRs — just leave your changes "
        "in the working tree. When finished, briefly summarize what you did.",
        "",
        f"# Ticket #{ticket.id}: {ticket.title}",
        f"Type: {ticket.type}    Priority: {ticket.priority}",
        "",
        "## Description",
        ticket.description or "(no description provided)",
    ]
    comments = list(ticket.comments.all())
    if comments:
        lines.append("")
        lines.append("## Additional context (comments)")
        for c in comments:
            lines.append(f"- {c.author}: {c.body}")
    return "\n".join(lines)


def _run_git(cwd, *args):
    """Run a git command in cwd, returning (returncode, stdout, stderr)."""
    proc = subprocess.run(
        ["git", *args], cwd=cwd, capture_output=True, text=True,
    )
    return proc.returncode, proc.stdout, proc.stderr


def prepare_sandbox(run):
    """Clone the target repo into a per-run throwaway directory."""
    root = settings.TICKET_SANDBOX_ROOT
    os.makedirs(root, exist_ok=True)
    sandbox = os.path.join(root, f"run_{run.id}")
    repo = settings.TICKET_SANDBOX_REPO

    _append_log(run, f"[sandbox] cloning {repo} -> {sandbox}")
    code, out, err = _run_git(root, "clone", "--depth", "1", repo, sandbox)
    if code != 0:
        raise RuntimeError(f"git clone failed: {err.strip() or out.strip()}")

    run.base_repo = repo
    run.workspace_path = sandbox
    run.save(update_fields=["base_repo", "workspace_path"])
    return sandbox


async def _drive_agent(run, prompt, sandbox):
    """Stream the Claude Agent SDK, logging messages. Returns (summary, turns)."""
    from claude_agent_sdk import query, ClaudeAgentOptions

    options = ClaudeAgentOptions(
        cwd=sandbox,
        model=settings.TICKET_AGENT_MODEL,
        permission_mode="bypassPermissions",  # safe only because of sandbox isolation
        allowed_tools=["Read", "Write", "Edit", "Bash", "Glob", "Grep"],
        max_turns=settings.TICKET_MAX_TURNS,
    )

    summary = ""
    turns = 0
    async for message in query(prompt=prompt, options=options):
        cls = type(message).__name__
        # Assistant text / tool-use blocks.
        content = getattr(message, "content", None)
        if isinstance(content, list):
            for block in content:
                text = getattr(block, "text", None)
                if text:
                    _append_log(run, text)
                    summary = text  # last assistant text becomes the summary
                else:
                    name = getattr(block, "name", None)
                    if name:
                        _append_log(run, f"[tool] {name}")
        # Final result message carries totals.
        if cls == "ResultMessage":
            turns = getattr(message, "num_turns", turns) or turns
            result_text = getattr(message, "result", None)
            if result_text:
                summary = result_text
            _append_log(run, f"[result] turns={turns}")
    return summary, turns


def run_agent(run):
    """Execute the agent for a claimed (Running) TicketRun."""
    run.model = settings.TICKET_AGENT_MODEL
    run.prompt = build_prompt(run.ticket)
    run.save(update_fields=["model", "prompt"])

    if not settings.ANTHROPIC_API_KEY:
        _fail(run, "ANTHROPIC_API_KEY not configured — set it in the environment "
                   "to enable autonomous ticket execution.")
        return

    # The SDK reads the key from the environment.
    os.environ.setdefault("ANTHROPIC_API_KEY", settings.ANTHROPIC_API_KEY)

    try:
        sandbox = prepare_sandbox(run)
    except Exception as exc:
        _fail(run, f"Sandbox preparation failed: {exc}")
        return

    try:
        summary, turns = asyncio.run(
            asyncio.wait_for(
                _drive_agent(run, run.prompt, sandbox),
                timeout=settings.TICKET_RUN_TIMEOUT,
            )
        )
        run.result_summary = summary or ""
        run.num_turns = turns or 0
        run.save(update_fields=["result_summary", "num_turns"])
    except asyncio.TimeoutError:
        _fail(run, f"Run exceeded TICKET_RUN_TIMEOUT ({settings.TICKET_RUN_TIMEOUT}s).")
        return
    except ImportError as exc:
        _fail(run, "claude-agent-sdk / Claude Code CLI not available on this host. "
                   f"Install Node.js + `npm i -g @anthropic-ai/claude-code` and "
                   f"`pip install claude-agent-sdk`. ({exc})")
        return
    except Exception:
        _fail(run, traceback.format_exc())
        return

    collect_results(run)


def collect_results(run):
    """Capture the git diff produced in the sandbox and finish the run."""
    sandbox = run.workspace_path
    try:
        _run_git(sandbox, "add", "-A")
        _, name_out, _ = _run_git(sandbox, "diff", "--cached", "--name-only")
        _, diff_out, _ = _run_git(sandbox, "diff", "--cached")
        run.diff = diff_out
        run.files_changed = [f for f in name_out.splitlines() if f.strip()]
    except Exception as exc:
        _append_log(run, f"[warn] could not collect diff: {exc}")

    run.status = "Succeeded"
    run.finished_at = _now()
    run.save(update_fields=["diff", "files_changed", "status", "finished_at"])

    t = run.ticket
    t.status = "Review"
    t.save(update_fields=["status", "updated_at"])
    _append_log(run, "[done] run succeeded; ticket moved to Review")


def _fail(run, message):
    run.status = "Failed"
    run.error = message
    run.finished_at = _now()
    run.save(update_fields=["status", "error", "finished_at"])
    _append_log(run, f"[failed] {message}")
    t = run.ticket
    t.status = "Failed"
    t.save(update_fields=["status", "updated_at"])
