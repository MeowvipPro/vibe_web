import { useEffect, useState } from 'react'
import { Loader2, FlaskConical, FileCode, BarChart3, Package, Server, LayoutGrid, Plus, GitCommit, Check, GitCompare } from 'lucide-react'
import Badge from '../components/ui/Badge'
import StatsCard from '../components/ui/StatsCard'
import DataTable from '../components/ui/DataTable'
import Modal from '../components/ui/Modal'
import { api } from '../lib/api'
import { cn, formatNumber } from '../lib/utils'

const TABS = [
  { id: 'overview', label: 'Overview',        icon: LayoutGrid },
  { id: 'prompts',  label: 'Prompt Registry', icon: FileCode },
  { id: 'evals',    label: 'Evaluation',      icon: BarChart3 },
  { id: 'models',   label: 'Model Registry',  icon: Package },
  { id: 'deploys',  label: 'Deployment',      icon: Server },
]

const MODELS = ['GPT-4.1', 'Claude Sonnet 4.5', 'Llama 3.3-70B', 'Gemini Pro 1.5']

function parseVars(text) {
  const out = []
  const re = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g
  let m
  while ((m = re.exec(text || '')) !== null) if (!out.includes(m[1])) out.push(m[1])
  return out
}

// ── Prompt detail editor + version timeline + diff ──
function PromptDetail({ name, onClose, onChanged, toast }) {
  const [detail, setDetail] = useState(null)
  const [content, setContent] = useState('')
  const [model, setModel] = useState('GPT-4.1')
  const [temperature, setTemperature] = useState(0.7)
  const [maxTokens, setMaxTokens] = useState(1024)
  const [commit, setCommit] = useState('')
  const [saving, setSaving] = useState(false)
  const [diff, setDiff] = useState(null)
  const [diffFrom, setDiffFrom] = useState(null)

  const load = () => {
    api.get(`/prompts/${name}/`).then(d => {
      setDetail(d)
      const active = d.versions.find(v => v.is_active) || d.versions[0]
      if (active) {
        setContent(active.content); setModel(active.model)
        setTemperature(active.temperature); setMaxTokens(active.max_tokens)
      }
    })
  }
  useEffect(() => { load() }, [name])

  const saveVersion = async () => {
    setSaving(true)
    try {
      const v = await api.post(`/prompts/${name}/versions/`, { content, model, temperature, max_tokens: maxTokens, commit_message: commit })
      toast?.({ title: 'Version saved', description: `${name} v${v.version}`, type: 'success' })
      setCommit(''); load(); onChanged?.()
    } catch {
      toast?.({ title: 'Save failed', type: 'error' })
    } finally { setSaving(false) }
  }

  const activate = async (version) => {
    try {
      await api.post(`/prompts/${name}/activate/`, { version })
      toast?.({ title: 'Activated', description: `${name} v${version} is now active`, type: 'success' })
      load(); onChanged?.()
    } catch { toast?.({ title: 'Activate failed', type: 'error' }) }
  }

  const showDiff = async (to) => {
    const active = detail.versions.find(v => v.is_active) || detail.versions[detail.versions.length - 1]
    const from = diffFrom ?? active.version
    if (from === to) { toast?.({ title: 'Pick two different versions', type: 'info' }); return }
    try {
      const d = await api.get(`/prompts/${name}/diff/?from=${from}&to=${to}`)
      setDiff(d)
    } catch { toast?.({ title: 'Diff failed', type: 'error' }) }
  }

  if (!detail) {
    return <div className="flex items-center gap-2 text-gray-400 text-sm py-8"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>
  }

  const vars = parseVars(content)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Editor */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <code className="text-sm text-violet-300 bg-gray-800 px-2 py-1 rounded">{detail.name}</code>
          <span className="text-xs text-gray-500">{detail.version_count} versions</span>
        </div>
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          rows={10}
          className="w-full bg-gray-800 border border-gray-700/50 rounded-lg px-3 py-2 text-sm font-mono text-gray-200 focus:outline-none focus:border-violet-500 resize-y"
        />
        {vars.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {vars.map(v => <span key={v} className="text-xs font-mono bg-violet-500/15 text-violet-300 px-2 py-0.5 rounded">{`{{${v}}}`}</span>)}
          </div>
        )}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-xs text-gray-500 block mb-1">Model</label>
            <select value={model} onChange={e => setModel(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700/50 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500">
              {MODELS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Temp</label>
            <input type="number" step="0.1" min="0" max="2" value={temperature} onChange={e => setTemperature(Number(e.target.value))}
              className="w-full bg-gray-800 border border-gray-700/50 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500" />
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Max tokens</label>
            <input type="number" value={maxTokens} onChange={e => setMaxTokens(Number(e.target.value))}
              className="w-full bg-gray-800 border border-gray-700/50 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-violet-500" />
          </div>
        </div>
        <input value={commit} onChange={e => setCommit(e.target.value)} placeholder="Commit message (what changed?)"
          className="w-full bg-gray-800 border border-gray-700/50 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500" />
        <button onClick={saveVersion} disabled={saving}
          className="w-full flex items-center justify-center gap-2 py-2 text-sm bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white rounded-lg transition-all">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitCommit className="w-4 h-4" />} Save as new version
        </button>
      </div>

      {/* Version timeline */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-white">Version history</h4>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {detail.versions.map(v => (
            <div key={v.id} className="bg-gray-800/60 border border-gray-700/40 rounded-lg px-3 py-2.5">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs bg-gray-800 border border-gray-700 px-2 py-0.5 rounded text-violet-300">v{v.version}</span>
                <Badge label={v.status} />
                {v.is_active && <span className="text-xs text-emerald-400">● active</span>}
                <span className="ml-auto text-xs text-gray-600">{v.created_at}</span>
              </div>
              <p className="text-xs text-gray-400 mb-2">{v.commit_message || <span className="text-gray-600">no message</span>}</p>
              <div className="flex gap-1.5">
                {!v.is_active && (
                  <button onClick={() => activate(v.version)} className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-gray-700/50 text-gray-400 hover:text-emerald-400 hover:border-emerald-500/50 transition-all">
                    <Check className="w-3 h-3" /> Activate
                  </button>
                )}
                <button onClick={() => setDiffFrom(v.version)}
                  className={cn('flex items-center gap-1 px-2 py-1 text-xs rounded border transition-all',
                    diffFrom === v.version ? 'border-violet-500/60 text-violet-300' : 'border-gray-700/50 text-gray-400 hover:text-gray-200')}>
                  from
                </button>
                <button onClick={() => showDiff(v.version)} className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-gray-700/50 text-gray-400 hover:text-violet-400 hover:border-violet-500/50 transition-all">
                  <GitCompare className="w-3 h-3" /> diff →
                </button>
              </div>
            </div>
          ))}
        </div>

        {diff && (
          <div className="bg-gray-950 border border-gray-700/50 rounded-lg p-3 font-mono text-xs max-h-56 overflow-auto">
            <p className="text-gray-500 mb-2">diff v{diff.from} → v{diff.to}</p>
            {diff.diff_lines.map((l, i) => (
              <div key={i} className={cn('whitespace-pre-wrap px-1',
                l.type === 'add' && 'bg-emerald-500/10 text-emerald-300',
                l.type === 'del' && 'bg-red-500/10 text-red-300',
                l.type === 'hunk' && 'text-violet-400',
                l.type === 'ctx' && 'text-gray-500')}>
                {l.type === 'add' ? '+ ' : l.type === 'del' ? '- ' : '  '}{l.text}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ── New prompt form ──
function NewPrompt({ onClose, onCreated, toast }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [content, setContent] = useState('')
  const [model, setModel] = useState('GPT-4.1')
  const [saving, setSaving] = useState(false)

  const create = async () => {
    if (!name.trim() || !content.trim()) { toast?.({ title: 'Name and content required', type: 'error' }); return }
    setSaving(true)
    try {
      const p = await api.post('/prompts/', { name, description, content, model, commit_message: 'Initial version' })
      toast?.({ title: 'Prompt created', description: p.name, type: 'success' })
      onCreated?.(); onClose?.()
    } catch (e) {
      toast?.({ title: 'Create failed', description: 'Name may already exist.', type: 'error' })
    } finally { setSaving(false) }
  }

  return (
    <div className="space-y-3">
      <input value={name} onChange={e => setName(e.target.value)} placeholder="prompt-name (slug)"
        className="w-full bg-gray-800 border border-gray-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500" />
      <input value={description} onChange={e => setDescription(e.target.value)} placeholder="Description"
        className="w-full bg-gray-800 border border-gray-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500" />
      <textarea value={content} onChange={e => setContent(e.target.value)} rows={6} placeholder="Prompt template — use {{variables}}"
        className="w-full bg-gray-800 border border-gray-700/50 rounded-lg px-3 py-2 text-sm font-mono text-gray-200 focus:outline-none focus:border-violet-500" />
      <select value={model} onChange={e => setModel(e.target.value)}
        className="w-full bg-gray-800 border border-gray-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500">
        {MODELS.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
      <button onClick={create} disabled={saving}
        className="w-full flex items-center justify-center gap-2 py-2 text-sm bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white rounded-lg transition-all">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create prompt
      </button>
    </div>
  )
}

export default function LLMOps({ toast }) {
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('overview')
  const [prompts, setPrompts] = useState([])
  const [openPrompt, setOpenPrompt] = useState(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    api.get('/llmops/').then(setData).catch(() => toast?.({ title: 'Error', description: 'Failed to load LLMOps data.', type: 'error' }))
  }, [])

  const loadPrompts = () => api.get('/prompts/').then(d => setPrompts(d.prompts || [])).catch(() => {})
  useEffect(() => { loadPrompts() }, [])

  if (!data) {
    return <div className="flex items-center justify-center h-64 text-gray-500 gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Loading…</div>
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
          <FlaskConical className="w-6 h-6 text-violet-400" /> LLMOps / MLOps
        </h2>
        <p className="text-gray-500 text-sm mt-0.5">Prompt management, evaluations, model registry, and deployments</p>
      </div>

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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatsCard icon={FileCode}  label="Prompts"           value={prompts.length}                          color="violet" />
          <StatsCard icon={BarChart3} label="Evals Run"         value={formatNumber(data.summary.evals_run)}    color="blue" />
          <StatsCard icon={Package}   label="Models Registered" value={data.summary.models_registered}          color="emerald" />
          <StatsCard icon={Server}    label="Deployments"       value={data.summary.deployments}                color="amber" />
        </div>
      )}

      {/* Prompt Registry */}
      {tab === 'prompts' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setCreating(true)}
              className="flex items-center gap-2 px-3.5 py-2 text-sm bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-all">
              <Plus className="w-4 h-4" /> New Prompt
            </button>
          </div>
          <DataTable
            columns={[
              { key: 'name',          label: 'Prompt',  render: v => <code className="text-xs font-mono text-violet-300/80 bg-gray-800 px-1.5 py-0.5 rounded">{v}</code> },
              { key: 'version',       label: 'Active',  render: v => <span className="text-gray-400 text-xs">v{v}</span> },
              { key: 'model',         label: 'Model',   render: v => <code className="text-xs font-mono text-gray-300 bg-gray-800 px-1.5 py-0.5 rounded">{v}</code> },
              { key: 'var_count',     label: 'Vars',    render: v => <span className="text-gray-400 text-xs">{v}</span> },
              { key: 'version_count', label: 'History', render: v => <span className="text-gray-400 text-xs">{v} versions</span> },
              { key: 'status',        label: 'Status',  render: v => <Badge label={v} /> },
              { key: '_action',       label: '',        render: (_, row) => (
                <button onClick={() => setOpenPrompt(row.name)}
                  className="px-2 py-1 text-xs rounded border border-gray-700/50 text-gray-400 hover:text-violet-400 hover:border-violet-500/50 transition-all">
                  Open
                </button>
              ) },
            ]}
            data={prompts}
          />
        </div>
      )}

      {/* Evaluation */}
      {tab === 'evals' && (
        <DataTable
          columns={[
            { key: 'name',    label: 'Name',   render: v => <span className="text-white font-medium">{v}</span> },
            { key: 'prompt',  label: 'Prompt', render: v => <code className="text-xs font-mono text-violet-300/80 bg-gray-800 px-1.5 py-0.5 rounded">{v}</code> },
            { key: 'score',   label: 'Score',  render: (v, row) => {
              const pct = row.metric === 'Correctness' ? Math.round(v / 5 * 100) : Math.round(v * 100)
              return (
                <div className="flex items-center gap-2">
                  <div className="w-20 h-1.5 bg-gray-700 rounded-full"><div className="h-1.5 bg-emerald-500 rounded-full" style={{ width: pct + '%' }} /></div>
                  <span className="text-xs text-gray-400">{v}</span>
                </div>
              )
            } },
            { key: 'samples', label: 'Samples', className: 'text-gray-400' },
            { key: 'metric',  label: 'Metric',  className: 'text-gray-400 text-xs' },
            { key: 'status',  label: 'Status',  render: v => <Badge label={v} /> },
            { key: 'run_at',  label: 'Run At',  className: 'text-gray-500 whitespace-nowrap text-xs' },
          ]}
          data={data.evaluations}
        />
      )}

      {/* Model Registry */}
      {tab === 'models' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {data.model_registry.map(m => (
            <div key={m.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-white">{m.name}</span>
                  <code className="text-xs font-mono text-gray-500 bg-gray-800 px-1.5 py-0.5 rounded">{m.provider}</code>
                  <Badge label={m.status} />
                </div>
                <p className="text-xs text-gray-500">v{m.version} · {m.rpm} RPM · ${m.cost_per_1k}/1k tokens</p>
              </div>
              <button onClick={() => toast?.({ title: 'Deploy', description: m.name, type: 'success' })}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-700/50 text-gray-400 hover:border-violet-500/50 hover:text-violet-400 transition-all flex-shrink-0">
                Deploy
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Deployment */}
      {tab === 'deploys' && (
        <div className="space-y-4">
          {data.deployments.map(d => (
            <div key={d.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-white">{d.name}</span>
                <Badge label={d.status} />
              </div>
              <code className="text-xs font-mono text-violet-300/80 bg-gray-800 px-2 py-1 rounded block mb-3">{d.endpoint}</code>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div><p className="text-gray-500">Model</p><p className="text-gray-300 mt-0.5">{d.model}</p></div>
                <div><p className="text-gray-500">Requests/day</p><p className="text-gray-300 mt-0.5">{formatNumber(d.requests_today)}</p></div>
                <div><p className="text-gray-500">p99 Latency</p><p className="text-gray-300 mt-0.5">{d.p99_ms}ms</p></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Prompt detail modal */}
      <Modal open={!!openPrompt} onClose={() => setOpenPrompt(null)} title={openPrompt ? `Prompt — ${openPrompt}` : ''} size="xl">
        {openPrompt && <PromptDetail name={openPrompt} onClose={() => setOpenPrompt(null)} onChanged={loadPrompts} toast={toast} />}
      </Modal>

      {/* New prompt modal */}
      <Modal open={creating} onClose={() => setCreating(false)} title="New Prompt" size="lg">
        <NewPrompt onClose={() => setCreating(false)} onCreated={loadPrompts} toast={toast} />
      </Modal>
    </div>
  )
}
