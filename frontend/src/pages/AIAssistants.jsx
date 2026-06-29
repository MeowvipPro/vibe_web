import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bot, Users, Zap, Wrench, MessageCircle, Database,
  LayoutGrid, Loader2,
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import StatsCard from '../components/ui/StatsCard'
import DataTable from '../components/ui/DataTable'
import { api } from '../lib/api'
import { cn, formatNumber } from '../lib/utils'

const TABS = [
  { id: 'overview',  label: 'Overview',            icon: LayoutGrid },
  { id: 'chatbots',  label: 'Internal Chatbot',    icon: MessageCircle },
  { id: 'rag',       label: 'Agentic RAG',         icon: Database },
  { id: 'agents',    label: 'Tool Calling Agent',  icon: Wrench },
]

export default function AIAssistants({ toast }) {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/assistants/')
      .catch(() => toast?.({ title: 'Error', description: 'Failed to load assistants.', type: 'error' }))
      .then(d => d && setData(d))
  }, [])

  if (!data) return (
    <div className="flex items-center justify-center h-64 text-gray-500 gap-2">
      <Loader2 className="w-5 h-5 animate-spin" /> Loading…
    </div>
  )

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
          <Bot className="w-6 h-6 text-violet-400" /> AI Assistants
        </h2>
        <p className="text-gray-500 text-sm mt-0.5">Internal chatbots, RAG pipelines, and tool-calling agents</p>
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
            <StatsCard icon={MessageCircle} label="Chatbots"        value={data.summary.total_chatbots}                 color="violet" />
            <StatsCard icon={Users}         label="Active Sessions" value={formatNumber(data.summary.active_sessions)}  color="blue" />
            <StatsCard icon={Zap}           label="Avg Response"    value={`${data.summary.avg_response_ms}ms`}         color="emerald" />
            <StatsCard icon={Wrench}        label="Tools Connected" value={data.summary.tools_connected}                color="amber" />
          </div>

          <div className="space-y-3">
            {data.chatbots.map(bot => (
              <div key={bot.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-4 flex items-center gap-4">
                <div className="flex-1 flex items-center gap-3 flex-wrap">
                  <span className="text-sm font-medium text-white">{bot.name}</span>
                  <code className="text-xs font-mono text-violet-300/80 bg-gray-800 px-1.5 py-0.5 rounded">{bot.model}</code>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-500">{formatNumber(bot.sessions_today ?? 0)} sessions</span>
                  <Badge label={bot.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Internal Chatbot */}
      {tab === 'chatbots' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {data.chatbots.map(bot => (
            <div key={bot.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <span className="text-sm font-semibold text-white">{bot.name}</span>
                <div className="flex items-center gap-2">
                  <Badge label={bot.type} />
                  <Badge label={bot.status} />
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">Model</p>
                <code className="text-xs font-mono text-violet-300/80 bg-gray-800 px-1.5 py-0.5 rounded">{bot.model}</code>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-0.5">Sessions today</p>
                <p className="text-3xl font-semibold text-white">{formatNumber(bot.sessions_today ?? 0)}</p>
              </div>
              <button
                onClick={() => navigate('/playground')}
                className="w-full py-2 text-sm font-medium bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-all"
              >
                Open Chat
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Agentic RAG */}
      {tab === 'rag' && (
        <div className="space-y-4">
          {data.rag_pipelines.map(p => (
            <div key={p.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-sm font-semibold text-white">{p.name}</span>
                <Badge label={p.status} />
              </div>
              <div className="flex items-center gap-6 flex-wrap text-sm">
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Retriever</p>
                  <code className="text-xs font-mono text-violet-300/80 bg-gray-800 px-1.5 py-0.5 rounded">{p.retriever}</code>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Documents</p>
                  <p className="text-white font-medium">{formatNumber(p.docs_count ?? 0)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Queries today</p>
                  <p className="text-white font-medium">{p.queries_today ?? 0}</p>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Query load</span>
                  <span>{p.queries_today ?? 0} / 100</span>
                </div>
                <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-1.5 bg-violet-600 rounded-full"
                    style={{ width: `${Math.min((p.queries_today ?? 0), 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tool Calling Agent */}
      {tab === 'agents' && (
        <div className="space-y-4">
          {data.tool_agents.map(agent => (
            <div key={agent.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-sm font-semibold text-white">{agent.name}</span>
                <Badge label={agent.status} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(agent.tools ?? []).map(tool => (
                  <span key={tool} className="text-xs px-2 py-0.5 rounded bg-gray-700 text-gray-300">{tool}</span>
                ))}
              </div>
              <div className="flex items-center gap-6 flex-wrap text-sm">
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Runs today</p>
                  <p className="text-white font-medium">{agent.runs_today ?? 0}</p>
                </div>
                <div className="flex-1 min-w-[140px]">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Success rate</span>
                    <span>{agent.success_rate ?? 0}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-1.5 bg-emerald-500 rounded-full"
                      style={{ width: `${agent.success_rate ?? 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
