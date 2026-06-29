import { useNavigate } from 'react-router-dom'
import {
  Database, MessageSquare, Package, Activity,
  CheckCircle, Shield, Server, Zap, ExternalLink
} from 'lucide-react'
import Badge from '../components/ui/Badge'

const ICON_MAP = {
  database: Database, 'message-square': MessageSquare, package: Package,
  activity: Activity, 'check-circle': CheckCircle, shield: Shield,
  server: Server, zap: Zap,
}

const SERVICES = [
  { id: 1, name: 'Vector Database',    icon: 'database',        status: 'Active',       description: 'pgvector-powered semantic search and retrieval for knowledge bases. Supports cosine, L2, and inner product similarity.' },
  { id: 2, name: 'Prompt Management',  icon: 'message-square',  status: 'Active',       description: 'Version-controlled prompt templates with A/B testing, rollback, and team collaboration workflows.' },
  { id: 3, name: 'Model Registry',     icon: 'package',         status: 'Active',       description: 'Centralized registry for managing model versions, deployments, and performance benchmarks.' },
  { id: 4, name: 'Tracing',            icon: 'activity',        status: 'Active',       description: 'End-to-end LLM call tracing with span-level visibility. Integrates with Langfuse for observability.' },
  { id: 5, name: 'Evaluation',         icon: 'check-circle',    status: 'Active',       description: 'Automated model evaluation pipelines with RAGAS, custom metrics, and regression detection.' },
  { id: 6, name: 'Guardrails',         icon: 'shield',          status: 'Active',       description: 'Content moderation, PII detection, toxicity filtering, and configurable safety policy enforcement.' },
  { id: 7, name: 'MCP Server',         icon: 'server',          status: 'Beta',         description: 'Model Context Protocol server for standardized tool use, external integrations, and agent orchestration.' },
  { id: 8, name: 'Automation',         icon: 'zap',             status: 'Coming Soon',  description: 'n8n-powered workflow automation for AI pipeline orchestration, triggers, and scheduled jobs.' },
]

const STATUS_GLOW = {
  Active:        'shadow-emerald-500/10',
  Beta:          'shadow-amber-500/10',
  'Coming Soon': 'shadow-purple-500/10',
}

export default function AIServices({ toast }) {
  const navigate = useNavigate()
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-semibold text-white">AI Services</h2>
        <p className="text-gray-500 text-sm mt-0.5">Core infrastructure services powering your AI platform</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {SERVICES.map(svc => {
          const Icon = ICON_MAP[svc.icon] || Database
          return (
            <div
              key={svc.id}
              className={`bg-gray-900 border border-gray-700/50 rounded-xl p-5 flex flex-col hover:border-gray-600/70 transition-all duration-200 shadow-lg ${STATUS_GLOW[svc.status]}`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-gray-800 border border-gray-700/50 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-gray-300" />
                </div>
                <Badge label={svc.status} />
              </div>

              <h3 className="text-sm font-semibold text-white mb-2">{svc.name}</h3>
              <p className="text-xs text-gray-500 leading-relaxed flex-1 mb-4">{svc.description}</p>

              <button
                onClick={() => {
                  if (svc.status === 'Coming Soon') {
                    toast({ title: 'Coming Soon', description: `${svc.name} will be available soon.`, type: 'info' })
                  } else if (svc.name === 'Guardrails') {
                    navigate('/guardrails')
                  } else if (svc.name === 'Tracing') {
                    navigate('/tracing')
                  } else {
                    toast({ title: svc.name, description: 'Opening service dashboard...', type: 'success' })
                  }
                }}
                disabled={svc.status === 'Coming Soon'}
                className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg border transition-all
                  disabled:opacity-40 disabled:cursor-not-allowed
                  enabled:border-gray-700/50 enabled:text-gray-400 enabled:hover:border-violet-500/50 enabled:hover:text-violet-400 enabled:hover:bg-violet-500/5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {svc.status === 'Coming Soon' ? 'Coming Soon' : 'Open'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
