import { useEffect, useState } from 'react'
import {
  Workflow, Zap, FileText, CheckSquare, Settings,
  LayoutGrid, Mail, Loader2, Plus, Sparkles, Play,
  Pencil, Trash2,
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import StatsCard from '../components/ui/StatsCard'
import DataTable from '../components/ui/DataTable'
import Modal from '../components/ui/Modal'
import AreaChartWidget from '../components/charts/AreaChartWidget'
import WorkflowBuilder, { WorkflowGraph } from '../components/automation/WorkflowBuilder'
import { api } from '../lib/api'
import { cn, formatNumber } from '../lib/utils'

const TABS = [
  { id: 'overview',      label: 'Overview',            icon: LayoutGrid },
  { id: 'workflows',     label: 'Workflows',           icon: Workflow },
  { id: 'docs',          label: 'Email & Documents',   icon: Mail },
  { id: 'approvals',     label: 'Approvals',           icon: CheckSquare },
  { id: 'integrations',  label: 'Integrations',        icon: Settings },
]

function Toggle({ checked, onChange }) {
  return (
    <button onClick={onChange} className={cn('relative w-10 h-6 rounded-full transition-all duration-200 flex-shrink-0', checked ? 'bg-violet-600' : 'bg-gray-700')}>
      <span className={cn('absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200', checked ? 'translate-x-4' : 'translate-x-0')} />
    </button>
  )
}

const inputCls = 'w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-violet-500'

// --- The AI assistant: describe in plain English -> draft workflow ----------
function AIAssistant({ open, onClose, onDraft, toast }) {
  const [desc, setDesc] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => { if (open) setDesc('') }, [open])

  const examples = [
    'Every morning, fetch new invoices, extract totals, and send any over $5,000 to finance for approval.',
    'When a contract is uploaded, summarize it, flag risky clauses, and route it to legal review.',
    'Score inbound leads with AI and notify the sales rep on Slack when a hot lead arrives.',
  ]

  const generate = async () => {
    if (!desc.trim()) { toast?.({ title: 'Describe the automation first', type: 'error' }); return }
    setLoading(true)
    try {
      const draft = await api.post('/workflows/ai-build/', { description: desc.trim() })
      onDraft(draft)
      onClose()
    } catch {
      toast?.({ title: 'Error', description: 'Failed to generate workflow.', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="lg"
      title={<span className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-fuchsia-400" /> AI Workflow Builder</span>}>
      <div className="space-y-4">
        <p className="text-sm text-gray-400">
          Describe what you want to automate in plain English. The assistant drafts the trigger and steps — you review before saving.
        </p>
        <textarea rows={4} className={inputCls} value={desc}
          placeholder="e.g. When a new support email arrives, classify it, and if it's urgent notify the on-call engineer."
          onChange={e => setDesc(e.target.value)} />
        <div>
          <p className="text-xs text-gray-500 mb-2">Try an example:</p>
          <div className="space-y-1.5">
            {examples.map((ex, i) => (
              <button key={i} onClick={() => setDesc(ex)}
                className="block w-full text-left text-xs text-gray-400 hover:text-violet-300 bg-gray-800/60 hover:bg-gray-800 border border-gray-700/50 rounded-lg px-3 py-2 transition-all">
                {ex}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-700/50">
        <button onClick={onClose} className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-all">Cancel</button>
        <button onClick={generate} disabled={loading}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-60 text-white rounded-lg transition-all">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Generate draft
        </button>
      </div>
    </Modal>
  )
}

const STATUS_TONE = {
  Queued: 'text-gray-400', Running: 'text-blue-400',
  Succeeded: 'text-emerald-400', Failed: 'text-rose-400',
}
const STEP_MARK = { ok: '✓', skipped: '⏭', error: '✗' }
const STEP_TONE = { ok: 'text-emerald-400', skipped: 'text-amber-400', error: 'text-rose-400' }

// --- Live run viewer: polls the run while it executes ----------------------
function RunModal({ open, onClose, workflow, initialRun, onFinished }) {
  const [run, setRun] = useState(initialRun)

  useEffect(() => { setRun(initialRun) }, [initialRun])

  useEffect(() => {
    if (!open || !run) return
    if (run.status !== 'Queued' && run.status !== 'Running') return
    let active = true
    const tick = async () => {
      try {
        const fresh = await api.get(`/workflows/${workflow.id}/runs/${run.id}/`)
        if (!active) return
        setRun(fresh)
        if (fresh.status !== 'Queued' && fresh.status !== 'Running') onFinished?.()
      } catch { /* keep last state */ }
    }
    const t = setInterval(tick, 2000)
    return () => { active = false; clearInterval(t) }
  }, [open, run?.id, run?.status, workflow?.id])

  if (!run) return null
  const steps = run.step_results || []

  return (
    <Modal open={open} onClose={onClose} size="lg"
      title={<span className="flex items-center gap-2"><Play className="w-4 h-4 text-emerald-400" /> {workflow?.name} — run #{run.run_number}</span>}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 text-sm">
          <span className={cn('font-medium flex items-center gap-1.5', STATUS_TONE[run.status] || 'text-gray-300')}>
            {(run.status === 'Queued' || run.status === 'Running') && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {run.status}
          </span>
          {run.duration_ms != null && <span className="text-gray-500">{run.duration_ms} ms</span>}
        </div>

        {steps.length > 0 && (
          <div className="space-y-1.5">
            {steps.map((s) => (
              <div key={s.step} className="flex items-start gap-2 text-sm bg-gray-800/50 border border-gray-700/40 rounded-lg px-3 py-2">
                <span className={cn('font-mono', STEP_TONE[s.status] || 'text-gray-400')}>{STEP_MARK[s.status] || '·'}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-white">{s.name}</span>
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-gray-700/60 text-gray-300">{s.type}</span>
                    {s.layer === 'ai' && <Sparkles className="w-3 h-3 text-fuchsia-400" />}
                    {s.ms != null && <span className="text-[11px] text-gray-500">{s.ms} ms</span>}
                  </div>
                  {s.output && <p className="text-xs text-gray-400 mt-0.5 whitespace-pre-wrap break-words">{s.output}</p>}
                  {s.detail && <p className="text-[11px] text-gray-600 mt-0.5">{s.detail}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        {run.log && (
          <div>
            <p className="text-xs text-gray-500 mb-1">Log</p>
            <pre className="text-xs font-mono text-gray-400 bg-gray-950 border border-gray-800 rounded-lg p-3 max-h-48 overflow-auto whitespace-pre-wrap">{run.log}</pre>
          </div>
        )}
      </div>
      <div className="flex justify-end mt-5 pt-4 border-t border-gray-700/50">
        <button onClick={onClose} className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-all">Close</button>
      </div>
    </Modal>
  )
}

export default function Automation({ toast }) {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState(null)
  const [workflows, setWorkflows] = useState([])
  const [stepLibrary, setStepLibrary] = useState([])
  const [approvals, setApprovals] = useState([])
  const [builderOpen, setBuilderOpen] = useState(false)
  const [builderInitial, setBuilderInitial] = useState(null)
  const [aiOpen, setAiOpen] = useState(false)
  const [runView, setRunView] = useState(null)  // { workflow, run }

  const load = () => {
    api.get('/automation/')
      .then(d => {
        setData(d)
        setWorkflows(d.workflows)
        setStepLibrary(d.step_library || [])
        setApprovals(d.approvals)
      })
      .catch(() => toast?.({ title: 'Error', description: 'Failed to load automation data.', type: 'error' }))
  }
  useEffect(() => { load() }, [])

  if (!data) return (
    <div className="flex items-center justify-center h-64 text-gray-500 gap-2">
      <Loader2 className="w-5 h-5 animate-spin" /> Loading…
    </div>
  )

  const openCreate = () => { setBuilderInitial(null); setBuilderOpen(true) }
  const openEdit = (w) => { setBuilderInitial({ ...w }); setBuilderOpen(true) }
  const onDraft = (draft) => { setBuilderInitial(draft); setBuilderOpen(true) }

  const onSaved = () => load()

  const toggleWorkflow = async (w) => {
    const wasActive = w.status === 'Active'
    setWorkflows(prev => prev.map(x => x.id === w.id ? { ...x, status: wasActive ? 'Paused' : 'Active' } : x))
    try {
      await api.post(`/workflows/${w.id}/toggle/`)
      toast?.({ title: `${w.name} ${wasActive ? 'paused' : 'activated'}`, type: 'info' })
    } catch {
      load()
      toast?.({ title: 'Error', description: 'Failed to update workflow.', type: 'error' })
    }
  }

  const runWorkflow = async (w) => {
    try {
      const res = await api.post(`/workflows/${w.id}/run/`)
      setRunView({ workflow: w, run: res.run })
      toast?.({ title: `Queued ${w.name}`, description: 'Worker is executing the run.', type: 'info' })
    } catch {
      toast?.({ title: 'Error', description: 'Failed to run workflow.', type: 'error' })
    }
  }

  const deleteWorkflow = async (w) => {
    if (!window.confirm(`Delete workflow "${w.name}"?`)) return
    try {
      await api.del(`/workflows/${w.id}/`)
      toast?.({ title: `Deleted ${w.name}`, type: 'info' })
      load()
    } catch {
      toast?.({ title: 'Error', description: 'Failed to delete workflow.', type: 'error' })
    }
  }

  const approveRow = (id) => {
    const a = approvals.find(x => x.id === id)
    setApprovals(prev => prev.map(x => x.id === id ? { ...x, status: 'Approved' } : x))
    toast?.({ title: `Approved: ${a.title}`, type: 'success' })
  }

  const chartData = (data.runs_chart ?? []).map((item, i) => ({
    date: item.day ?? `D${i + 1}`,
    runs: item.runs ?? 0,
  }))

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
          <Workflow className="w-6 h-6 text-violet-400" /> Automation
        </h2>
        <p className="text-gray-500 text-sm mt-0.5">Workflows, document automation, approvals, and integrations</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-900 border border-gray-700/50 rounded-xl p-1 w-fit flex-wrap">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={cn('flex items-center gap-2 px-3.5 py-2 text-sm rounded-lg transition-all',
              tab === id ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-gray-300')}>
            <Icon className="w-3.5 h-3.5" />{label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatsCard icon={Workflow}    label="Active Workflows" value={data.summary.active_workflows}                color="violet" />
            <StatsCard icon={Zap}         label="Runs Today"       value={data.summary.runs_today}                     color="blue" />
            <StatsCard icon={CheckSquare} label="Success Rate"     value={`${data.summary.success_rate}%`}             color="emerald" />
            <StatsCard icon={FileText}    label="Docs Processed"   value={formatNumber(data.summary.docs_processed)}   color="amber" />
          </div>

          <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-4">Automation Runs (last 14 days)</h3>
            <AreaChartWidget data={chartData} dataKey="runs" label="Runs" />
          </div>
        </div>
      )}

      {/* Workflows */}
      {tab === 'workflows' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-sm text-gray-500">{workflows.length} workflow{workflows.length === 1 ? '' : 's'} configured</p>
            <div className="flex items-center gap-2">
              <button onClick={() => setAiOpen(true)}
                className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-fuchsia-600/90 hover:bg-fuchsia-500 text-white rounded-lg transition-all">
                <Sparkles className="w-4 h-4" /> Build with AI
              </button>
              <button onClick={openCreate}
                className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-all">
                <Plus className="w-4 h-4" /> New Workflow
              </button>
            </div>
          </div>

          {workflows.length === 0 ? (
            <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-10 text-center text-gray-500 text-sm">
              No workflows yet — create one or build with AI.
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {workflows.map(w => (
                <div key={w.id} className="bg-gray-900 border border-gray-700/50 rounded-xl overflow-hidden flex flex-col">
                  <div className="flex items-start justify-between gap-2 p-4 pb-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-white font-medium truncate">{w.name}</span>
                        {w.project && <span className="text-[11px] px-1.5 py-0.5 bg-violet-600/15 text-violet-300 rounded font-medium uppercase tracking-wide">{w.project}</span>}
                        {w.ai_generated && <Sparkles className="w-3 h-3 text-fuchsia-400" />}
                      </div>
                      <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-500 flex-wrap">
                        <Badge label={w.trigger} />
                        <span>{w.step_count} node{w.step_count === 1 ? '' : 's'}</span>
                        <span>·</span><span>{w.runs} runs</span>
                        <span>·</span><span>{w.success_rate}% ok</span>
                        <span>·</span><span>{w.last_run}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Toggle checked={w.status === 'Active'} onChange={() => toggleWorkflow(w)} />
                      <button onClick={() => runWorkflow(w)} title="Run now"
                        className="p-1.5 text-gray-400 hover:text-emerald-400 hover:bg-gray-800 rounded-lg transition-all"><Play className="w-3.5 h-3.5" /></button>
                      <button onClick={() => openEdit(w)} title="Edit graph"
                        className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-all"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => deleteWorkflow(w)} title="Delete"
                        className="p-1.5 text-gray-400 hover:text-rose-400 hover:bg-gray-800 rounded-lg transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  {/* node->edge graph preview */}
                  <button onClick={() => openEdit(w)}
                    className="relative h-40 bg-[radial-gradient(circle,#1f2937_1px,transparent_1px)] [background-size:18px_18px] border-t border-gray-800 overflow-hidden text-left">
                    <div className="absolute inset-0 overflow-hidden p-2">
                      <WorkflowGraph nodes={w.nodes || []} edges={w.edges || []} scale={0.62} />
                    </div>
                    {(!w.nodes || w.nodes.length === 0) && (
                      <span className="absolute inset-0 flex items-center justify-center text-xs text-gray-600">No nodes — click to build</span>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Email & Documents */}
      {tab === 'docs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(data.doc_automations ?? []).map(d => (
            <div key={d.id} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-white">{d.name}</span>
                <Badge label={d.type} />
                <Badge label={d.status} />
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-0.5">Processed</p>
                <p className="text-3xl font-semibold text-white">{formatNumber(d.processed_count ?? 0)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Approvals */}
      {tab === 'approvals' && (
        <DataTable
          columns={[
            { key: 'title',     label: 'Title',     render: (val) => <span className="text-white">{val}</span> },
            { key: 'requester', label: 'Requester', className: 'text-gray-400' },
            { key: 'stage',     label: 'Stage',     className: 'text-gray-400' },
            { key: 'status',    label: 'Status',    render: (val) => <Badge label={val} /> },
            { key: 'submitted', label: 'Submitted', className: 'text-gray-400 whitespace-nowrap' },
            { key: 'id',        label: '',          render: (val, row) => row.status === 'Pending' ? (
              <button
                onClick={() => approveRow(val)}
                className="px-3 py-1 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-all"
              >
                Approve
              </button>
            ) : null },
          ]}
          data={approvals}
          emptyMessage="No approvals found."
        />
      )}

      {/* Integrations */}
      {tab === 'integrations' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(data.integrations ?? []).map(intg => (
            <div key={intg.id} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-sm font-semibold text-white">{intg.name}</span>
                <div className="flex items-center gap-2">
                  <Badge label={intg.status} />
                  <code className="text-xs font-mono text-violet-300/80 bg-gray-800 px-1.5 py-0.5 rounded">{intg.version}</code>
                </div>
              </div>
              <div className="flex items-center gap-6 text-sm flex-wrap">
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">{intg.workflow_count !== undefined ? 'Workflows' : 'DAGs'}</p>
                  <p className="text-white font-medium">{intg.workflow_count ?? intg.dag_count ?? 0}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Last sync</p>
                  <p className="text-gray-300">{intg.last_sync}</p>
                </div>
              </div>
              <button
                onClick={() => toast?.({ title: `Syncing ${intg.name}...`, type: 'info' })}
                className="w-full py-2 text-sm font-medium bg-gray-800 hover:bg-gray-700 text-white rounded-lg border border-gray-700/50 transition-all"
              >
                Sync
              </button>
            </div>
          ))}
        </div>
      )}

      {builderOpen && (
        <WorkflowBuilder
          initial={builderInitial}
          onClose={() => setBuilderOpen(false)}
          onSaved={onSaved} toast={toast}
        />
      )}
      <AIAssistant
        open={aiOpen} onClose={() => setAiOpen(false)}
        onDraft={onDraft} toast={toast}
      />
      <RunModal
        open={!!runView} onClose={() => setRunView(null)}
        workflow={runView?.workflow} initialRun={runView?.run}
        onFinished={load}
      />
    </div>
  )
}
