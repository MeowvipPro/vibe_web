import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  FolderOpen, Users, Database, Brain, Rocket,
  ArrowLeft, Settings, Globe, GitBranch
} from 'lucide-react'
import Breadcrumb from '../components/layout/Breadcrumb'
import Badge from '../components/ui/Badge'
import Avatar from '../components/ui/Avatar'

const PROJECTS = {
  '1': { id: '1', name: 'Sales Assistant',  owner: 'Alice Chen',  status: 'Active',   model: 'GPT-4.1',      created: '2026-05-12', description: 'AI-powered sales conversation assistant that helps reps qualify leads, answer product questions, and draft follow-up emails.' },
  '2': { id: '2', name: 'Legal Copilot',    owner: 'Bob Martinez',status: 'Active',   model: 'Claude Sonnet', created: '2026-04-28', description: 'Automated legal document review, summarization, and compliance checking with citation tracking.' },
  '3': { id: '3', name: 'Invoice AI',       owner: 'Carol Kim',   status: 'Deployed', model: 'GPT-4.1',      created: '2026-04-10', description: 'Extracts and validates invoice data from PDFs, routes for approval, and syncs with ERP systems.' },
  '4': { id: '4', name: 'Internal Chatbot', owner: 'David Lee',   status: 'Draft',    model: 'Llama 3.3',    created: '2026-06-01', description: 'Employee self-service bot for HR questions, IT support, and internal policy lookup.' },
  '5': { id: '5', name: 'Code Review Bot',  owner: 'Emma Wilson', status: 'Active',   model: 'Claude Sonnet', created: '2026-03-15', description: 'Automated code review assistant that checks for bugs, security issues, and style violations.' },
  '6': { id: '6', name: 'Data Analyst AI',  owner: 'Frank Zhang', status: 'Draft',    model: 'Gemini Pro',   created: '2026-06-20', description: 'Natural language interface for querying internal data warehouses and generating visualizations.' },
}

const MEMBERS = [
  { name: 'Alice Chen',   email: 'alice@acme.ai', role: 'Admin',     avatar: 'AC' },
  { name: 'Bob Martinez', email: 'bob@acme.ai',   role: 'Developer', avatar: 'BM' },
  { name: 'Emma Wilson',  email: 'emma@acme.ai',  role: 'Viewer',    avatar: 'EW' },
]
const DATASETS = [
  { name: 'sales_conversations.jsonl', size: '14.2 MB', records: '8,400', status: 'Indexed' },
  { name: 'product_catalog.csv',       size: '2.1 MB',  records: '1,240', status: 'Indexed' },
  { name: 'crm_export_q2.json',        size: '8.7 MB',  records: '5,120', status: 'Processing' },
]

const TABS = [
  { id: 'overview',    label: 'Overview',    icon: FolderOpen },
  { id: 'members',     label: 'Members',     icon: Users },
  { id: 'datasets',    label: 'Datasets',    icon: Database },
  { id: 'models',      label: 'Models',      icon: Brain },
  { id: 'deployment',  label: 'Deployment',  icon: Rocket },
]

