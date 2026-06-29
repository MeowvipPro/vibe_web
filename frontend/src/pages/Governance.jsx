import { useEffect, useState } from 'react'
import { Loader2, Lock, Users, ClipboardList, DollarSign, Shield, LayoutGrid, Download } from 'lucide-react'
import Badge from '../components/ui/Badge'
import StatsCard from '../components/ui/StatsCard'
import DataTable from '../components/ui/DataTable'
import { api } from '../lib/api'
import { cn, formatNumber } from '../lib/utils'

const TABS = [
  { id: 'users',    label: 'Users & Roles',    icon: Users },
  { id: 'audit',    label: 'Audit Log',         icon: ClipboardList },
  { id: 'cost',     label: 'Cost Control',      icon: DollarSign },
  { id: 'policies', label: 'Security Policies', icon: Shield },
]

function Toggle({ checked, onChange }) {
  return (
    <button onClick={onChange} className={cn('relative w-10 h-6 rounded-full transition-all duration-200 flex-shrink-0', checked ? 'bg-violet-600' : 'bg-gray-700')}>
      <span className={cn('absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200', checked ? 'translate-x-4' : 'translate-x-0')} />
    </button>
  )
}

export default function Governance({ toast }) {
  const [data, setData] = useState(null)
  const [userList, setUserList] = useState([])
  const [policies, setPolicies] = useState([])
  const [tab, setTab] = useState('users')

  useEffect(() => {
    Promise.all([api.get('/governance/'), api.get('/users/')])
      .then(([gov, usr]) => {
        setData(gov)
        setPolicies(gov.policies)
        setUserList(usr.users || [])
      })
      .catch(() => toast?.({ title: 'Error', description: 'Failed to load.', type: 'error' }))
  }, [])

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading…
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
          <Lock className="w-6 h-6 text-violet-400" /> Governance
        </h2>
        <p className="text-gray-500 text-sm mt-0.5">Access control, audit logging, cost management, and security policy enforcement</p>
      </div>

      {/* Summary stats — always visible above tab bar */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard icon={Users}         label="Total Users"        value={data.summary.total_users}                       color="violet" />
        <StatsCard icon={Shield}        label="Roles"              value={data.summary.roles}                             color="blue" />
        <StatsCard icon={ClipboardList} label="Audit Events Today" value={formatNumber(data.summary.audit_events_today)}  color="amber" />
        <StatsCard icon={Lock}          label="Policy Violations"  value={data.summary.policy_violations}                 color="amber" />
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-gray-900 border border-gray-700/50 rounded-xl p-1 w-fit flex-wrap">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={cn('flex items-center gap-2 px-3.5 py-2 text-sm rounded-lg transition-all',
              tab === id ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-gray-300')}>
            <Icon className="w-3.5 h-3.5" />{label}
          </button>
        ))}
      </div>

      {/* ---------- Users & Roles ---------- */}
      {tab === 'users' && (
        <div className="space-y-6">
          {/* Role cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {data.roles.map(r => (
              <div key={r.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-white">{r.name}</span>
                  <span className="text-2xl font-bold text-white">{r.users}</span>
                </div>
                <p className="text-xs text-gray-500 mb-2">users</p>
                <div className="flex flex-wrap gap-1.5">
                  {r.permissions.map(p => (
                    <span key={p} className="text-xs px-2 py-0.5 rounded bg-gray-800 text-gray-400">{p}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Users table */}
          <DataTable
            columns={[
              { key: 'name', label: 'User', render: (v, row) => (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-violet-600/30 border border-violet-500/30 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-semibold text-violet-300">
                      {v ? v.charAt(0).toUpperCase() : '?'}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{v}</p>
                    <p className="text-xs text-gray-500">{row.email}</p>
                  </div>
                </div>
              ) },
              { key: 'role',   label: 'Role',   render: v => <Badge label={v} /> },
              { key: 'status', label: 'Status', render: v => <Badge label={v} /> },
            ]}
            data={userList}
          />
        </div>
      )}

      {/* ---------- Audit Log ---------- */}
      {tab === 'audit' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-500">{data.audit_log.length} recent events</p>
            <button
              onClick={() => toast?.({ title: 'Exporting', description: 'Audit log CSV download started.', type: 'success' })}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-400 border border-gray-700/50 rounded-lg hover:text-white hover:border-violet-500/50 transition-all"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          <DataTable
            columns={[
              { key: 'time',     label: 'Time',     className: 'text-gray-400 whitespace-nowrap text-xs' },
              { key: 'user',     label: 'User',     render: v => <span className="text-gray-300">{v}</span> },
              { key: 'action',   label: 'Action',   render: v => <span className="text-white font-medium">{v}</span> },
              { key: 'resource', label: 'Resource', className: 'text-gray-400' },
              { key: 'ip',       label: 'IP',       render: v => <code className="text-xs font-mono text-gray-500">{v}</code> },
              { key: 'status',   label: 'Status',   render: v => <Badge label={v} /> },
            ]}
            data={data.audit_log}
          />
        </div>
      )}

      {/* ---------- Cost Control ---------- */}
      {tab === 'cost' && (
        <div>
          {data.cost_usage.map(c => {
            const pct = Math.round(c.cost / c.budget * 100)
            const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
            return (
              <div key={c.service} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 mb-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-white">{c.service}</span>
                  <span className="text-xs text-gray-500">{c.period}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                  <span>${c.cost.toFixed(2)} / ${c.budget.toFixed(2)}</span>
                  <span>{pct}%</span>
                </div>
                <div className="w-full h-2 bg-gray-700 rounded-full">
                  <div className={`h-2 rounded-full ${barColor}`} style={{ width: Math.min(pct, 100) + '%' }} />
                </div>
                {c.tokens_used && <p className="text-xs text-gray-600 mt-1.5">{formatNumber(c.tokens_used)} tokens</p>}
              </div>
            )
          })}
        </div>
      )}

      {/* ---------- Security Policies ---------- */}
      {tab === 'policies' && (
        <div className="space-y-3">
          {policies.map(p => (
            <div key={p.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 flex items-start gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-white">{p.name}</span>
                  <Badge label={p.type} />
                </div>
                <p className="text-xs text-gray-500">
                  {p.violations_30d > 0
                    ? <span className="text-amber-400">{p.violations_30d} violations in last 30 days</span>
                    : <span>No violations in last 30 days</span>}
                </p>
              </div>
              <Toggle
                checked={p.enabled}
                onChange={() => {
                  setPolicies(prev => prev.map(x => x.name === p.name ? { ...x, enabled: !x.enabled } : x))
                  toast?.({ title: `${p.name} ${p.enabled ? 'disabled' : 'enabled'}`, type: 'info' })
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
