import { useEffect, useState, useCallback, useRef } from 'react'
import {
  KanbanSquare, Plus, Bug, Sparkles, CheckSquare, Play, Loader2,
  MessageSquare, GitBranch, Clock, CheckCircle2, XCircle, FileDiff,
  Trash2, ShieldCheck, RefreshCw
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import StatsCard from '../components/ui/StatsCard'
import Modal from '../components/ui/Modal'
import EmptyState from '../components/ui/EmptyState'
import { api } from '../lib/api'
import { cn } from '../lib/utils'

const TYPES = ['Task', 'Bug', 'Feature']
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent']

const COLUMNS = [
  { key: 'Open',     label: 'Open',        dot: 'bg-gray-500' },
  { key: 'Approved', label: 'Approved',    dot: 'bg-emerald-500' },
  { key: 'Running',  label: 'In Progress', dot: 'bg-blue-500' },
  { key: 'Review',   label: 'In Review',   dot: 'bg-amber-500' },
  { key: 'Done',     label: 'Done',        dot: 'bg-violet-500' },
  { key: 'Failed',   label: 'Failed',      dot: 'bg-red-500' },
]

// Cancelled tickets share the Failed (terminal) column.
const columnFor = (status) => (status === 'Cancelled' ? 'Failed' : status)

const TYPE_ICON = { Bug, Feature: Sparkles, Task: CheckSquare }

const RUN_STYLE = {
  Queued:    'bg-gray-500/15 text-gray-400',
  Running:   'bg-blue-500/15 text-blue-400',
  Succeeded: 'bg-emerald-500/15 text-emerald-400',
  Failed:    'bg-red-500/15 text-red-400',
  Cancelled: 'bg-gray-700/50 text-gray-500',
}

function RunPill({ status }) {
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium', RUN_STYLE[status] || RUN_STYLE.Queued)}>
      {status === 'Running' && <Loader2 className="w-3 h-3 animate-spin" />}
      {status === 'Succeeded' && <CheckCircle2 className="w-3 h-3" />}
      {status === 'Failed' && <XCircle className="w-3 h-3" />}
      {status}
    </span>
  )
}

function DiffView({ diff }) {
  if (!diff) return <p className="text-sm text-gray-500">No file changes were produced.</p>
  return (
    <pre className="text-xs font-mono bg-gray-950 border border-gray-800 rounded-lg p-3 overflow-x-auto max-h-72 overflow-y-auto leading-relaxed">
      {diff.split('\n').map((line, i) => {
        let color = 'text-gray-400'
        if (line.startsWith('+') && !line.startsWith('+++')) color = 'text-emerald-400'
        else if (line.startsWith('-') && !line.startsWith('---')) color = 'text-red-400'
        else if (line.startsWith('@@')) color = 'text-cyan-400'
        else if (line.startsWith('diff ') || line.startsWith('index ')) color = 'text-gray-600'
        return <div key={i} className={color}>{line || ' '}</div>
      })}
    </pre>
  )
}

