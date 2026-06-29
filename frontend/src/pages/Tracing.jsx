import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Activity, Loader2, RefreshCw, ChevronRight, Clock, Cpu,
  User, Hash, Coins, Sparkles, ArrowLeft, Zap,
} from 'lucide-react'
import { api } from '../lib/api'
import { cn, formatNumber } from '../lib/utils'

// Render an input/output value that may be a string or a JSON object.
function asText(val) {
  if (val == null) return ''
  if (typeof val === 'string') return val
  try { return JSON.stringify(val, null, 2) } catch { return String(val) }
}

function fmtTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d)) return iso
  return d.toLocaleString()
}

function relTime(iso) {
  if (!iso) return ''
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (isNaN(diff)) return ''
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

function fmtLatency(seconds) {
  if (seconds == null) return '—'
  const ms = seconds * 1000
  if (ms < 1000) return `${Math.round(ms)} ms`
  return `${seconds.toFixed(2)} s`
}

function ObservationCard({ obs }) {
  const usage = obs.usage || {}
  const isGen = obs.type === 'GENERATION'
  return (
    <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-700/40 flex items-center gap-2 flex-wrap">
        <span className={cn(
          'inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded',
          isGen ? 'bg-violet-500/15 text-violet-300' : 'bg-gray-700/60 text-gray-300'
        )}>
          {isGen ? <Sparkles className="w-3 h-3" /> : <Zap className="w-3 h-3" />}
          {obs.type || 'SPAN'}
        </span>
        <span className="text-sm font-medium text-white">{obs.name || 'observation'}</span>
        {obs.model && (
          <code className="text-xs font-mono text-cyan-300/80 bg-gray-900/60 px-1.5 py-0.5 rounded ml-1">{obs.model}</code>
        )}
        <span className="ml-auto text-xs text-gray-500 flex items-center gap-1">
          <Clock className="w-3 h-3" /> {obs.latency_ms != null ? `${obs.latency_ms} ms` : '—'}
        </span>
      </div>
      <div className="p-4 space-y-3">
        {(usage.input != null || usage.output != null || usage.total != null) && (
          <div className="flex gap-4 text-xs">
            <span className="text-gray-500">Input tokens <span className="text-gray-200 font-mono">{usage.input ?? '—'}</span></span>
            <span className="text-gray-500">Output tokens <span className="text-gray-200 font-mono">{usage.output ?? '—'}</span></span>
            <span className="text-gray-500">Total <span className="text-gray-200 font-mono">{usage.total ?? '—'}</span></span>
          </div>
        )}
        {obs.input != null && (
          <div>
            <p className="text-xs text-gray-500 mb-1">Input</p>
            <pre className="text-xs font-mono text-gray-300 bg-gray-900/60 border border-gray-700/40 rounded-lg p-3 whitespace-pre-wrap break-words max-h-48 overflow-y-auto">{asText(obs.input)}</pre>
          </div>
        )}
        {obs.output != null && (
          <div>
            <p className="text-xs text-gray-500 mb-1">Output</p>
            <pre className="text-xs font-mono text-emerald-200/90 bg-gray-900/60 border border-gray-700/40 rounded-lg p-3 whitespace-pre-wrap break-words max-h-48 overflow-y-auto">{asText(obs.output)}</pre>
          </div>
        )}
      </div>
    </div>
  )
}

function TraceDetail({ traceId, onBack }) {
  const [trace, setTrace] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    api.get(`/traces/${traceId}/`)
      .then(d => { if (active) { setTrace(d.trace); if (!d.trace) setError('Trace not found.') } })
      .catch(() => active && setError('Failed to load trace.'))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [traceId])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading trace…
      </div>
    )
  }

  if (error || !trace) {
    return (
      <div className="space-y-4">
        <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to traces
        </button>
        <div className="bg-gray-900 border border-gray-700/50 border-dashed rounded-xl p-10 text-center text-gray-500 text-sm">
          {error || 'Trace not found.'}
        </div>
      </div>
    )
  }

  const meta = [
    { icon: Hash, label: 'Trace ID', value: trace.id },
    { icon: User, label: 'User', value: trace.user_id || '—' },
    { icon: Clock, label: 'Latency', value: fmtLatency(trace.latency) },
    { icon: Coins, label: 'Cost', value: trace.total_cost != null ? `$${Number(trace.total_cost).toFixed(5)}` : '—' },
  ]

  return (
    <div className="space-y-5">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to traces
      </button>

      {/* Trace header */}
      <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <Activity className="w-4 h-4 text-violet-400" />
          <h3 className="text-base font-semibold text-white">{trace.name || 'trace'}</h3>
          {(trace.tags || []).map(t => (
            <span key={t} className="text-xs px-2 py-0.5 rounded bg-gray-800 text-gray-400">{t}</span>
          ))}
        </div>
        <p className="text-xs text-gray-500">{fmtTime(trace.timestamp)}</p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
          {meta.map(({ icon: Icon, label, value }) => (
            <div key={label} className="bg-gray-800/50 border border-gray-700/40 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
                <Icon className="w-3.5 h-3.5" /> {label}
              </div>
              <p className="text-sm text-white font-mono truncate" title={String(value)}>{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Trace I/O */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-4">
          <p className="text-xs text-gray-500 mb-2">Trace Input</p>
          <pre className="text-xs font-mono text-gray-300 bg-gray-800/60 border border-gray-700/40 rounded-lg p-3 whitespace-pre-wrap break-words max-h-56 overflow-y-auto">{asText(trace.input) || '—'}</pre>
        </div>
        <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-4">
          <p className="text-xs text-gray-500 mb-2">Trace Output</p>
          <pre className="text-xs font-mono text-emerald-200/90 bg-gray-800/60 border border-gray-700/40 rounded-lg p-3 whitespace-pre-wrap break-words max-h-56 overflow-y-auto">{asText(trace.output) || '—'}</pre>
        </div>
      </div>

      {/* Observations */}
      <div>
        <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-gray-500" />
          Observations
          <span className="text-xs text-gray-600 font-normal">({trace.observations?.length || 0})</span>
        </h4>
        <div className="space-y-3">
          {(trace.observations || []).map(o => <ObservationCard key={o.id} obs={o} />)}
          {(!trace.observations || trace.observations.length === 0) && (
            <div className="bg-gray-900 border border-gray-700/50 border-dashed rounded-xl p-8 text-center text-gray-600 text-sm">
              No observations on this trace.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function TraceList({ onSelect }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [configured, setConfigured] = useState(true)

  const load = () => {
    setLoading(true)
    api.get('/traces/?limit=30')
      .then(d => { setData(d.traces || []); setConfigured(d.configured !== false) })
      .catch(() => setData([]))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{configured ? `${data?.length || 0} recent traces` : 'Langfuse not configured'}</p>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-400 border border-gray-700/50 rounded-lg hover:text-white hover:border-violet-500/50 transition-all"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} /> Refresh
        </button>
      </div>

      {loading && !data && (
        <div className="flex items-center justify-center h-48 text-gray-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading traces…
        </div>
      )}

      {!loading && configured && data && data.length === 0 && (
        <div className="bg-gray-900 border border-gray-700/50 border-dashed rounded-xl p-10 text-center text-gray-500 text-sm">
          No traces yet. Send a message in the Playground to generate one.
        </div>
      )}

      {!configured && (
        <div className="bg-gray-900 border border-gray-700/50 border-dashed rounded-xl p-10 text-center text-gray-500 text-sm">
          Langfuse credentials are not set on the server. Add them to <code className="font-mono text-gray-400">backend/.env</code>.
        </div>
      )}

      <div className="space-y-2">
        {(data || []).map(t => (
          <button
            key={t.id}
            onClick={() => onSelect(t.id)}
            className="w-full text-left bg-gray-900 border border-gray-700/50 rounded-xl p-4 hover:border-violet-500/40 hover:bg-gray-800/40 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-violet-500/10 flex items-center justify-center flex-shrink-0">
                <Activity className="w-4 h-4 text-violet-400" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white truncate">{t.name || 'trace'}</span>
                  <span className="text-xs text-gray-600">·</span>
                  <span className="text-xs text-gray-500">{relTime(t.timestamp)}</span>
                </div>
                <p className="text-xs text-gray-500 truncate mt-0.5">{asText(t.input) || '—'}</p>
              </div>
              <div className="hidden sm:flex items-center gap-4 text-xs text-gray-500 flex-shrink-0">
                <span title="Observations">{t.observation_count ?? 0} obs</span>
                <span title="Latency">{fmtLatency(t.latency)}</span>
                {t.user_id && <span className="text-gray-600 truncate max-w-[120px]">{t.user_id}</span>}
              </div>
              <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-violet-400 transition-colors flex-shrink-0" />
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Tracing() {
  const navigate = useNavigate()
  const { traceId } = useParams()

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
            <Activity className="w-6 h-6 text-violet-400" /> Tracing
          </h2>
          <p className="text-gray-500 text-sm mt-0.5">
            End-to-end LLM call traces, captured live via the Langfuse API and rendered in-app.
          </p>
        </div>
      </div>

      {traceId
        ? <TraceDetail traceId={traceId} onBack={() => navigate('/tracing')} />
        : <TraceList onSelect={(id) => navigate(`/tracing/${id}`)} />}
    </div>
  )
}