export default function ProjectDetail({ toast }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [tab, setTab] = useState('overview')

  const project = PROJECTS[id] || PROJECTS['1']

  return (
    <div className="space-y-6 animate-fade-in">
      <Breadcrumb extra={{ label: project.name }} />

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/projects')}
            className="w-9 h-9 rounded-lg bg-gray-800 border border-gray-700/50 flex items-center justify-center text-gray-400 hover:text-white transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-12 h-12 rounded-xl bg-violet-600/20 flex items-center justify-center">
            <FolderOpen className="w-6 h-6 text-violet-400" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-semibold text-white">{project.name}</h2>
              <Badge label={project.status} />
            </div>
            <p className="text-sm text-gray-500 mt-0.5">Owner: {project.owner} · Model: {project.model}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => toast({ title: 'Settings', description: 'Project settings panel opening...', type: 'info' })}
            className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400 bg-gray-800 border border-gray-700/50 rounded-lg hover:text-white transition-all"
          >
            <Settings className="w-4 h-4" /> Settings
          </button>
          <button
            onClick={() => toast({ title: 'Deploy', description: 'Deployment pipeline triggered.', type: 'success' })}
            className="flex items-center gap-2 px-3 py-2 text-sm text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-all"
          >
            <Rocket className="w-4 h-4" /> Deploy
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-700/50">
        <nav className="flex gap-1">
          {TABS.map(({ id: tid, label, icon: Icon }) => (
            <button
              key={tid}
              onClick={() => setTab(tid)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
                tab === tid
                  ? 'border-violet-500 text-violet-400'
                  : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
              <h3 className="text-sm font-medium text-white mb-2">Description</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{project.description}</p>
            </div>
            <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
              <h3 className="text-sm font-medium text-white mb-4">Configuration</h3>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Base Model', value: project.model },
                  { label: 'Temperature', value: '0.7' },
                  { label: 'Max Tokens', value: '4,096' },
                  { label: 'Top-P', value: '0.95' },
                  { label: 'System Prompt', value: 'Custom' },
                  { label: 'RAG Enabled', value: 'Yes' },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-xs text-gray-500 mb-0.5">{label}</p>
                    <p className="text-sm text-white font-medium">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
              <h3 className="text-sm font-medium text-white mb-4">Stats</h3>
              <div className="space-y-3">
                {[
                  { label: 'Total Requests',  value: '12,847' },
                  { label: 'Avg Latency',     value: '198ms' },
                  { label: 'Tokens Used',     value: '8.4M' },
                  { label: 'Estimated Cost',  value: '$42.10' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">{label}</span>
                    <span className="text-sm font-medium text-white">{value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
              <h3 className="text-sm font-medium text-white mb-3">Endpoints</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 bg-gray-800 rounded-lg">
                  <Globe className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-xs text-gray-400 font-mono truncate">api.acme.ai/v1/{project.id}</span>
                </div>
                <div className="flex items-center gap-2 p-2 bg-gray-800 rounded-lg">
                  <GitBranch className="w-3.5 h-3.5 text-blue-400" />
                  <span className="text-xs text-gray-400 font-mono">Branch: main</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'members' && (
        <div className="bg-gray-900 border border-gray-700/50 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-700/50">
            <h3 className="text-sm font-medium text-white">Team Members ({MEMBERS.length})</h3>
            <button
              onClick={() => toast({ title: 'Invite sent', description: 'Member invitation sent.', type: 'success' })}
              className="flex items-center gap-2 px-3 py-1.5 text-xs text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-all"
            >
              <Users className="w-3.5 h-3.5" /> Invite
            </button>
          </div>
          <div className="divide-y divide-gray-700/30">
            {MEMBERS.map(m => (
              <div key={m.email} className="flex items-center gap-4 px-5 py-4">
                <Avatar initials={m.avatar} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-white">{m.name}</p>
                  <p className="text-xs text-gray-500">{m.email}</p>
                </div>
                <Badge label={m.role} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'datasets' && (
        <div className="bg-gray-900 border border-gray-700/50 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-700/50">
            <h3 className="text-sm font-medium text-white">Datasets ({DATASETS.length})</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700/30">
                {['Name', 'Size', 'Records', 'Status'].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700/20">
              {DATASETS.map(d => (
                <tr key={d.name} className="hover:bg-gray-800/40 transition-colors">
                  <td className="px-5 py-4 text-gray-300 font-mono text-xs">{d.name}</td>
                  <td className="px-5 py-4 text-gray-500 text-xs">{d.size}</td>
                  <td className="px-5 py-4 text-gray-500 text-xs">{d.records}</td>
                  <td className="px-5 py-4"><Badge label={d.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'models' && (
        <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-6">
          <div className="flex items-center gap-4 p-4 bg-gray-800 rounded-xl border border-gray-700/50">
            <div className="w-10 h-10 rounded-xl bg-violet-600/20 flex items-center justify-center">
              <Brain className="w-5 h-5 text-violet-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-white">{project.model}</p>
              <p className="text-xs text-gray-500">Primary model · Fine-tuned</p>
            </div>
            <Badge label="Active" />
          </div>
        </div>
      )}

      {tab === 'deployment' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[
            { env: 'Production', url: `api.acme.ai/v1/${project.id}`, status: project.status === 'Deployed' ? 'Active' : 'Inactive', updated: '2026-06-20' },
            { env: 'Staging',    url: `staging-api.acme.ai/v1/${project.id}`, status: 'Active', updated: '2026-06-25' },
          ].map(d => (
            <div key={d.env} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-white">{d.env}</h3>
                <Badge label={d.status} />
              </div>
              <p className="text-xs text-gray-400 font-mono mb-3">{d.url}</p>
              <p className="text-xs text-gray-600">Last deployed: {formatDate(d.updated)}</p>
              <button
                onClick={() => toast({ title: `Deploying to ${d.env}`, description: 'Pipeline triggered.', type: 'success' })}
                className="mt-4 w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-all"
              >
                <Rocket className="w-4 h-4" /> Deploy to {d.env}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}
