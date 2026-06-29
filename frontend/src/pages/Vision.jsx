import { useEffect, useState } from 'react'
import { Loader2, Eye, Image, Tag, Cpu, Package, Zap, LayoutGrid, ArrowRight } from 'lucide-react'
import Badge from '../components/ui/Badge'
import StatsCard from '../components/ui/StatsCard'
import DataTable from '../components/ui/DataTable'
import LineChartWidget from '../components/charts/LineChartWidget'
import { api } from '../lib/api'
import { cn, formatNumber } from '../lib/utils'

const TABS = [
  { id: 'overview',  label: 'Overview',      icon: LayoutGrid },
  { id: 'datasets',  label: 'Datasets',       icon: Image },
  { id: 'labeling',  label: 'Labeling',       icon: Tag },
  { id: 'training',  label: 'Training',       icon: Cpu },
  { id: 'registry',  label: 'Model Registry', icon: Package },
  { id: 'inference', label: 'Inference',      icon: Zap },
]

const PIPELINE_STEPS = ['Dataset', 'Labeling', 'Training', 'Registry', 'Inference']

function Toggle({ checked, onChange }) {
  return (
    <button onClick={onChange} className={cn('relative w-10 h-6 rounded-full transition-all duration-200 flex-shrink-0', checked ? 'bg-violet-600' : 'bg-gray-700')}>
      <span className={cn('absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200', checked ? 'translate-x-4' : 'translate-x-0')} />
    </button>
  )
}

export default function Vision({ toast }) {
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    api.get('/vision/')
      .then(d => setData(d))
      .catch(() => toast?.({ title: 'Error', description: 'Failed to load Vision data.', type: 'error' }))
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
          <Eye className="w-6 h-6 text-violet-400" /> Model Vision
        </h2>
        <p className="text-gray-500 text-sm mt-0.5">End-to-end computer vision pipeline — from datasets to deployed models</p>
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

      {/* ---------- Overview ---------- */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatsCard icon={Image}   label="Datasets"        value={data.summary.datasets}                   color="violet" />
            <StatsCard icon={Eye}     label="Total Images"    value={formatNumber(data.summary.total_images)}  color="blue" />
            <StatsCard icon={Package} label="Models Deployed" value={data.summary.models_deployed}            color="emerald" />
            <StatsCard icon={Zap}     label="Avg mAP"         value={data.summary.avg_map + '%'}              color="amber" />
          </div>

          {/* Pipeline strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mt-6">
            {PIPELINE_STEPS.map((step, i) => (
              <div key={step} className="flex items-center gap-2 flex-shrink-0">
                <div className="bg-gray-800 border border-gray-700/50 rounded-xl px-4 py-3 flex-shrink-0 text-center min-w-[110px]">
                  <p className="text-xs font-medium text-gray-300">{step}</p>
                </div>
                {i < PIPELINE_STEPS.length - 1 && <ArrowRight className="w-4 h-4 text-gray-600 flex-shrink-0" />}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ---------- Datasets ---------- */}
      {tab === 'datasets' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.datasets.map(d => (
            <div key={d.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-sm font-medium text-white">{d.name}</h3>
                <Badge label={d.status} />
              </div>
              <p className="text-3xl font-semibold text-white">{formatNumber(d.images)}</p>
              <p className="text-xs text-gray-500 mt-0.5">{d.classes} classes · {d.size}</p>
            </div>
          ))}
        </div>
      )}

      {/* ---------- Labeling ---------- */}
      {tab === 'labeling' && (
        <DataTable
          columns={[
            { key: 'name',       label: 'Job' },
            { key: 'type',       label: 'Type',       render: v => <Badge label={v} /> },
            { key: 'labeled',    label: 'Progress',   render: (v, row) => (
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 bg-gray-700 rounded-full">
                  <div className="h-1.5 bg-violet-500 rounded-full" style={{ width: Math.round(row.labeled / row.total * 100) + '%' }} />
                </div>
                <span className="text-xs text-gray-400">{row.labeled}/{row.total}</span>
              </div>
            ) },
            { key: 'annotators', label: 'Annotators', className: 'text-gray-400' },
            { key: 'status',     label: 'Status',     render: v => <Badge label={v} /> },
          ]}
          data={data.labeling_jobs}
        />
      )}

      {/* ---------- Training ---------- */}
      {tab === 'training' && (
        <div className="space-y-4">
          {data.training_runs.map(run => {
            const chartData = run.loss_curve.map((loss, i) => ({
              date: `E${i + 1}`,
              Loss: loss,
              Accuracy: run.acc_curve[i],
            }))
            return (
              <div key={run.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="text-sm font-medium text-white">{run.name}</span>
                  <code className="text-xs font-mono text-violet-300/80 bg-gray-800 px-1.5 py-0.5 rounded">{run.architecture}</code>
                  <Badge label={run.status} />
                </div>
                <p className="text-xs text-gray-500 mb-4">{run.epochs} epochs · mAP {run.map}%</p>
                <LineChartWidget
                  data={chartData}
                  lines={[
                    { dataKey: 'Loss',     name: 'Loss',     color: '#f87171' },
                    { dataKey: 'Accuracy', name: 'Accuracy', color: '#34d399' },
                  ]}
                />
              </div>
            )
          })}
        </div>
      )}

      {/* ---------- Model Registry ---------- */}
      {tab === 'registry' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {data.models.map(m => (
            <div key={m.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-white">{m.name}</span>
                  <Badge label={m.task} />
                  <Badge label={m.status} />
                </div>
                <p className="text-xs text-gray-500">v{m.version} · mAP {m.map}% · {m.size}</p>
              </div>
              <button
                onClick={() => toast?.({ title: m.status === 'Staged' ? 'Deploying' : 'Viewing', description: m.name, type: 'success' })}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-700/50 text-gray-400 hover:border-violet-500/50 hover:text-violet-400 transition-all flex-shrink-0"
              >
                {m.status === 'Staged' ? 'Deploy' : 'View'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ---------- Inference ---------- */}
      {tab === 'inference' && (
        <DataTable
          columns={[
            { key: 'image',      label: 'Image',      render: v => <code className="text-xs font-mono text-gray-300">{v}</code> },
            { key: 'model',      label: 'Model',      render: v => <code className="text-xs font-mono text-violet-300/80 bg-gray-800 px-1.5 py-0.5 rounded">{v}</code> },
            { key: 'label',      label: 'Label',      className: 'text-gray-300' },
            { key: 'confidence', label: 'Confidence', render: v => (
              <div className="flex items-center gap-2">
                <div className="w-20 h-1.5 bg-gray-700 rounded-full">
                  <div className="h-1.5 bg-emerald-500 rounded-full" style={{ width: v + '%' }} />
                </div>
                <span className="text-xs text-gray-400">{v}%</span>
              </div>
            ) },
            { key: 'latency_ms', label: 'Latency',    render: v => <span className="text-gray-400 text-xs">{v} ms</span> },
          ]}
          data={data.inference}
        />
      )}
    </div>
  )
}
