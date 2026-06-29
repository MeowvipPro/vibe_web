import { useEffect, useState } from 'react'
import {
  Workflow, Zap, FileText, CheckSquare, Settings,
  LayoutGrid, Mail, Loader2,
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import StatsCard from '../components/ui/StatsCard'
import DataTable from '../components/ui/DataTable'
import AreaChartWidget from '../components/charts/AreaChartWidget'
import { api } from '../lib/api'
import { cn, formatNumber } from '../lib/utils'

const TABS = [
  { id: 'overview',      label: 'Overview',            icon: LayoutGrid },
  { id: 'workflows',     label: 'Workflows',           icon: Workflow },
  { id: 'docs',          label: 'Email & Documents',   icon: Mail },
  { id: 'approvals',     label: 'Approvals',           icon: CheckSquare },
  { id: 'integrations',  label: 'Integrations',        icon: Settings },
]

function Toggle({ checked, onChange }) {
  return (
    <button onClick={onChange} className={cn('relative w-10 h-6 rounded-full transition-all duration-200 flex-shrink-0', checked ? 'bg-violet-600' : 'bg-gray-700')}>
      <span className={cn('absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200', checked ? 'translate-x-4' : 'translate-x-0')} />
    </button>
  )
}

export default function Automation({ toast }) {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState(null)
  const [workflows, setWorkflows] = useState([])
  const [approvals, setApprovals] = useState([])

  useEffect(() => {
    api.get('/automation/')
      .catch(() => toast?.({ title: 'Error', description: 'Failed to load automation data.', type: 'error' }))
      .then(d => {
        if (!d) return
        setData(d)
        setWorkflows(d.workflows)
        setApprovals(d.approvals)
      })
  }, [])

  if (!data) return (
    <div className="flex items-center justify-center h-64 text-gray-500 gap-2">
      <Loader2 className="w-5 h-5 animate-spin" /> Loading…
    </div>
  )

  const toggleWorkflow = (id) => {
    const w = workflows.find(x => x.id === id)
    const wasActive = w.status === 'Active'
    setWorkflows(prev => prev.map(x => x.id === id ? { ...x, status: wasActive ? 'Paused' : 'Active' } : x))
    toast?.({ title: `${w.name} ${wasActive ? 'paused' : 'activated'}`, type: 'info' })
  }

  const approveRow = (id) => {
    const a = approvals.find(x => x.id === id)
    setApprovals(prev => prev.map(x => x.id === id ? { ...x, status: 'Approved' } : x))
    toast?.({ title: `Approved: ${a.title}`, type: 'success' })
  }

  const chartData = (data.runs_chart ?? []).map((item, i) => ({
    date: item.day ?? `D${i + 1}`,
    runs: item.runs ?? 0,
  }))

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
          <Workflow className="w-6 h-6 text-violet-400" /> Automation
        </h2>
        <p className="text-gray-500 text-sm mt-0.5">Workflows, document automation, approvals, and integrations</p>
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
            <StatsCard icon={Workflow}    label="Active Workflows" value={data.summary.active_workflows}                color="violet" />
            <StatsCard icon={Zap}         label="Runs Today"       value={data.summary.runs_today}                     color="blue" />
            <StatsCard icon={CheckSquare} label="Success Rate"     value={`${data.summary.success_rate}%`}             color="emerald" />
            <StatsCard icon={FileText}    label="Docs Processed"   value={formatNumber(data.summary.docs_processed)}   color="amber" />
          </div>

          <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-4">Automation Runs</h3>
            <AreaChartWidget data={chartData} dataKey="runs" label="Runs" />
          </div>
        </div>
      )}

      {/* Workflows */}
      {tab === 'workflows' && (
        <DataTable
          columns={[
            { key: 'name',    label: 'Name',         render: (val) => <span className="text-white font-medium">{val}</span> },
            { key: 'trigger', label: 'Trigger',      render: (val) => <Badge label={val} /> },
            { key: 'status',  label: 'Status',       render: (val, row) => (
              <div className="flex items-center gap-2">
                <Badge label={val} />
                <Toggle checked={val === 'Active'} onChange={() => toggleWorkflow(row.id)} />
              </div>
            )},
            { key: 'last_run',     label: 'Last Run',      className: 'text-gray-400 whitespace-nowrap' },
            { key: 'success_rate', label: 'Success Rate',  render: (val) => <span className="text-gray-300">{val}%</span> },
            { key: 'runs',         label: 'Runs',          className: 'text-gray-400' },
          ]}
          data={workflows}
          emptyMessage="No workflows found."
        />
      )}

      {/* Email & Documents */}
      {tab === 'docs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(data.doc_automations ?? []).map(d => (
            <div key={d.id} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-white">{d.name}</span>
                <Badge label={d.type} />
                <Badge label={d.status} />
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-0.5">Processed</p>
                <p className="text-3xl font-semibold text-white">{formatNumber(d.processed_count ?? 0)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Approvals */}
      {tab === 'approvals' && (
        <DataTable
          columns={[
            { key: 'title',     label: 'Title',     render: (val) => <span className="text-white">{val}</span> },
            { key: 'requester', label: 'Requester', className: 'text-gray-400' },
            { key: 'stage',     label: 'Stage',     className: 'text-gray-400' },
            { key: 'status',    label: 'Status',    render: (val) => <Badge label={val} /> },
            { key: 'submitted', label: 'Submitted', className: 'text-gray-400 whitespace-nowrap' },
            { key: 'id',        label: '',          render: (val, row) => row.status === 'Pending' ? (
              <button
                onClick={() => approveRow(val)}
                className="px-3 py-1 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-all"
              >
                Approve
              </button>
            ) : null },
          ]}
          data={approvals}
          emptyMessage="No approvals found."
        />
      )}

      {/* Integrations */}
      {tab === 'integrations' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(data.integrations ?? []).map(intg => (
            <div key={intg.id} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-sm font-semibold text-white">{intg.name}</span>
                <div className="flex items-center gap-2">
                  <Badge label={intg.status} />
                  <code className="text-xs font-mono text-violet-300/80 bg-gray-800 px-1.5 py-0.5 rounded">{intg.version}</code>
                </div>
              </div>
              <div className="flex items-center gap-6 text-sm flex-wrap">
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">{intg.workflow_count !== undefined ? 'Workflows' : 'DAGs'}</p>
                  <p className="text-white font-medium">{intg.workflow_count ?? intg.dag_count ?? 0}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Last sync</p>
                  <p className="text-gray-300">{intg.last_sync}</p>
                </div>
              </div>
              <button
                onClick={() => toast?.({ title: `Syncing ${intg.name}...`, type: 'info' })}
                className="w-full py-2 text-sm font-medium bg-gray-800 hover:bg-gray-700 text-white rounded-lg border border-gray-700/50 transition-all"
              >
                Sync
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
