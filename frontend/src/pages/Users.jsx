import { useState } from 'react'
import { UserPlus, MoreHorizontal } from 'lucide-react'
import DataTable from '../components/ui/DataTable'
import Badge from '../components/ui/Badge'
import Avatar from '../components/ui/Avatar'
import SearchBox from '../components/ui/SearchBox'
import Modal from '../components/ui/Modal'

const INIT_USERS = [
  { id: 1, name: 'Alice Chen',   email: 'alice@acme.ai',  role: 'Admin',     status: 'Active',   avatar: 'AC', joined: 'Jan 15, 2025', projects: 3 },
  { id: 2, name: 'Bob Martinez', email: 'bob@acme.ai',    role: 'Developer', status: 'Active',   avatar: 'BM', joined: 'Feb 20, 2025', projects: 2 },
  { id: 3, name: 'Carol Kim',    email: 'carol@acme.ai',  role: 'Developer', status: 'Active',   avatar: 'CK', joined: 'Mar 8, 2025',  projects: 2 },
  { id: 4, name: 'David Lee',    email: 'david@acme.ai',  role: 'Viewer',    status: 'Active',   avatar: 'DL', joined: 'Apr 12, 2025', projects: 1 },
  { id: 5, name: 'Emma Wilson',  email: 'emma@acme.ai',   role: 'Developer', status: 'Active',   avatar: 'EW', joined: 'May 1, 2025',  projects: 3 },
  { id: 6, name: 'Frank Zhang',  email: 'frank@acme.ai',  role: 'Developer', status: 'Inactive', avatar: 'FZ', joined: 'May 20, 2025', projects: 1 },
  { id: 7, name: 'Grace Park',   email: 'grace@acme.ai',  role: 'Viewer',    status: 'Active',   avatar: 'GP', joined: 'Jun 10, 2025', projects: 0 },
  { id: 8, name: 'Henry Brown',  email: 'henry@acme.ai',  role: 'Admin',     status: 'Active',   avatar: 'HB', joined: 'Jan 1, 2025',  projects: 5 },
]

const ROLES = ['Developer', 'Viewer', 'Admin']

export default function Users({ toast }) {
  const [users, setUsers] = useState(INIT_USERS)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ email: '', role: 'Developer' })

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  )

  const handleInvite = () => {
    if (!form.email.trim()) return
    const name = form.email.split('@')[0].replace('.', ' ').replace(/\b\w/g, l => l.toUpperCase())
    const initials = name.split(' ').map(p => p[0]).join('').slice(0, 2)
    const newUser = {
      id: Date.now(), name, email: form.email, role: form.role,
      status: 'Active', avatar: initials, joined: 'Jun 28, 2025', projects: 0,
    }
    setUsers(prev => [...prev, newUser])
    setShowModal(false)
    setForm({ email: '', role: 'Developer' })
    toast({ title: 'Invitation sent', description: `${form.email} has been invited.`, type: 'success' })
  }

  const columns = [
    {
      key: 'name', label: 'User',
      render: (v, row) => (
        <div className="flex items-center gap-3">
          <Avatar initials={row.avatar} size="sm" />
          <div>
            <div className="text-sm font-medium text-white">{v}</div>
            <div className="text-xs text-gray-500">{row.email}</div>
          </div>
        </div>
      )
    },
    { key: 'role',     label: 'Role',     render: v => <Badge label={v} /> },
    { key: 'status',   label: 'Status',   render: v => <Badge label={v} /> },
    { key: 'projects', label: 'Projects', render: v => <span className="text-gray-400">{v} project{v !== 1 ? 's' : ''}</span> },
    { key: 'joined',   label: 'Joined',   render: v => <span className="text-gray-500 text-xs">{v}</span> },
    {
      key: 'id', label: '', className: 'w-10',
      render: (v, row) => (
        <button
          onClick={e => { e.stopPropagation(); toast({ title: row.name, description: 'User options menu', type: 'info' }) }}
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
          <h2 className="text-2xl font-semibold text-white">Users</h2>
          <p className="text-gray-500 text-sm mt-0.5">{users.length} members · {users.filter(u => u.status === 'Active').length} active</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-lg transition-all"
        >
          <UserPlus className="w-4 h-4" /> Invite User
        </button>
      </div>

      <SearchBox value={search} onChange={setSearch} placeholder="Search users..." className="max-w-sm" />

      <DataTable columns={columns} data={filtered} emptyMessage="No users match your search." />

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Invite Team Member" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Email Address</label>
            <input
              autoFocus
              type="email"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="colleague@acme.ai"
              className="w-full px-3 py-2.5 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Role</label>
            <select
              value={form.role}
              onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
              className="w-full px-3 py-2.5 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white focus:outline-none focus:border-violet-500 transition-all"
            >
              {ROLES.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <p className="text-xs text-gray-500">They'll receive an email invitation to join your organization.</p>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors">
              Cancel
            </button>
            <button
              onClick={handleInvite}
              disabled={!form.email.trim()}
              className="px-4 py-2 text-sm bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-all"
            >
              Send Invite
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
