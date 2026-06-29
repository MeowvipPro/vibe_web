import { useState, useRef, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Send, Bot, User, Plus, Trash2, ChevronDown, Sliders, Activity, Brain } from 'lucide-react'
import { FAKE_RESPONSES } from '../data/mockData'
import { cn } from '../lib/utils'
import { genTraceId } from '../lib/langfuse'
import { api } from '../lib/api'

const MODELS = ['GPT-4.1', 'Claude Sonnet 4.5', 'Gemini Pro', 'Llama 3.3', 'Qwen 2.5']
const DEFAULT_SYSTEM = 'You are a helpful enterprise AI assistant. Be concise, accurate, and professional.'

function Message({ role, content, model, traceId }) {
  return (
    <div className={cn('flex gap-3 group', role === 'user' ? 'flex-row-reverse' : 'flex-row')}>
      <div className={cn(
        'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5',
        role === 'user' ? 'bg-violet-600' : 'bg-gray-700'
      )}>
        {role === 'user'
          ? <User className="w-4 h-4 text-white" />
          : <Bot className="w-4 h-4 text-gray-300" />}
      </div>
      <div className={cn(
        'max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap',
        role === 'user'
          ? 'bg-violet-600 text-white rounded-tr-sm'
          : 'bg-gray-800 text-gray-200 rounded-tl-sm'
      )}>
        {content}
        {role === 'assistant' && (
          <div className="mt-1.5 flex items-center gap-2 text-xs text-gray-500">
            <span>{model}</span>
            {traceId && (
              <>
                <span className="text-gray-700">·</span>
                <Link
                  to={`/tracing/${traceId}`}
                  title={`View trace ${traceId}`}
                  className="inline-flex items-center gap-1 text-violet-400 hover:text-violet-300 transition-colors"
                >
                  <Activity className="w-3 h-3" /> View trace
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0">
        <Bot className="w-4 h-4 text-gray-300" />
      </div>
      <div className="bg-gray-800 rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1.5 items-center">
        {[0, 1, 2].map(i => (
          <span
            key={i}
            className="w-2 h-2 rounded-full bg-gray-500 animate-bounce"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
    </div>
  )
}

const WELCOME = { id: 'welcome', role: 'assistant', content: 'Hello! I\'m your AI assistant. How can I help you today?', model: 'GPT-4.1' }

export default function Playground() {
  const [convos, setConvos] = useState([])
  const [activeId, setActiveId] = useState(null)        // null = unsaved draft
  const [messages, setMessages] = useState([WELCOME])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [model, setModel] = useState('GPT-4.1')
  const [temperature, setTemperature] = useState(0.7)
  const [maxTokens, setMaxTokens] = useState(2048)
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM)
  const [recalled, setRecalled] = useState([])
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  const loadConvos = useCallback(async () => {
    try {
      const res = await api.get('/playground/conversations/')
      setConvos(res.conversations || [])
    } catch { /* offline — keep current draft */ }
  }, [])

  useEffect(() => { loadConvos() }, [loadConvos])

  const startDraft = () => {
    setActiveId(null)
    setMessages([WELCOME])
    setRecalled([])
    setSystemPrompt(DEFAULT_SYSTEM)
  }

  const openConvo = async (id) => {
    if (id === activeId) return
    try {
      const c = await api.get(`/playground/conversations/${id}/`)
      setActiveId(c.id)
      setModel(c.model || 'GPT-4.1')
      setTemperature(c.temperature ?? 0.7)
      setMaxTokens(c.max_tokens ?? 2048)
      setSystemPrompt(c.system_prompt || DEFAULT_SYSTEM)
      setRecalled([])
      const msgs = (c.messages || []).map(m => ({
        id: m.id, role: m.role, content: m.content, model: m.model, traceId: m.trace_id,
      }))
      setMessages(msgs.length ? msgs : [WELCOME])
    } catch { /* ignore */ }
  }

  const deleteConvo = async (id, e) => {
    e.stopPropagation()
    try { await api.del(`/playground/conversations/${id}/`) } catch { /* ignore */ }
    setConvos(prev => prev.filter(c => c.id !== id))
    if (id === activeId) startDraft()
  }

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || typing) return
    setInput('')
    const userMsg = { id: Date.now(), role: 'user', content: text }
    setMessages(prev => [...prev, userMsg])
    setTyping(true)

    let reply
    try {
      // Backend persists the turn, replays history (memory), and returns the
      // conversation id so the thread survives reloads + selection.
      const res = await api.post('/playground/chat/', {
        message: text, model, temperature, max_tokens: maxTokens,
        system_prompt: systemPrompt,
        conversation_id: activeId,
      })
      reply = { content: res.response, model: res.model || model, traceId: res.trace_id }
      setRecalled(res.recalled_facts || [])
      if (res.conversation_id && res.conversation_id !== activeId) setActiveId(res.conversation_id)
      loadConvos()  // refresh titles / previews in the sidebar
    } catch {
      // Offline fallback so the demo never breaks.
      await new Promise(r => setTimeout(r, 600 + Math.random() * 800))
      reply = { content: FAKE_RESPONSES[Math.floor(Math.random() * FAKE_RESPONSES.length)], model, traceId: genTraceId() }
    }

    setTyping(false)
    setMessages(prev => [...prev, { id: Date.now() + 1, role: 'assistant', ...reply }])
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  const realMsgs = messages.filter(m => m.id !== 'welcome')

  return (
    <div className="flex gap-0 h-[calc(100vh-7rem)] -m-6 animate-fade-in">

      {/* Left — Conversation History */}
      <div className="w-56 flex-shrink-0 flex flex-col bg-gray-900 border-r border-gray-700/50">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-700/50">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Conversations</span>
          <button
            onClick={startDraft}
            title="New conversation"
            className="w-6 h-6 rounded-md flex items-center justify-center text-gray-500 hover:text-white hover:bg-gray-700 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {activeId === null && (
            <div className="px-3 py-2.5 rounded-lg bg-violet-600/15 text-violet-300">
              <p className="text-xs font-medium truncate">New conversation</p>
              <p className="text-xs text-gray-600 truncate mt-0.5">Unsaved draft</p>
            </div>
          )}
          {convos.map(c => (
            <button
              key={c.id}
              onClick={() => openConvo(c.id)}
              className={cn(
                'w-full text-left px-3 py-2.5 rounded-lg transition-all group/c relative',
                activeId === c.id ? 'bg-violet-600/15 text-violet-300' : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              )}
            >
              <p className="text-xs font-medium truncate pr-5">{c.title}</p>
              <p className="text-xs text-gray-600 truncate mt-0.5">{c.message_count} msgs · {c.preview || 'empty'}</p>
              <span
                onClick={(e) => deleteConvo(c.id, e)}
                title="Delete conversation"
                className="absolute right-2 top-2.5 opacity-0 group-hover/c:opacity-100 text-gray-500 hover:text-red-400 transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
          {convos.length === 0 && activeId !== null && (
            <p className="text-xs text-gray-600 px-3 py-2">No saved conversations yet.</p>
          )}
        </div>
      </div>

      {/* Center — Chat */}
      <div className="flex-1 flex flex-col min-w-0 bg-gray-950">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
          {messages.map(m => (
            <Message key={m.id} role={m.role} content={m.content} model={m.model} traceId={m.traceId} />
          ))}
          {typing && <TypingIndicator />}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-gray-700/50 bg-gray-900 px-4 py-4">
          {recalled.length > 0 && (
            <div className="max-w-4xl mx-auto mb-2 flex items-center gap-2 text-xs text-violet-300">
              <Brain className="w-3.5 h-3.5" />
              <span className="text-gray-500">Recalled from memory:</span>
              <span className="truncate">{recalled.join(' · ')}</span>
            </div>
          )}
          <div className="flex gap-3 items-end max-w-4xl mx-auto">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Send a message... (Enter to send, Shift+Enter for new line)"
              rows={1}
              className="flex-1 px-4 py-3 text-sm bg-gray-800 border border-gray-700/50 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all resize-none leading-relaxed"
              style={{ minHeight: '44px', maxHeight: '160px' }}
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim() || typing}
              className="w-11 h-11 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all flex-shrink-0"
            >
              <Send className="w-4 h-4 text-white" />
            </button>
          </div>
          <p className="text-xs text-gray-600 text-center mt-2">Conversations are persisted with memory. AI responses are simulated.</p>
        </div>
      </div>

      {/* Right — Parameters */}
      <div className="w-72 flex-shrink-0 bg-gray-900 border-l border-gray-700/50 flex flex-col overflow-y-auto">
        <div className="px-4 py-3.5 border-b border-gray-700/50 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-gray-500" />
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Parameters</span>
        </div>
        <div className="p-4 space-y-6">
          {/* Model */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-2">Model</label>
            <div className="relative">
              <select
                value={model}
                onChange={e => setModel(e.target.value)}
                className="w-full appearance-none px-3 py-2.5 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:border-violet-500 transition-all pr-8"
              >
                {MODELS.map(m => <option key={m}>{m}</option>)}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
            </div>
          </div>

          {/* Temperature */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-400">Temperature</label>
              <span className="text-xs font-mono text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded">{temperature.toFixed(1)}</span>
            </div>
            <input
              type="range" min="0" max="1" step="0.1"
              value={temperature}
              onChange={e => setTemperature(parseFloat(e.target.value))}
              className="w-full accent-violet-500"
            />
            <div className="flex justify-between text-xs text-gray-600 mt-1">
              <span>Precise</span><span>Creative</span>
            </div>
          </div>

          {/* Max Tokens */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-400">Max Tokens</label>
              <span className="text-xs font-mono text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded">{maxTokens.toLocaleString()}</span>
            </div>
            <input
              type="range" min="256" max="8192" step="256"
              value={maxTokens}
              onChange={e => setMaxTokens(parseInt(e.target.value))}
              className="w-full accent-violet-500"
            />
            <div className="flex justify-between text-xs text-gray-600 mt-1">
              <span>256</span><span>8,192</span>
            </div>
          </div>

          {/* System Prompt */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-2">System Prompt</label>
            <textarea
              rows={5}
              value={systemPrompt}
              onChange={e => setSystemPrompt(e.target.value)}
              className="w-full px-3 py-2.5 text-xs bg-gray-800 border border-gray-700/50 rounded-lg text-gray-300 placeholder-gray-600 focus:outline-none focus:border-violet-500 transition-all resize-none leading-relaxed"
            />
            <p className="text-xs text-gray-600 mt-1">Sent with every message and saved per conversation.</p>
          </div>

          {/* Stats */}
          <div className="bg-gray-800/50 rounded-xl p-3 space-y-2">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Session Stats</p>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Status</span>
              <span className="text-gray-300">{activeId === null ? 'Draft' : `Saved #${activeId}`}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Messages</span>
              <span className="text-gray-300">{realMsgs.length}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Memory facts</span>
              <span className="text-gray-300">{recalled.length}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Est. Tokens</span>
              <span className="text-gray-300">~{realMsgs.reduce((a, m) => a + m.content.split(' ').length * 1.3, 0).toFixed(0)}</span>
            </div>
          </div>

          <button
            onClick={startDraft}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs text-gray-400 border border-gray-700/50 rounded-lg hover:text-violet-300 hover:border-violet-500/30 transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> New conversation
          </button>
        </div>
      </div>
    </div>
  )
}