// ---- Raise ticket form ------------------------------------------------------
function RaiseTicket({ onCreate }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [project, setProject] = useState('')
  const [type, setType] = useState('Task')
  const [priority, setPriority] = useState('Medium')
  const [labels, setLabels] = useState('')
  const [autoRun, setAutoRun] = useState(true)
  const [busy, setBusy] = useState(false)
  const [meta, setMeta] = useState(null)

  // Detect the repo the agent will work in, so the user sees it up front.
  useEffect(() => {
    api.get('/tickets/meta/').then(setMeta).catch(() => {})
  }, [])

  const submit = async () => {
    if (!title.trim() || busy) return
    setBusy(true)
    await onCreate({
      title: title.trim(), description, project: project.trim(), type, priority, auto_run: autoRun,
      labels: labels.split(',').map(s => s.trim()).filter(Boolean),
    })
    setBusy(false)
  }

  const field = 'w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-violet-500'

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1.5">Title</label>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Add a /health endpoint" className={field} />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1.5">Description — what should Claude do?</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} rows={4}
          placeholder="Describe the task in detail. The agent will work in an isolated clone of the repo."
          className={cn(field, 'resize-none text-gray-300')} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">Project</label>
          <input value={project} onChange={e => setProject(e.target.value)} placeholder="e.g. HR" className={field} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">Target repo</label>
          <div className="flex items-center gap-1.5 px-3 py-2 text-sm bg-gray-800/60 border border-gray-700/50 rounded-lg text-gray-400">
            <GitBranch className="w-3.5 h-3.5 flex-shrink-0 text-gray-500" />
            <span className="truncate">{meta ? `${meta.repo}${meta.branch ? ` · ${meta.branch}` : ''}` : 'detecting…'}</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">Type</label>
          <select value={type} onChange={e => setType(e.target.value)} className={field}>
            {TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">Priority</label>
          <select value={priority} onChange={e => setPriority(e.target.value)} className={field}>
            {PRIORITIES.map(p => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">Labels</label>
          <input value={labels} onChange={e => setLabels(e.target.value)} placeholder="comma,separated" className={field} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
        <input type="checkbox" checked={autoRun} onChange={e => setAutoRun(e.target.checked)}
          className="w-4 h-4 rounded bg-gray-800 border-gray-600 text-violet-600 focus:ring-violet-500" />
        Auto-run the agent on approval
      </label>
      <div className="flex justify-end pt-2">
        <button onClick={submit} disabled={!title.trim() || busy}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white rounded-lg transition-all">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Raise ticket
        </button>
      </div>
    </div>
  )
}

// ---- Ticket card ------------------------------------------------------------
function TicketCard({ ticket, onOpen, onApprove }) {
  const Icon = TYPE_ICON[ticket.type] || CheckSquare
  const run = ticket.latest_run
  return (
    <div onClick={() => onOpen(ticket)}
      className="bg-gray-900 border border-gray-700/50 rounded-xl p-3 cursor-pointer hover:border-gray-600 transition-all space-y-2">
      <div className="flex items-start gap-2">
        <Icon className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
        <p className="text-sm font-medium text-white leading-snug flex-1">{ticket.title}</p>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[11px] text-gray-600">#{ticket.id}</span>
        {ticket.project && (
          <span className="text-[11px] px-1.5 py-0.5 bg-violet-600/15 text-violet-300 rounded font-medium uppercase tracking-wide">{ticket.project}</span>
        )}
        <Badge label={ticket.priority} />
        {run && <RunPill status={run.status} />}
      </div>
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-3 text-[11px] text-gray-500">
          {ticket.comment_count > 0 && <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3" />{ticket.comment_count}</span>}
          {ticket.run_count > 0 && <span className="flex items-center gap-1"><Play className="w-3 h-3" />{ticket.run_count}</span>}
        </div>
        {ticket.status === 'Open' && (
          <button onClick={(e) => { e.stopPropagation(); onApprove(ticket) }}
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-emerald-300 bg-emerald-600/15 rounded-md hover:bg-emerald-600/25">
            <ShieldCheck className="w-3 h-3" /> Approve
          </button>
        )}
      </div>
    </div>
  )
}

// ---- Run detail (with live polling) -----------------------------------------
function RunDetail({ ticketId, run }) {
  const [detail, setDetail] = useState(run)
  const timer = useRef(null)

  const poll = useCallback(async () => {
    try {
      const d = await api.get(`/tickets/${ticketId}/runs/${run.id}/`)
      setDetail(d)
      if (d.status === 'Running' || d.status === 'Queued') {
        timer.current = setTimeout(poll, 2000)
      }
    } catch { /* ignore transient */ }
  }, [ticketId, run.id])

  useEffect(() => {
    poll()
    return () => clearTimeout(timer.current)
  }, [poll])

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <RunPill status={detail.status} />
        <span className="text-xs text-gray-500">run #{detail.run_number} · {detail.model || 'claude'}</span>
        {detail.num_turns > 0 && <span className="text-xs text-gray-600">· {detail.num_turns} turns</span>}
      </div>

      {detail.error && (
        <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg p-3 whitespace-pre-wrap">{detail.error}</div>
      )}
      {detail.result_summary && (
        <div>
          <p className="text-xs font-medium text-gray-400 mb-1">Summary</p>
          <p className="text-sm text-gray-300 whitespace-pre-wrap">{detail.result_summary}</p>
        </div>
      )}

      {detail.log && (
        <div>
          <p className="text-xs font-medium text-gray-400 mb-1 flex items-center gap-1">
            Live log {(detail.status === 'Running') && <Loader2 className="w-3 h-3 animate-spin text-blue-400" />}
          </p>
          <pre className="text-xs font-mono bg-gray-950 border border-gray-800 rounded-lg p-3 overflow-x-auto max-h-56 overflow-y-auto text-gray-400 whitespace-pre-wrap">{detail.log}</pre>
        </div>
      )}

      <div>
        <p className="text-xs font-medium text-gray-400 mb-1 flex items-center gap-1"><FileDiff className="w-3 h-3" /> Diff
          {detail.files_changed?.length > 0 && <span className="text-gray-600">({detail.files_changed.length} files)</span>}
        </p>
        <DiffView diff={detail.diff} />
      </div>
    </div>
  )
}

// ---- Ticket detail modal ----------------------------------------------------
function TicketDetail({ ticket, onChange, toast }) {
  const [t, setT] = useState(ticket)
  const [comment, setComment] = useState('')
  const [openRunId, setOpenRunId] = useState(t.latest_run?.id || null)

  const reload = useCallback(async () => {
    const fresh = await api.get(`/tickets/${ticket.id}/`)
    setT(fresh)
    onChange?.()
  }, [ticket.id, onChange])

  const approve = async () => {
    const res = await api.post(`/tickets/${ticket.id}/approve/`, {})
    toast?.(res.queued_run ? 'Approved — agent run queued' : 'Approved', 'success')
    if (res.queued_run) setOpenRunId(res.queued_run.id)
    await reload()
  }

  const addComment = async () => {
    if (!comment.trim()) return
    await api.post(`/tickets/${ticket.id}/comments/`, { body: comment.trim() })
    setComment('')
    await reload()
  }

  const rerun = async () => {
    const run = await api.post(`/tickets/${ticket.id}/runs/`, {})
    toast?.('Agent run queued', 'success')
    setOpenRunId(run.id)
    await reload()
  }

  const Icon = TYPE_ICON[t.type] || CheckSquare
  const openRun = t.runs?.find(r => r.id === openRunId) || t.latest_run

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 flex-wrap text-sm">
        <Icon className="w-4 h-4 text-gray-500" />
        <Badge label={t.status} />
        <Badge label={t.priority} />
        {t.project && (
          <span className="text-[11px] px-1.5 py-0.5 bg-violet-600/15 text-violet-300 rounded font-medium uppercase tracking-wide">{t.project}</span>
        )}
        <span className="text-gray-500">{t.type}</span>
        <span className="text-gray-600">· #{t.id}</span>
        <span className="text-gray-600">· {t.reporter}</span>
        {t.labels?.map(l => <span key={l} className="text-[11px] px-1.5 py-0.5 bg-gray-800 text-gray-400 rounded">{l}</span>)}
      </div>

      {t.repo && (
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <GitBranch className="w-3.5 h-3.5 text-gray-500" /> Target repo: <span className="text-gray-400">{t.repo}</span>
        </div>
      )}

      {t.description && <p className="text-sm text-gray-300 whitespace-pre-wrap">{t.description}</p>}

      <div className="flex items-center gap-2">
        {t.status === 'Open' && (
          <button onClick={approve}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg">
            <ShieldCheck className="w-4 h-4" /> Approve & run
          </button>
        )}
        {['Review', 'Done', 'Failed', 'Approved'].includes(t.status) && (
          <button onClick={rerun}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg">
            <RefreshCw className="w-4 h-4" /> Re-run agent
          </button>
        )}
      </div>

      {/* Runs */}
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Agent runs</p>
        {t.runs?.length ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              {t.runs.map(r => (
                <button key={r.id} onClick={() => setOpenRunId(r.id)}
                  className={cn('px-2 py-1 rounded-md text-xs border',
                    r.id === openRunId ? 'border-violet-500 bg-violet-600/15 text-violet-300' : 'border-gray-700 text-gray-400 hover:bg-gray-800')}>
                  run #{r.run_number}
                </button>
              ))}
            </div>
            {openRun && <RunDetail key={openRun.id} ticketId={t.id} run={openRun} />}
          </div>
        ) : (
          <p className="text-sm text-gray-500">No runs yet. Approve the ticket to dispatch the agent.</p>
        )}
      </div>

      {/* Comments */}
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Comments</p>
        <div className="space-y-2 mb-2">
          {t.comments?.map(c => (
            <div key={c.id} className="text-sm bg-gray-800/50 rounded-lg p-2.5">
              <span className="text-gray-300 font-medium">{c.author}</span>
              <p className="text-gray-400 whitespace-pre-wrap">{c.body}</p>
            </div>
          ))}
          {!t.comments?.length && <p className="text-sm text-gray-600">No comments yet.</p>}
        </div>
        <div className="flex gap-2">
          <input value={comment} onChange={e => setComment(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addComment()} placeholder="Add a comment…"
            className="flex-1 px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-violet-500" />
          <button onClick={addComment} className="px-3 py-2 text-sm bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg">Post</button>
        </div>
      </div>
    </div>
  )
}

// ---- Main page --------------------------------------------------------------
export default function Tickets({ toast }) {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [raiseOpen, setRaiseOpen] = useState(false)
  const [active, setActive] = useState(null)
  const pollRef = useRef(null)

  const load = useCallback(async () => {
    try {
      const data = await api.get('/tickets/')
      setTickets(data.tickets || [])
    } catch {
      toast?.('Could not load tickets', 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => { load() }, [load])

  // Poll the board every 4s while anything is active, so Running->Review shows.
  useEffect(() => {
    const anyActive = tickets.some(t => t.status === 'Running' || t.latest_run?.status === 'Queued')
    clearTimeout(pollRef.current)
    if (anyActive) pollRef.current = setTimeout(load, 4000)
    return () => clearTimeout(pollRef.current)
  }, [tickets, load])

  const createTicket = async (payload) => {
    try {
      const t = await api.post('/tickets/', payload)
      setRaiseOpen(false)
      toast?.(`Ticket "${t.title}" raised`, 'success')
      await load()
    } catch {
      toast?.('Could not raise ticket', 'error')
    }
  }

  const approve = async (ticket) => {
    const res = await api.post(`/tickets/${ticket.id}/approve/`, {})
    toast?.(res.queued_run ? 'Approved — agent run queued' : 'Approved', 'success')
    await load()
  }

  const openTicket = async (ticket) => {
    const fresh = await api.get(`/tickets/${ticket.id}/`)
    setActive(fresh)
  }

  const count = (s) => tickets.filter(t => t.status === s).length
  const byColumn = (key) => tickets.filter(t => columnFor(t.status) === key)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight flex items-center gap-2">
            <KanbanSquare className="w-6 h-6 text-violet-400" /> Tickets
          </h1>
          <p className="text-sm text-gray-500 mt-1">Raise work, approve it, and an autonomous Claude agent runs it in an isolated sandbox.</p>
        </div>
        <button onClick={() => setRaiseOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-all">
          <Plus className="w-4 h-4" /> Raise ticket
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard icon={KanbanSquare} label="Open" value={count('Open')} color="violet" />
        <StatsCard icon={Loader2} label="In Progress" value={count('Running')} color="blue" />
        <StatsCard icon={Clock} label="In Review" value={count('Review')} color="amber" />
        <StatsCard icon={CheckCircle2} label="Done" value={count('Done')} color="emerald" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-500">
          <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading board…
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState icon={KanbanSquare} title="No tickets yet"
          description="Raise your first ticket — once approved, the agent will pick it up."
          action={<button onClick={() => setRaiseOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-violet-600 hover:bg-violet-500 text-white rounded-lg"><Plus className="w-4 h-4" /> Raise ticket</button>} />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {COLUMNS.map(col => {
            const items = byColumn(col.key)
            return (
              <div key={col.key} className="bg-gray-900/40 border border-gray-800/60 rounded-xl p-2.5 min-h-[120px]">
                <div className="flex items-center gap-2 px-1 pb-2.5">
                  <span className={cn('w-2 h-2 rounded-full', col.dot)} />
                  <span className="text-xs font-semibold text-gray-300">{col.label}</span>
                  <span className="text-xs text-gray-600">{items.length}</span>
                </div>
                <div className="space-y-2">
                  {items.map(t => <TicketCard key={t.id} ticket={t} onOpen={openTicket} onApprove={approve} />)}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal open={raiseOpen} onClose={() => setRaiseOpen(false)} title="Raise a ticket" size="md">
        <RaiseTicket onCreate={createTicket} />
      </Modal>

      <Modal open={!!active} onClose={() => { setActive(null); load() }} title={active ? `#${active.id} ${active.title}` : ''} size="xl">
        {active && <TicketDetail ticket={active} toast={toast} onChange={load} />}
      </Modal>
    </div>
  )
}
