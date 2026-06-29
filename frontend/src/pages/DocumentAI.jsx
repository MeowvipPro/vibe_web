import { useEffect, useState } from 'react'
import {
  FileText, CheckCircle, Clock, AlertTriangle,
  LayoutGrid, FileCheck, FileSignature,
  Loader2,
} from 'lucide-react'
import Badge from '../components/ui/Badge'
import StatsCard from '../components/ui/StatsCard'
import DataTable from '../components/ui/DataTable'
import { api } from '../lib/api'
import { cn, formatNumber } from '../lib/utils'

const TABS = [
  { id: 'overview',   label: 'Overview',            icon: LayoutGrid },
  { id: 'invoice',    label: 'Invoice Extraction',  icon: FileText },
  { id: 'contract',   label: 'Contract Extraction', icon: FileSignature },
  { id: 'forms',      label: 'Form Processing',     icon: FileCheck },
  { id: 'validation', label: 'Validation Queue',    icon: AlertTriangle },
]

const RISK_BADGE = {
  Low:    'Low',
  Medium: 'Medium',
  High:   'High',
}

function ConfidenceBar({ val }) {
  if (val === null || val === undefined) return <span className="text-gray-500">—</span>
  return (
    <div className="flex items-center gap-2">
      <div className="w-24 h-1.5 bg-gray-700 rounded-full">
        <div className="h-1.5 bg-violet-500 rounded-full" style={{ width: `${val}%` }} />
      </div>
      <span className="text-xs text-gray-400">{val}%</span>
    </div>
  )
}

export default function DocumentAI({ toast }) {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState(null)
  const [validationQueue, setValidationQueue] = useState([])

  useEffect(() => {
    api.get('/document-ai/')
      .catch(() => toast?.({ title: 'Error', description: 'Failed to load Document AI data.', type: 'error' }))
      .then(d => {
        if (!d) return
        setData(d)
        setValidationQueue(d.validation_queue)
      })
  }, [])

  if (!data) return (
    <div className="flex items-center justify-center h-64 text-gray-500 gap-2">
      <Loader2 className="w-5 h-5 animate-spin" /> Loading…
    </div>
  )

  const resolveRow = (id) => {
    const doc = validationQueue.find(x => x.id === id)
    setValidationQueue(prev => prev.filter(x => x.id !== id))
    toast?.({ title: `Resolved: ${doc.document}`, type: 'success' })
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
          <FileText className="w-6 h-6 text-violet-400" /> Document AI
        </h2>
        <p className="text-gray-500 text-sm mt-0.5">Invoice extraction, contract parsing, form processing, and validation workflows</p>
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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatsCard icon={FileText}    label="Docs Processed" value={formatNumber(data.summary.docs_processed)} color="violet" />
          <StatsCard icon={CheckCircle} label="Accuracy"       value={`${data.summary.accuracy}%`}              color="emerald" />
          <StatsCard icon={Clock}       label="Queue"          value={data.summary.queue}                        color="amber" />
          <StatsCard icon={AlertTriangle} label="Avg Time"    value={`${data.summary.avg_time_ms}ms`}           color="blue" />
        </div>
      )}

      {/* Invoice Extraction */}
      {tab === 'invoice' && (
        <DataTable
          columns={[
            { key: 'filename',   label: 'Filename',   render: (val) => <span className="font-mono text-xs text-gray-300">{val}</span> },
            { key: 'vendor',     label: 'Vendor',     className: 'text-gray-400' },
            { key: 'amount',     label: 'Amount',     className: 'text-gray-300' },
            { key: 'date',       label: 'Date',       className: 'text-gray-400 whitespace-nowrap' },
            { key: 'confidence', label: 'Confidence', render: (val) => val !== null && val !== undefined
              ? <ConfidenceBar val={val} />
              : <span className="text-xs text-gray-500">Processing</span>
            },
            { key: 'status',     label: 'Status',     render: (val) => <Badge label={val} /> },
          ]}
          data={data.invoice_extractions}
          emptyMessage="No invoice extractions found."
        />
      )}

      {/* Contract Extraction */}
      {tab === 'contract' && (
        <DataTable
          columns={[
            { key: 'filename',     label: 'Filename',     render: (val) => <span className="font-mono text-xs text-gray-300">{val}</span> },
            { key: 'type',         label: 'Type',         render: (val) => <Badge label={val} /> },
            { key: 'parties',      label: 'Parties',      className: 'text-gray-400' },
            { key: 'clauses_found',label: 'Clauses Found',className: 'text-gray-300' },
            { key: 'risk_score',   label: 'Risk Score',   render: (val) => <Badge label={RISK_BADGE[val] ?? val} /> },
            { key: 'status',       label: 'Status',       render: (val) => <Badge label={val} /> },
          ]}
          data={data.contract_extractions}
          emptyMessage="No contract extractions found."
        />
      )}

      {/* Form Processing */}
      {tab === 'forms' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(data.forms ?? []).map(form => (
            <div key={form.id} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-white">{form.name}</span>
                <Badge label={form.status} />
              </div>
              <div className="flex items-center gap-6 flex-wrap text-sm">
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Fields</p>
                  <p className="text-white font-medium">{form.fields ?? 0}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Submissions</p>
                  <p className="text-white font-medium">{formatNumber(form.submissions ?? 0)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Completion Rate</p>
                  <p className="text-white font-medium">{form.completion_rate ?? 0}%</p>
                </div>
              </div>
              <div>
                <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-1.5 bg-emerald-500 rounded-full"
                    style={{ width: `${form.completion_rate ?? 0}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Validation Queue */}
      {tab === 'validation' && (
        <DataTable
          columns={[
            { key: 'document',    label: 'Document',    render: (val) => <span className="font-mono text-xs text-gray-300">{val}</span> },
            { key: 'type',        label: 'Type',        className: 'text-gray-400' },
            { key: 'issue',       label: 'Issue',       className: 'text-gray-300' },
            { key: 'severity',    label: 'Severity',    render: (val) => <Badge label={val} /> },
            { key: 'assigned_to', label: 'Assigned To', className: 'text-gray-400' },
            { key: 'id',          label: '',            render: (val) => (
              <button
                onClick={() => resolveRow(val)}
                className="px-3 py-1 text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-all"
              >
                Resolve
              </button>
            )},
          ]}
          data={validationQueue}
          emptyMessage="No items in the validation queue."
        />
      )}
    </div>
  )
}
