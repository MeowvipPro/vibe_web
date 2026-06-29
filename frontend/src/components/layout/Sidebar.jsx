import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Bot, FolderOpen, BookOpen,
  Users, BarChart2, Settings2, ChevronLeft, ChevronRight, ChevronDown,
  Sparkles, ShieldCheck, Activity, Workflow, FileText, Eye,
  FlaskConical, Plug, Lock, Package, Database, KanbanSquare
} from 'lucide-react'
import { cn } from '../../lib/utils'

const NAV_GROUPS = [
  {
    id: 'top', label: null,
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', to: '/' },
    ]
  },
  {
    id: 'ai-products', label: 'AI Products',
    items: [
      { icon: Bot, label: 'AI Assistants', to: '/assistants' },
      { icon: Sparkles, label: 'AI Playground', to: '/playground' },
      { icon: Workflow, label: 'AI Automation', to: '/automation' },
      { icon: FileText, label: 'Document AI', to: '/document-ai' },
      { icon: Eye, label: 'Model Vision', to: '/vision' },
    ]
  },
  {
    id: 'intelligence', label: 'Intelligence',
    items: [
      { icon: BookOpen, label: 'Knowledge', to: '/knowledge' },
      { icon: Database, label: 'Datasets', to: '/datasets' },
      { icon: FlaskConical, label: 'LLMOps / MLOps', to: '/llmops' },
    ]
  },
  {
    id: 'engineering', label: 'Engineering',
    items: [
      { icon: KanbanSquare, label: 'Tickets', to: '/tickets' },
    ]
  },
  {
    id: 'platform', label: 'Platform',
    items: [
      { icon: FolderOpen, label: 'Projects', to: '/projects' },
      { icon: ShieldCheck, label: 'Guardrails', to: '/guardrails' },
      { icon: Activity, label: 'Tracing', to: '/tracing' },
      { icon: Plug, label: 'MCP Config', to: '/mcp' },
      { icon: Package, label: 'Skills & Plugins', to: '/skills' },
    ]
  },
  {
    id: 'admin', label: 'Admin',
    items: [
      { icon: Users, label: 'Users', to: '/users' },
      { icon: BarChart2, label: 'Monitoring', to: '/monitoring' },
      { icon: Lock, label: 'Governance', to: '/governance' },
      { icon: Settings2, label: 'Settings', to: '/settings' },
    ]
  },
]

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const [foldedGroups, setFoldedGroups] = useState({})
  const location = useLocation()

  const toggleGroup = (id) => {
    setFoldedGroups(prev => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <aside
      className={cn(
        'relative flex flex-col h-screen bg-gray-900 border-r border-gray-700/50 transition-all duration-300 ease-in-out flex-shrink-0',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className={cn(
        'flex items-center h-16 border-b border-gray-700/50 px-4 flex-shrink-0',
        collapsed ? 'justify-center' : 'gap-3'
      )}>
        <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center flex-shrink-0">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        {!collapsed && (
          <div>
            <div className="text-sm font-semibold text-white leading-tight">AI Portal</div>
            <div className="text-xs text-gray-500">Enterprise Foundry</div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 overflow-y-auto no-scrollbar">
        {NAV_GROUPS.map((g) => (
          <div key={g.id}>
            {g.label && !collapsed && (
              <button
                onClick={() => toggleGroup(g.id)}
                className="flex items-center justify-between w-full px-3 py-1.5 mt-2 first:mt-0 group/header"
              >
                <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-widest">{g.label}</span>
                <ChevronDown className={cn('w-3 h-3 text-gray-700 transition-transform', foldedGroups[g.id] && '-rotate-90')} />
              </button>
            )}
            {!foldedGroups[g.id] && (
              <div className="space-y-1">
                {g.items.map(({ icon: Icon, label, to }) => {
                  const isActive = to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(to)

                  return (
                    <NavLink
                      key={to}
                      to={to}
                      title={collapsed ? label : undefined}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group',
                        isActive
                          ? 'bg-violet-600/15 text-violet-400'
                          : 'text-gray-400 hover:bg-gray-800 hover:text-white',
                        collapsed && 'justify-center px-2'
                      )}
                    >
                      <Icon className={cn(
                        'w-4.5 h-4.5 flex-shrink-0 transition-colors',
                        isActive ? 'text-violet-400' : 'text-gray-500 group-hover:text-white'
                      )} size={18} />
                      {!collapsed && <span>{label}</span>}
                      {isActive && !collapsed && (
                        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-violet-400" />
                      )}
                    </NavLink>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* User */}
      <div className={cn(
        'flex items-center border-t border-gray-700/50 p-4 gap-3',
        collapsed && 'justify-center'
      )}>
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-xs font-semibold text-white flex-shrink-0">
          AJ
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <div className="text-sm font-medium text-white truncate">Alex Johnson</div>
            <div className="text-xs text-gray-500 truncate">alex@acme.ai</div>
          </div>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-700 transition-all z-10"
      >
        {collapsed
          ? <ChevronRight className="w-3 h-3" />
          : <ChevronLeft className="w-3 h-3" />}
      </button>
    </aside>
  )
}
