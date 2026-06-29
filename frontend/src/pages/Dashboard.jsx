import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FolderOpen, Brain, BookOpen, Users,
  Plus, Upload, Rocket, UserPlus,
  Rocket as RocketIcon, PlusCircle, Settings, Cpu,
  Clock, ArrowRight, ChevronRight, Sparkles, Workflow, FileText, FlaskConical, Lock
} from 'lucide-react'
import StatsCard from '../components/ui/StatsCard'
import Badge from '../components/ui/Badge'
import { StatsCardSkeleton } from '../components/ui/LoadingSkeleton'
import { mockDashboard } from '../data/mockData'
import { formatDate, cn } from '../lib/utils'

const ACTIVITY_ICONS = {
  deploy:  { icon: Rocket,     color: 'text-blue-400',   bg: 'bg-blue-500/10' },
  create:  { icon: PlusCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  upload:  { icon: Upload,     color: 'text-amber-400',  bg: 'bg-amber-500/10' },
  invite:  { icon: UserPlus,   color: 'text-violet-400', bg: 'bg-violet-500/10' },
  model:   { icon: Cpu,        color: 'text-pink-400',   bg: 'bg-pink-500/10' },
  update:  { icon: Settings,   color: 'text-gray-400',   bg: 'bg-gray-700' },
}

const QUICK_ACTIONS = [
  { icon: Plus,     label: 'New Project',     color: 'hover:border-violet-500/50 hover:bg-violet-500/5' },
  { icon: Upload,   label: 'Upload Dataset',  color: 'hover:border-blue-500/50 hover:bg-blue-500/5' },
  { icon: Rocket,   label: 'Deploy AI',       color: 'hover:border-emerald-500/50 hover:bg-emerald-500/5' },
  { icon: UserPlus, label: 'Invite User',     color: 'hover:border-amber-500/50 hover:bg-amber-500/5' },
]

export default function Dashboard({ toast }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    fetch('/api/dashboard/')
      .then(r => r.json())
      .catch(() => mockDashboard)
      .then(d => { setData(d); setLoading(false) })
  }, [])

  const stats = data?.stats ?? mockDashboard.stats
  const projects = data?.recent_projects ?? mockDashboard.recent_projects
  const activities = data?.activities ?? mockDashboard.activities

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold text-white">Good morning, Alex 👋</h2>
        <p className="text-gray-500 text-sm mt-1">Here's what's happening across your AI platform today.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <StatsCardSkeleton key={i} />)
        ) : (
          <>
            <StatsCard icon={FolderOpen} label="Projects"        value={stats.projects.value}        change={stats.projects.change}        color="violet" />
            <StatsCard icon={Brain}      label="AI Models"       value={stats.models.value}          change={stats.models.change}          color="blue" />
            <StatsCard icon={BookOpen}   label="Knowledge Bases" value={stats.knowledge_bases.value} change={stats.knowledge_bases.change} color="emerald" />
            <StatsCard icon={Users}      label="Active Users"    value={stats.active_users.value}    change={stats.active_users.change}    color="amber" />
          </>
        )}
      </div>

      {/* Category Summary Strip */}
      <div className="flex gap-3 overflow-x-auto pb-1">
        {[
          { label: 'AI Products', value: '128', unit: 'active sessions', metric: '4 chatbots running', to: '/assistants', color: 'violet' },
          { label: 'Automation', value: '143', unit: 'runs today', metric: '7 workflows active', to: '/automation', color: 'blue' },
          { label: 'Document AI', value: '97.3%', unit: 'accuracy', metric: '4,820 docs processed', to: '/document-ai', color: 'emerald' },
          { label: 'LLMOps', value: '24', unit: 'prompt versions', metric: '5 deployments healthy', to: '/llmops', color: 'amber' },
          { label: 'Governance', value: '142', unit: 'audit events', metric: '2 policy violations', to: '/governance', color: 'violet' },
        ].map(c => (
          <button key={c.label} onClick={() => navigate(c.to)}
            className="bg-gray-900 border border-gray-700/50 rounded-xl p-4 hover:border-violet-500/40 hover:bg-gray-800/40 transition-all text-left flex-shrink-0 min-w-[160px] flex flex-col gap-1 group">
            <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wider">{c.label}</span>
            <span className="text-xl font-semibold text-white">{c.value}</span>
            <span className="text-xs text-gray-500">{c.unit}</span>
            <span className="text-xs text-gray-600 mt-0.5">{c.metric}</span>
          </button>
        ))}
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Projects */}
        <div className="xl:col-span-2 bg-gray-900 border border-gray-700/50 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-700/50">
            <h3 className="text-sm font-semibold text-white">Recent Projects</h3>
            <button
              onClick={() => navigate('/projects')}
              className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 transition-colors"
            >
              View all <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700/30">
                {['Project', 'Owner', 'Model', 'Status', 'Created'].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700/20">
              {projects.slice(0, 5).map(p => (
                <tr
                  key={p.id}
                  onClick={() => navigate(`/projects/${p.id}`)}
                  className="cursor-pointer hover:bg-gray-800/50 transition-colors group"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-violet-600/20 flex items-center justify-center flex-shrink-0">
                        <FolderOpen className="w-3.5 h-3.5 text-violet-400" />
                      </div>
                      <span className="text-white font-medium group-hover:text-violet-300 transition-colors">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-gray-400">{p.owner}</td>
                  <td className="px-5 py-3.5 text-gray-400 font-mono text-xs">{p.model}</td>
                  <td className="px-5 py-3.5"><Badge label={p.status} /></td>
                  <td className="px-5 py-3.5 text-gray-500 text-xs">{formatDate(p.created)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Quick Actions */}
        <div className="bg-gray-900 border border-gray-700/50 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-700/50">
            <h3 className="text-sm font-semibold text-white">Quick Actions</h3>
          </div>
          <div className="p-4 grid grid-cols-2 gap-2">
            {[
              { label: 'AI Playground', to: '/playground', icon: Sparkles, desc: 'Chat with LLMs' },
              { label: 'AI Automation', to: '/automation', icon: Workflow, desc: 'Manage workflows' },
              { label: 'Document AI', to: '/document-ai', icon: FileText, desc: 'Process documents' },
              { label: 'Knowledge', to: '/knowledge', icon: BookOpen, desc: 'Manage knowledge' },
              { label: 'LLMOps', to: '/llmops', icon: FlaskConical, desc: 'Prompts & evals' },
              { label: 'Governance', to: '/governance', icon: Lock, desc: 'Security & costs' },
            ].map(({ label, to, icon: Icon, desc }) => (
              <button key={to} onClick={() => navigate(to)}
                className="flex items-center gap-3 p-3 rounded-xl border border-gray-700/50 text-left hover:border-violet-500/40 hover:bg-gray-800/40 transition-all group">
                <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-violet-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-white truncate">{label}</p>
                  <p className="text-xs text-gray-600 truncate">{desc}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Mini activity */}
          <div className="px-5 pb-4">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Recent</p>
            <div className="space-y-3">
              {activities.slice(0, 3).map(a => {
                const cfg = ACTIVITY_ICONS[a.type] || ACTIVITY_ICONS.update
                const Icon = cfg.icon
                return (
                  <div key={a.id} className="flex items-start gap-3">
                    <div className={`w-7 h-7 rounded-lg ${cfg.bg} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-3.5 h-3.5 ${cfg.color}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-gray-300 leading-snug">{a.message}</p>
                      <p className="text-xs text-gray-600 mt-0.5">{a.time}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="bg-gray-900 border border-gray-700/50 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-700/50">
          <h3 className="text-sm font-semibold text-white">Activity Timeline</h3>
        </div>
        <div className="p-5">
          <div className="relative">
            <div className="absolute left-[22px] top-3 bottom-3 w-px bg-gray-700/50" />
            <div className="space-y-5">
              {activities.map(a => {
                const cfg = ACTIVITY_ICONS[a.type] || ACTIVITY_ICONS.update
                const Icon = cfg.icon
                return (
                  <div key={a.id} className="flex items-start gap-4 relative">
                    <div className={`relative z-10 w-11 h-11 rounded-xl ${cfg.bg} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-4.5 h-4.5 ${cfg.color}`} size={18} />
                    </div>
                    <div className="flex-1 pt-2">
                      <p className="text-sm text-gray-300">{a.message}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500">{a.user}</span>
                        <span className="w-1 h-1 rounded-full bg-gray-700" />
                        <span className="text-xs text-gray-600 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {a.time}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
