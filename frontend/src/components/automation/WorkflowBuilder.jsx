import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Play, Zap, Bot, GitBranch, CheckSquare, Bell, Plug, Database,
  Plus, Trash2, Sparkles, X, Loader2, Save,
} from 'lucide-react'
import { api } from '../../lib/api'
import { cn } from '../../lib/utils'

export const NODE_W = 190
export const NODE_H = 64

// Two architecture layers, mirroring the target stack:
//   engine = Business Workflow Engine (n8n / Kestra / Temporal / Camunda)
//   ai     = AI Logic Layer (LangGraph + RAG + Tools + Guardrails)
// type -> icon + accent classes + layer. Drives both the palette and the canvas nodes.
export const NODE_META = {
  trigger:     { label: 'Trigger',     icon: Play,       layer: 'engine', ring: 'border-violet-500/60',  dot: 'bg-violet-500',  text: 'text-violet-300' },
  fetch:       { label: 'Fetch data',  icon: Database,   layer: 'engine', ring: 'border-blue-500/60',    dot: 'bg-blue-500',    text: 'text-blue-300' },
  approval:    { label: 'Approval',    icon: CheckSquare,layer: 'engine', ring: 'border-emerald-500/60', dot: 'bg-emerald-500', text: 'text-emerald-300' },
  notify:      { label: 'Notify',      icon: Bell,       layer: 'engine', ring: 'border-sky-500/60',     dot: 'bg-sky-500',     text: 'text-sky-300' },
  integration: { label: 'Integration', icon: Plug,       layer: 'engine', ring: 'border-indigo-500/60',  dot: 'bg-indigo-500',  text: 'text-indigo-300' },
  update:      { label: 'Update',      icon: Zap,        layer: 'engine', ring: 'border-teal-500/60',    dot: 'bg-teal-500',    text: 'text-teal-300' },
  condition:   { label: 'Condition',   icon: GitBranch,  layer: 'engine', ring: 'border-amber-500/60',   dot: 'bg-amber-500',   text: 'text-amber-300' },
  ai:          { label: 'AI step',     icon: Bot,        layer: 'ai',     ring: 'border-fuchsia-500/60', dot: 'bg-fuchsia-500', text: 'text-fuchsia-300' },
}

const ENGINE_TYPES = ['trigger', 'fetch', 'approval', 'notify', 'integration', 'update', 'condition']

// AI Logic presets — each drops an `ai` node pre-named with a LangGraph-style task.
const AI_PRESETS = [
  { task: 'extract',   name: 'Extract fields' },
  { task: 'compare',   name: 'Compare PO' },
  { task: 'detect',    name: 'Detect anomalies' },
  { task: 'explain',   name: 'Explain risk' },
  { task: 'summarize', name: 'Generate summary' },
  { task: 'classify',  name: 'Classify / route' },
]
const AI_TASKS = AI_PRESETS.map(p => p.task)

// A ready-made combined graph: n8n/Kestra orchestration (left) handing off to a
// LangGraph AI sub-flow (right) and back — the invoice example from the spec.
const INVOICE_TEMPLATE = {
  name: 'Invoice Processing',
  project: 'FIN',
  description: 'Orchestration engine receives the invoice and routes approval/ERP; a LangGraph AI layer extracts fields, compares the PO, detects anomalies, explains risk and summarizes.',
  trigger: 'Webhook',
  nodes: [
    { id: 'e1', type: 'trigger',     name: 'Receive invoice',        config: {}, x: 40, y: 40 },
    { id: 'a1', type: 'ai',          name: 'Extract invoice fields', config: { task: 'extract' },   x: 330, y: 40 },
    { id: 'a2', type: 'ai',          name: 'Compare PO',             config: { task: 'compare' },   x: 330, y: 150 },
    { id: 'a3', type: 'ai',          name: 'Detect anomalies',       config: { task: 'detect' },    x: 330, y: 260 },
    { id: 'a4', type: 'ai',          name: 'Explain risk',           config: { task: 'explain' },   x: 330, y: 370 },
    { id: 'a5', type: 'ai',          name: 'Generate summary',       config: { task: 'summarize' }, x: 330, y: 480 },
    { id: 'e2', type: 'approval',    name: 'Assign approver',        config: {}, x: 40, y: 480 },
    { id: 'e3', type: 'notify',      name: 'Send Teams notification',config: { channel: 'teams' }, x: 40, y: 590 },
    { id: 'e4', type: 'approval',    name: 'Wait for approval',      config: {}, x: 40, y: 700 },
    { id: 'e5', type: 'integration', name: 'Push to ERP',            config: { target: 'ERP' }, x: 40, y: 810 },
  ],
  edges: [
    ['e1', 'a1'], ['a1', 'a2'], ['a2', 'a3'], ['a3', 'a4'], ['a4', 'a5'],
    ['a5', 'e2'], ['e2', 'e3'], ['e3', 'e4'], ['e4', 'e5'],
  ].map(([s, t]) => ({ id: `${s}-${t}`, source: s, target: t, label: '' })),
}

