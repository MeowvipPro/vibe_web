import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, FolderOpen, MoreHorizontal } from 'lucide-react'
import DataTable from '../components/ui/DataTable'
import Badge from '../components/ui/Badge'
import SearchBox from '../components/ui/SearchBox'
import Modal from '../components/ui/Modal'
import { formatDate } from '../lib/utils'

const MOCK_PROJECTS = [
  { id: '1', name: 'Sales Assistant',  owner: 'Alice Chen',    status: 'Active',   created: '2026-05-12', model: 'GPT-4.1',      members: 4, datasets: 3 },
  { id: '2', name: 'Legal Copilot',    owner: 'Bob Martinez',  status: 'Active',   created: '2026-04-28', model: 'Claude Sonnet', members: 3, datasets: 7 },
  { id: '3', name: 'Invoice AI',       owner: 'Carol Kim',     status: 'Deployed', created: '2026-04-10', model: 'GPT-4.1',      members: 2, datasets: 5 },
  { id: '4', name: 'Internal Chatbot', owner: 'David Lee',     status: 'Draft',    created: '2026-06-01', model: 'Llama 3.3',    members: 1, datasets: 2 },
  { id: '5', name: 'Code Review Bot',  owner: 'Emma Wilson',   status: 'Active',   created: '2026-03-15', model: 'Claude Sonnet', members: 5, datasets: 1 },
  { id: '6', name: 'Data Analyst AI',  owner: 'Frank Zhang',   status: 'Draft',    created: '2026-06-20', model: 'Gemini Pro',   members: 2, datasets: 4 },
]

const MODELS = ['GPT-4.1', 'Claude Sonnet 4.5', 'Gemini Pro', 'Llama 3.3', 'Qwen 2.5']

export default function Projects({ toast }) {
  const [projects, setProjects] = useState(MOCK_PROJECTS)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', model: 'GPT-4.1' })
  const navigate = useNavigate()

  const filtered = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.owner.toLowerCase().includes(search.toLowerCase())
  )

  const handleCreate = () => {
    if (!form.name.trim()) return
    const newProject = {
      id: String(Date.now()),
      name: form.name,
      description: form.description,
      model: form.model,
      owner: 'Alex Johnson',
      status: 'Draft',
      created: new Date().toISOString().split('T')[0],
      members: 1,
      datasets: 0,
    }
    setProjects(prev => [newProject, ...prev])
    setShowModal(false)
    setForm({ name: '', description: '', model: 'GPT-4.1' })
    toast({ title: 'Project created', description: `"${newProject.name}" has been created.`, type: 'success' })
  }

  const columns = [
    {
      key: 'name', label: 'Project',
      render: (v, row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-violet-600/20 flex items-center justify-center flex-shrink-0">
            <FolderOpen className="w-4 h-4 text-violet-400" />
          </div>
          <div>
            <div className="text-white font-medium text-sm">{v}</div>
            <div className="text-xs text-gray-500">{row.model}</div>
          </div>
        </div>
      )
    },
    { key: 'owner', label: 'Owner', render: v => <span className="text-gray-400">{v}</span> },
    { key: 'members', label: 'Members', render: v => <span className="text-gray-400">{v} members</span> },
    { key: 'status', label: 'Status', render: v => <Badge label={v} /> },
    { key: 'created', label: 'Created', render: v => <span className="text-gray-500 text-xs">{formatDate(v)}</span> },
    {
      key: 'id', label: '', className: 'w-10',
      render: () => (
        <button
          onClick={e => e.stopPropagation()}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-600 hover:text-gray-300 hover:bg-gray-700 transition-all"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      )
    },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-white">Projects</h2>
          <p className="text-gray-500 text-sm mt-0.5">{projects.length} projects total</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-lg transition-all"
        >
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      <SearchBox value={search} onChange={setSearch} placeholder="Search projects..." className="max-w-sm" />

      <DataTable
        columns={columns}
        data={filtered}
        onRowClick={row => navigate(`/projects/${row.id}`)}
        emptyMessage="No projects match your search."
      />

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Create New Project">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Project Name</label>
            <input
              autoFocus
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Customer Support Bot"
              className="w-full px-3 py-2.5 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="Describe your project..."
              rows={3}
              className="w-full px-3 py-2.5 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all resize-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Base Model</label>
            <select
              value={form.model}
              onChange={e => setForm(f => ({ ...f, model: e.target.value }))}
              className="w-full px-3 py-2.5 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:border-violet-500 transition-all"
            >
              {MODELS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setShowModal(false)}
              className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              disabled={!form.name.trim()}
              className="px-4 py-2 text-sm bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-all"
            >
              Create Project
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
