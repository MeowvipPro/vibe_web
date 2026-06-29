import { useEffect, useState, useCallback } from 'react'
import {
  Database, Plus, Tags, GitBranch, CheckCircle2, Trash2, Download,
  FileText, MessageSquare, Camera, Loader2, ListChecks, Sparkles
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import StatsCard from '../components/ui/StatsCard'
import DataTable from '../components/ui/DataTable'
import Modal from '../components/ui/Modal'
import EmptyState from '../components/ui/EmptyState'
import { api } from '../lib/api'
import { cn, formatNumber } from '../lib/utils'

const KINDS = ['RAG', 'Training', 'Evaluation']
const TASKS = ['Classification', 'QA', 'NER', 'Summarization', 'Generation', 'Generic']

function ProgressBar({ value }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden min-w-[60px]">
        <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${value}%` }} />
      </div>
      <span className="text-xs text-gray-400 tabular-nums w-9 text-right">{value}%</span>
    </div>
  )
}

// ---- New Dataset form -------------------------------------------------------
function NewDataset({ onCreate }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [kind, setKind] = useState('Training')
  const [task, setTask] = useState('Classification')
  const [labels, setLabels] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (!name.trim() || busy) return
    setBusy(true)
    await onCreate({
      name: name.trim(), description, kind, task,
      label_schema: labels.split(',').map(s => s.trim()).filter(Boolean),
    })
    setBusy(false)
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1.5">Name</label>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. support-intents"
          className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-violet-500" />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1.5">Description</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2}
          className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-gray-300 focus:outline-none focus:border-violet-500 resize-none" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">Kind</label>
          <select value={kind} onChange={e => setKind(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:border-violet-500">
            {KINDS.map(k => <option key={k}>{k}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">Task</label>
          <select value={task} onChange={e => setTask(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:border-violet-500">
            {TASKS.map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1.5">Label schema <span className="text-gray-600">(comma-separated, optional)</span></label>
        <input value={labels} onChange={e => setLabels(e.target.value)} placeholder="billing, technical, other"
          className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-violet-500" />
      </div>
      <button onClick={submit} disabled={!name.trim() || busy}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white rounded-lg transition-all">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create dataset
      </button>
    </div>
  )
}

// ---- Single annotation record ----------------------------------------------
function RecordRow({ ds, rec, onChange, onDelete }) {
  const schema = ds.label_schema || []

  const setLabel = (label) => {
    onChange(rec.id, { label, status: label ? 'Labeled' : 'Unlabeled' })
  }

  return (
    <div className="bg-gray-800/50 border border-gray-700/40 rounded-lg p-3 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-gray-200 leading-relaxed flex-1 whitespace-pre-wrap">{rec.input}</p>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Badge label={rec.status} />
          <button onClick={() => onDelete(rec.id)} title="Delete record"
            className="text-gray-600 hover:text-red-400 transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      {rec.output && <p className="text-xs text-gray-500 border-l-2 border-gray-700 pl-2">→ {rec.output}</p>}
      <div className="flex items-center gap-2 flex-wrap">
        {schema.length > 0 ? (
          schema.map(l => (
            <button key={l} onClick={() => setLabel(rec.label === l ? '' : l)}
              className={cn(
                'px-2.5 py-1 rounded-md text-xs font-medium border transition-all',
                rec.label === l
                  ? 'bg-violet-600 text-white border-violet-500'
                  : 'bg-gray-800 text-gray-400 border-gray-700/50 hover:border-violet-500/40 hover:text-violet-300'
              )}>
              {l}
            </button>
          ))
        ) : (
          <input
            defaultValue={rec.label}
            onBlur={e => e.target.value !== rec.label && setLabel(e.target.value)}
            placeholder="Type a label…"
            className="px-2.5 py-1 text-xs bg-gray-800 border border-gray-700/50 rounded-md text-white placeholder-gray-600 focus:outline-none focus:border-violet-500"
          />
        )}
        <div className="ml-auto flex items-center gap-2">
          {rec.annotator && <span className="text-xs text-gray-600">by {rec.annotator}</span>}
          {rec.status !== 'Unlabeled' && rec.status !== 'Reviewed' && (
            <button onClick={() => onChange(rec.id, { status: 'Reviewed' })}
              className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" /> Mark reviewed
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ---- Dataset detail (annotation + versioning + collection) ------------------
function DatasetDetail({ dataset, reload, toast }) {
  const [ds, setDs] = useState(dataset)
  const [newInput, setNewInput] = useState('')
  const [busy, setBusy] = useState('')

  const refresh = useCallback(async () => {
    const fresh = await api.get(`/datasets/${dataset.id}/`)
    setDs(fresh)
    reload()
  }, [dataset.id, reload])

  const addRecord = async () => {
    if (!newInput.trim()) return
    await api.post(`/datasets/${ds.id}/records/`, { input: newInput.trim() })
    setNewInput('')
    refresh()
  }

  const updateRecord = async (rid, patch) => {
    await api.put(`/datasets/${ds.id}/records/${rid}/`, patch)
    refresh()
  }

  const deleteRecord = async (rid) => {
    await api.del(`/datasets/${ds.id}/records/${rid}/`)
    refresh()
  }

  const collect = async (source) => {
    setBusy(source)
    try {
      const res = await api.post(`/datasets/${ds.id}/collect/`, { source, limit: 20 })
      toast?.(`Collected ${res.collected} record(s) from ${source}`, 'success')
      await refresh()
    } catch {
      toast?.('Collection failed', 'error')
    }
    setBusy('')
  }

  const snapshot = async () => {
    const note = window.prompt('Snapshot note (what changed?)', '')
    if (note === null) return
    setBusy('snapshot')
    await api.post(`/datasets/${ds.id}/snapshot/`, { note })
    toast?.('Snapshot created', 'success')
    await refresh()
    setBusy('')
  }

  const labeled = ds.records?.filter(r => r.status !== 'Unlabeled').length || 0

  return (
    <div className="grid grid-cols-3 gap-5 max-h-[70vh]">
      {/* Left: annotation workspace */}
      <div className="col-span-2 flex flex-col min-h-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Badge label={ds.kind} />
            <span className="text-xs text-gray-500">{ds.task}</span>
            <span className="text-xs text-gray-600">· {labeled}/{ds.records?.length || 0} labeled</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => collect('documents')} disabled={!!busy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-300 border border-gray-700/50 rounded-lg hover:border-violet-500/40 disabled:opacity-40">
              {busy === 'documents' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />} From docs
            </button>
            <button onClick={() => collect('conversations')} disabled={!!busy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-gray-300 border border-gray-700/50 rounded-lg hover:border-violet-500/40 disabled:opacity-40">
              {busy === 'conversations' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageSquare className="w-3.5 h-3.5" />} From chats
            </button>
          </div>
        </div>

        {/* Add record */}
        <div className="flex gap-2 mb-3">
          <input value={newInput} onChange={e => setNewInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addRecord()}
            placeholder="Add a record (text to label)…"
            className="flex-1 px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-violet-500" />
          <button onClick={addRecord} disabled={!newInput.trim()}
            className="px-3 py-2 text-sm bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white rounded-lg flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>

        {/* Records */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {(ds.records || []).length === 0 ? (
            <EmptyState icon={ListChecks} title="No records yet"
              description="Add records manually or collect them from documents and chats." />
          ) : (
            ds.records.map(r => (
              <RecordRow key={r.id} ds={ds} rec={r} onChange={updateRecord} onDelete={deleteRecord} />
            ))
          )}
        </div>
      </div>

      {/* Right: versioning */}
      <div className="flex flex-col min-h-0 border-l border-gray-700/50 pl-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
            <GitBranch className="w-4 h-4 text-gray-500" /> Versions
          </h3>
          <button onClick={snapshot} disabled={!!busy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-violet-600/15 text-violet-300 rounded-lg hover:bg-violet-600/25 disabled:opacity-40">
            {busy === 'snapshot' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />} Snapshot
          </button>
        </div>
        {ds.label_schema?.length > 0 && (
          <div className="mb-3">
            <p className="text-xs text-gray-500 mb-1.5 flex items-center gap-1"><Tags className="w-3 h-3" /> Label schema</p>
            <div className="flex flex-wrap gap-1.5">
              {ds.label_schema.map(l => (
                <span key={l} className="px-2 py-0.5 text-xs bg-gray-800 border border-gray-700/50 rounded text-gray-300">{l}</span>
              ))}
            </div>
          </div>
        )}
        <div className="flex-1 overflow-y-auto space-y-2">
          {(ds.versions || []).length === 0 ? (
            <p className="text-xs text-gray-600">No snapshots yet. Create one to freeze the current records.</p>
          ) : (
            ds.versions.map(v => (
              <div key={v.version} className="bg-gray-800/50 border border-gray-700/40 rounded-lg p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">v{v.version}</span>
                  <span className="text-xs text-gray-600">{new Date(v.created_at).toLocaleDateString()}</span>
                </div>
                {v.note && <p className="text-xs text-gray-400 mt-1">{v.note}</p>}
                <p className="text-xs text-gray-600 mt-1">{v.record_count} records · {v.labeled_count} labeled</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

// ---- Page -------------------------------------------------------------------
export default function Datasets({ toast }) {
  const [datasets, setDatasets] = useState([])
  const [loading, setLoading] = useState(true)
  const [newOpen, setNewOpen] = useState(false)
  const [active, setActive] = useState(null)

  const load = useCallback(async () => {
    try {
      const res = await api.get('/datasets/')
      setDatasets(res.datasets || [])
    } catch { /* ignore */ }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const createDataset = async (payload) => {
    try {
      const ds = await api.post('/datasets/', payload)
      setNewOpen(false)
      toast?.(`Dataset "${ds.name}" created`, 'success')
      await load()
      setActive(ds)
    } catch {
      toast?.('Could not create dataset (name may exist)', 'error')
    }
  }

  const openDataset = async (row) => {
    const ds = await api.get(`/datasets/${row.id}/`)
    setActive(ds)
  }

  const deleteDataset = async (row, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete dataset "${row.name}"?`)) return
    await api.del(`/datasets/${row.id}/`)
    toast?.('Dataset deleted', 'success')
    load()
  }

  const totalRecords = datasets.reduce((a, d) => a + d.record_count, 0)
  const totalLabeled = datasets.reduce((a, d) => a + d.labeled_count, 0)
  const totalVersions = datasets.reduce((a, d) => a + d.version_count, 0)
  const labeledPct = totalRecords ? Math.round(totalLabeled / totalRecords * 100) : 0

  const columns = [
    { key: 'name', label: 'Dataset', render: (v, r) => (
      <div>
        <p className="font-medium text-white">{v}</p>
        <p className="text-xs text-gray-500 truncate max-w-xs">{r.description || '—'}</p>
      </div>
    ) },
    { key: 'kind', label: 'Kind', render: v => <Badge label={v} /> },
    { key: 'task', label: 'Task', render: v => <span className="text-gray-400">{v}</span> },
    { key: 'record_count', label: 'Records', render: v => formatNumber(v) },
    { key: 'progress', label: 'Labeled', render: v => <ProgressBar value={v} /> },
    { key: 'version_count', label: 'Versions', render: v => <span className="text-gray-400">{v}</span> },
    { key: 'id', label: '', className: 'text-right', render: (v, r) => (
      <div className="flex items-center justify-end gap-2">
        <button onClick={(e) => { e.stopPropagation(); openDataset(r) }}
          className="px-2.5 py-1 text-xs text-violet-300 bg-violet-600/15 rounded-md hover:bg-violet-600/25">Open</button>
        <button onClick={(e) => deleteDataset(r, e)} className="text-gray-600 hover:text-red-400">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    ) },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight flex items-center gap-2">
            <Database className="w-6 h-6 text-violet-400" /> Datasets
          </h1>
          <p className="text-sm text-gray-500 mt-1">Collect, version, and human-label data for RAG, training, and evaluation.</p>
        </div>
        <button onClick={() => setNewOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-all">
          <Plus className="w-4 h-4" /> New Dataset
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard icon={Database} label="Datasets" value={datasets.length} color="violet" />
        <StatsCard icon={ListChecks} label="Total Records" value={formatNumber(totalRecords)} color="blue" />
        <StatsCard icon={Sparkles} label="Labeled" value={`${labeledPct}%`} change={`${totalLabeled} of ${totalRecords}`} color="emerald" />
        <StatsCard icon={GitBranch} label="Snapshots" value={totalVersions} color="amber" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : datasets.length === 0 ? (
        <EmptyState icon={Database} title="No datasets yet"
          description="Create a dataset to start collecting and labeling data for RAG or training."
          action={<button onClick={() => setNewOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-violet-600 hover:bg-violet-500 text-white rounded-lg"><Plus className="w-4 h-4" /> New Dataset</button>} />
      ) : (
        <DataTable columns={columns} data={datasets} onRowClick={openDataset} />
      )}

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New Dataset" size="lg">
        <NewDataset onCreate={createDataset} />
      </Modal>

      <Modal open={!!active} onClose={() => setActive(null)} title={active ? `Dataset — ${active.name}` : ''} size="xl">
        {active && <DatasetDetail dataset={active} reload={load} toast={toast} />}
      </Modal>
    </div>
  )
}