const anchorOut = (n) => ({ x: n.x + NODE_W / 2, y: n.y + NODE_H })
const anchorIn = (n) => ({ x: n.x + NODE_W / 2, y: n.y })

function edgePath(a, b) {
  const dy = Math.max(40, Math.abs(b.y - a.y) / 2)
  return `M ${a.x} ${a.y} C ${a.x} ${a.y + dy}, ${b.x} ${b.y - dy}, ${b.x} ${b.y}`
}

/** Read-only graph render — reused for card previews and the editor canvas. */
export function WorkflowGraph({ nodes = [], edges = [], compact = false, selectedId, onSelectNode,
  onNodeMouseDown, onHandleMouseDown, onNodeMouseUp, onDeleteEdge, linking, scale = 1 }) {
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]))
  const maxX = Math.max(NODE_W + 80, ...nodes.map(n => n.x + NODE_W + 40))
  const maxY = Math.max(NODE_H + 80, ...nodes.map(n => n.y + NODE_H + 60))

  return (
    <div className="relative" style={{ width: maxX, height: maxY, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
      <svg className="absolute inset-0 pointer-events-none" width={maxX} height={maxY}>
        <defs>
          <marker id="wf-arrow" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L7,3 L0,6 Z" className="fill-violet-400" />
          </marker>
        </defs>
        {edges.map(e => {
          const s = byId[e.source], t = byId[e.target]
          if (!s || !t) return null
          const d = edgePath(anchorOut(s), anchorIn(t))
          return (
            <g key={e.id}>
              <path d={d} className="stroke-violet-400/70" strokeWidth="2" fill="none" markerEnd="url(#wf-arrow)" />
              {onDeleteEdge && (
                <path d={d} stroke="transparent" strokeWidth="14" fill="none"
                  className="pointer-events-auto cursor-pointer"
                  onClick={(ev) => { ev.stopPropagation(); onDeleteEdge(e.id) }} />
              )}
            </g>
          )
        })}
        {linking && linking.cur && byId[linking.source] && (
          <path d={edgePath(anchorOut(byId[linking.source]), linking.cur)}
            className="stroke-violet-300/60" strokeWidth="2" strokeDasharray="5 4" fill="none" />
        )}
      </svg>

      {nodes.map(n => {
        const meta = NODE_META[n.type] || NODE_META.ai
        const Icon = meta.icon
        return (
          <div key={n.id}
            onMouseDown={onNodeMouseDown ? (e) => onNodeMouseDown(e, n) : undefined}
            onMouseUp={onNodeMouseUp ? () => onNodeMouseUp(n) : undefined}
            onClick={onSelectNode ? (e) => { e.stopPropagation(); onSelectNode(n.id) } : undefined}
            className={cn(
              'absolute rounded-xl border bg-gray-800 shadow-lg flex items-center gap-2.5 px-3 select-none',
              meta.ring,
              onNodeMouseDown ? 'cursor-grab active:cursor-grabbing' : '',
              selectedId === n.id ? 'ring-2 ring-violet-500' : '',
            )}
            style={{ left: n.x, top: n.y, width: NODE_W, height: NODE_H }}>
            <span className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-gray-900', meta.text)}>
              <Icon className="w-4 h-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[10px] uppercase tracking-wide text-gray-500">
                {meta.layer === 'ai' ? 'LangGraph · AI' : 'Engine'}
              </span>
              <span className="block text-sm text-white truncate" style={{ maxWidth: NODE_W - 70 }}>{n.name}</span>
            </span>
            {/* out handle */}
            {onHandleMouseDown && (
              <span
                onMouseDown={(e) => { e.stopPropagation(); onHandleMouseDown(e, n) }}
                title="Drag to connect"
                className="absolute left-1/2 -translate-x-1/2 -bottom-2 w-4 h-4 rounded-full bg-violet-500 border-2 border-gray-900 cursor-crosshair hover:scale-125 transition-transform" />
            )}
          </div>
        )
      })}
    </div>
  )
}

const blankNode = (type, i, opts = {}) => ({
  id: `n${Date.now()}${i}`,
  type,
  name: opts.name || (NODE_META[type] || NODE_META.ai).label,
  config: opts.config || {},
  // engine nodes settle in the left column, AI-logic nodes in the right column.
  x: (NODE_META[type]?.layer === 'ai' ? 330 : 40) + (i % 2) * 20,
  y: 40 + i * 96,
})

/** Full-screen node+edge workflow editor. */
export default function WorkflowBuilder({ initial, onClose, onSaved, toast }) {
  const editing = !!initial?.id
  const [name, setName] = useState(initial?.name || '')
  const [project, setProject] = useState(initial?.project || '')
  const [description, setDescription] = useState(initial?.description || '')
  const [trigger, setTrigger] = useState(initial?.trigger || 'Manual')
  const [status, setStatus] = useState(initial?.status || 'Draft')
  const [nodes, setNodes] = useState(initial?.nodes?.length ? initial.nodes : [blankNode('trigger', 0)])
  const [edges, setEdges] = useState(initial?.edges || [])
  const [selectedId, setSelectedId] = useState(null)
  const [linking, setLinking] = useState(null)
  const [aiText, setAiText] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const canvasRef = useRef(null)
  const dragRef = useRef(null)

  const toCanvas = useCallback((e) => {
    const r = canvasRef.current?.getBoundingClientRect()
    if (!r) return { x: 0, y: 0 }
    return { x: e.clientX - r.left + canvasRef.current.scrollLeft, y: e.clientY - r.top + canvasRef.current.scrollTop }
  }, [])

  // global mouse handlers for dragging nodes and drawing links
  useEffect(() => {
    const move = (e) => {
      if (dragRef.current) {
        const p = toCanvas(e)
        const { id, dx, dy } = dragRef.current
        setNodes(prev => prev.map(n => n.id === id
          ? { ...n, x: Math.max(0, p.x - dx), y: Math.max(0, p.y - dy) } : n))
      } else if (linking) {
        setLinking(l => l && { ...l, cur: toCanvas(e) })
      }
    }
    const up = () => { dragRef.current = null; setLinking(l => (l ? null : l)) }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
    return () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up) }
  }, [linking, toCanvas])

  const onNodeMouseDown = (e, n) => {
    if (e.button !== 0) return
    const p = toCanvas(e)
    dragRef.current = { id: n.id, dx: p.x - n.x, dy: p.y - n.y }
  }
  const onHandleMouseDown = (e, n) => setLinking({ source: n.id, cur: toCanvas(e) })
  const onNodeMouseUp = (n) => {
    if (linking && linking.source !== n.id) {
      setEdges(prev => prev.some(x => x.source === linking.source && x.target === n.id)
        ? prev
        : [...prev, { id: `${linking.source}-${n.id}`, source: linking.source, target: n.id, label: '' }])
    }
    setLinking(null)
  }

  const addNode = (type, opts) => {
    const n = blankNode(type, nodes.length, opts)
    setNodes(prev => [...prev, n])
    setSelectedId(n.id)
  }
  const loadTemplate = (tpl) => {
    setNodes(tpl.nodes); setEdges(tpl.edges); setSelectedId(null)
    if (!name) setName(tpl.name)
    if (!project) setProject(tpl.project || '')
    if (tpl.trigger) setTrigger(tpl.trigger)
    if (!description) setDescription(tpl.description || '')
    toast?.({ title: `Loaded template: ${tpl.name}`, type: 'info' })
  }
  const deleteNode = (id) => {
    setNodes(prev => prev.filter(n => n.id !== id))
    setEdges(prev => prev.filter(e => e.source !== id && e.target !== id))
    setSelectedId(s => (s === id ? null : s))
  }
  const deleteEdge = (id) => setEdges(prev => prev.filter(e => e.id !== id))
  const updateSelected = (patch) =>
    setNodes(prev => prev.map(n => (n.id === selectedId ? { ...n, ...patch } : n)))

  const selected = nodes.find(n => n.id === selectedId)

  const buildWithAI = async () => {
    if (!aiText.trim()) return
    setAiLoading(true)
    try {
      const draft = await api.post('/workflows/ai-build/', { description: aiText })
      if (draft.nodes?.length) { setNodes(draft.nodes); setEdges(draft.edges || []) }
      if (draft.name && !name) setName(draft.name)
      if (draft.project && !project) setProject(draft.project)
      if (draft.trigger) setTrigger(draft.trigger)
      if (draft.description && !description) setDescription(draft.description)
      setSelectedId(null)
      toast?.({ title: 'Workflow drafted by AI', description: `${draft.source === 'llm' ? 'Claude' : 'Heuristic'} generated ${draft.nodes?.length || 0} nodes.`, type: 'success' })
    } catch {
      toast?.({ title: 'AI build failed', type: 'error' })
    } finally {
      setAiLoading(false)
    }
  }

  const save = async () => {
    if (!name.trim()) { toast?.({ title: 'Name is required', type: 'error' }); return }
    setSaving(true)
    const body = { name: name.trim(), project: project.trim(), description, trigger, status, nodes, edges }
    try {
      const saved = editing
        ? await api.put(`/workflows/${initial.id}/`, body)
        : await api.post('/workflows/', body)
      toast?.({ title: editing ? 'Workflow updated' : 'Workflow created', type: 'success' })
      onSaved?.(saved)
      onClose()
    } catch {
      toast?.({ title: 'Save failed', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gray-950">
      {/* Top bar */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-gray-700/50 bg-gray-900 flex-wrap">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Workflow name"
          className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm w-56 placeholder-gray-500 focus:outline-none focus:border-violet-500" />
        <input value={project} onChange={e => setProject(e.target.value)} placeholder="Project (e.g. HR)"
          className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm w-32 placeholder-gray-500 focus:outline-none focus:border-violet-500" />
        <select value={trigger} onChange={e => setTrigger(e.target.value)}
          className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-500">
          {['Manual', 'Webhook', 'Schedule', 'Event'].map(t => <option key={t}>{t}</option>)}
        </select>
        <select value={status} onChange={e => setStatus(e.target.value)}
          className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-500">
          {['Draft', 'Active', 'Paused'].map(t => <option key={t}>{t}</option>)}
        </select>
        <div className="flex-1" />
        <button onClick={save} disabled={saving}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-all disabled:opacity-60">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
        </button>
        <button onClick={onClose}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 transition-all">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 flex min-h-0">
        {/* Palette */}
        <div className="w-52 border-r border-gray-700/50 bg-gray-900 p-3 space-y-3 overflow-y-auto">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-violet-300/80 px-1 mb-1.5">Workflow Engine</p>
            <p className="text-[10px] text-gray-600 px-1 mb-1.5 -mt-1">n8n · Kestra · Temporal</p>
            {ENGINE_TYPES.map(type => {
              const meta = NODE_META[type]
              const Icon = meta.icon
              return (
                <button key={type} onClick={() => addNode(type)}
                  className="w-full flex items-center gap-2 px-2.5 py-2 text-sm text-gray-300 rounded-lg hover:bg-gray-800 transition-all text-left">
                  <span className={cn('w-6 h-6 rounded-md flex items-center justify-center bg-gray-800', meta.text)}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  {meta.label}
                  <Plus className="w-3.5 h-3.5 ml-auto text-gray-600" />
                </button>
              )
            })}
          </div>

          <div className="h-px bg-gray-700/50" />

          <div>
            <p className="text-[11px] uppercase tracking-wide text-fuchsia-300/80 px-1 mb-1.5">AI Logic Layer</p>
            <p className="text-[10px] text-gray-600 px-1 mb-1.5 -mt-1">LangGraph · RAG · Tools</p>
            {AI_PRESETS.map(p => (
              <button key={p.task} onClick={() => addNode('ai', { name: p.name, config: { task: p.task } })}
                className="w-full flex items-center gap-2 px-2.5 py-2 text-sm text-gray-300 rounded-lg hover:bg-gray-800 transition-all text-left">
                <span className={cn('w-6 h-6 rounded-md flex items-center justify-center bg-gray-800', NODE_META.ai.text)}>
                  <Bot className="w-3.5 h-3.5" />
                </span>
                {p.name}
                <Plus className="w-3.5 h-3.5 ml-auto text-gray-600" />
              </button>
            ))}
          </div>

          <div className="h-px bg-gray-700/50" />
          <button onClick={() => loadTemplate(INVOICE_TEMPLATE)}
            className="w-full flex items-center gap-2 px-2.5 py-2 text-sm text-violet-300 rounded-lg border border-violet-500/30 bg-violet-600/10 hover:bg-violet-600/20 transition-all text-left">
            <Sparkles className="w-3.5 h-3.5" /> Invoice template
          </button>
        </div>

        {/* Canvas */}
        <div ref={canvasRef} onClick={() => setSelectedId(null)}
          className="flex-1 relative overflow-auto bg-[radial-gradient(circle,#1f2937_1px,transparent_1px)] [background-size:22px_22px]">
          <div className="p-6">
            <WorkflowGraph
              nodes={nodes} edges={edges} selectedId={selectedId}
              onSelectNode={setSelectedId}
              onNodeMouseDown={onNodeMouseDown}
              onHandleMouseDown={onHandleMouseDown}
              onNodeMouseUp={onNodeMouseUp}
              onDeleteEdge={deleteEdge}
              linking={linking}
            />
          </div>
          <p className="absolute bottom-3 left-4 text-xs text-gray-600">Drag nodes to move · drag the bottom dot onto another node to connect · click an edge to delete</p>
        </div>

        {/* Inspector */}
        <div className="w-72 border-l border-gray-700/50 bg-gray-900 p-4 space-y-5 overflow-y-auto">
          {/* AI builder */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-violet-400" /> AI builder
            </p>
            <textarea value={aiText} onChange={e => setAiText(e.target.value)} rows={3}
              placeholder="Describe what this workflow should do, e.g. 'When an invoice arrives, extract totals, get finance approval over $5k, then post to ERP.'"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 resize-none" />
            <button onClick={buildWithAI} disabled={aiLoading || !aiText.trim()}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium bg-violet-600/20 text-violet-300 border border-violet-500/40 rounded-lg hover:bg-violet-600/30 transition-all disabled:opacity-50">
              {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Generate graph
            </button>
          </div>

          <div className="h-px bg-gray-700/50" />

          {/* Selected node */}
          {selected ? (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-white">Selected node</p>
              <div>
                <label className="text-xs text-gray-500">Label</label>
                <input value={selected.name} onChange={e => updateSelected({ name: e.target.value })}
                  className="mt-1 w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500" />
              </div>
              <div>
                <label className="text-xs text-gray-500">Type</label>
                <select value={selected.type} onChange={e => updateSelected({ type: e.target.value })}
                  className="mt-1 w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500">
                  <optgroup label="Workflow Engine">
                    {ENGINE_TYPES.map(t => <option key={t} value={t}>{NODE_META[t].label}</option>)}
                  </optgroup>
                  <optgroup label="AI Logic">
                    <option value="ai">AI step</option>
                  </optgroup>
                </select>
              </div>
              {selected.type === 'ai' && (
                <div>
                  <label className="text-xs text-gray-500">AI task</label>
                  <select value={selected.config?.task || ''}
                    onChange={e => updateSelected({ config: { ...selected.config, task: e.target.value } })}
                    className="mt-1 w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500">
                    <option value="">(choose task)</option>
                    {AI_TASKS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              )}
              <button onClick={() => deleteNode(selected.id)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium bg-red-600/15 text-red-300 border border-red-500/30 rounded-lg hover:bg-red-600/25 transition-all">
                <Trash2 className="w-4 h-4" /> Delete node
              </button>
            </div>
          ) : (
            <p className="text-sm text-gray-500">Select a node to edit it, or add one from the palette.</p>
          )}

          <div className="h-px bg-gray-700/50" />
          <div>
            <label className="text-xs text-gray-500">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2}
              className="mt-1 w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 resize-none" />
          </div>
          <p className="text-xs text-gray-600">{nodes.length} node(s) · {edges.length} edge(s)</p>
        </div>
      </div>
    </div>
  )
}
