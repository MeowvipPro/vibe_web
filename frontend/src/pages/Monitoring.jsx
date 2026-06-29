import { useState } from 'react'
import { TrendingUp, Clock, Cpu, Users, DollarSign, AlertCircle } from 'lucide-react'
import AreaChartWidget from '../components/charts/AreaChartWidget'
import LineChartWidget from '../components/charts/LineChartWidget'
import BarChartWidget from '../components/charts/BarChartWidget'
import { formatNumber } from '../lib/utils'

const DAYS = ['Jun 21', 'Jun 22', 'Jun 23', 'Jun 24', 'Jun 25', 'Jun 26', 'Jun 27', 'Jun 28']

function rnd(min, max) { return Math.floor(Math.random() * (max - min) + min) }
function seed(base, i, variance) { return Math.floor(base + Math.sin(i * 1.3) * variance + Math.cos(i * 2.1) * variance * 0.5) }

const REQUESTS = DAYS.map((date, i) => ({ date, requests: seed(1600, i, 400), errors: seed(30, i, 20) }))
const LATENCY  = DAYS.map((date, i) => ({ date, p50: seed(180, i, 40),  p99: seed(620, i, 120) }))
const TOKENS   = DAYS.map((date, i) => ({ date, input: seed(120000, i, 40000), output: seed(35000, i, 12000) }))
const USERS_D  = DAYS.map((date, i) => ({ date, users: seed(18, i, 5) }))
const COST_D   = DAYS.map((date, i) => ({ date, cost: parseFloat((seed(22, i, 12) + Math.random() * 2).toFixed(2)) }))

const RANGES = ['7d', '30d', '90d']

const SUMMARY = [
  { icon: TrendingUp, label: 'Total Requests',  value: '12,847', sub: '+8% vs last week',  color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  { icon: Clock,      label: 'Avg Latency',     value: '198ms',  sub: 'p50 median',        color: 'text-blue-400',    bg: 'bg-blue-500/10' },
  { icon: Cpu,        label: 'Token Usage',     value: '8.4M',   sub: 'This week',         color: 'text-violet-400',  bg: 'bg-violet-500/10' },
  { icon: Users,      label: 'Active Users',    value: '24',     sub: '+5 new this week',  color: 'text-amber-400',   bg: 'bg-amber-500/10' },
  { icon: DollarSign, label: 'Total Cost',      value: '$186',   sub: 'This week',         color: 'text-pink-400',    bg: 'bg-pink-500/10' },
  { icon: AlertCircle,label: 'Error Rate',      value: '0.6%',   sub: 'Below threshold',   color: 'text-gray-400',    bg: 'bg-gray-700' },
]

function ChartCard({ title, children }) {
  return (
    <div className="bg-gray-900 border border-gray-700/50 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-700/50">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

export default function Monitoring() {
  const [range, setRange] = useState('7d')

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-white">Monitoring</h2>
          <p className="text-gray-500 text-sm mt-0.5">Platform observability and usage metrics</p>
        </div>
        <div className="flex bg-gray-800 border border-gray-700/50 rounded-lg p-1 gap-1">
          {RANGES.map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                range === r ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {SUMMARY.map(({ icon: Icon, label, value, sub, color, bg }) => (
          <div key={label} className="bg-gray-900 border border-gray-700/50 rounded-xl p-4">
            <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center mb-3`}>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <p className="text-xl font-semibold text-white">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            <p className="text-xs text-gray-600 mt-1">{sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <ChartCard title="API Requests">
          <AreaChartWidget data={REQUESTS} dataKey="requests" label="Requests" color="#8b5cf6" />
        </ChartCard>

        <ChartCard title="Latency (ms)">
          <LineChartWidget
            data={LATENCY}
            lines={[
              { dataKey: 'p50', name: 'p50', color: '#3b82f6' },
              { dataKey: 'p99', name: 'p99', color: '#f59e0b' },
            ]}
          />
        </ChartCard>

        <ChartCard title="Token Usage">
          <BarChartWidget
            data={TOKENS}
            bars={[
              { dataKey: 'input',  name: 'Input',  color: '#6366f1' },
              { dataKey: 'output', name: 'Output', color: '#8b5cf6' },
            ]}
            formatter={formatNumber}
          />
        </ChartCard>

        <ChartCard title="Active Users">
          <AreaChartWidget data={USERS_D} dataKey="users" label="Users" color="#10b981" />
        </ChartCard>
      </div>

      {/* Cost chart — full width */}
      <ChartCard title="Daily Cost ($)">
        <AreaChartWidget
          data={COST_D}
          dataKey="cost"
          label="Cost"
          color="#f43f5e"
          formatter={v => `$${v.toFixed(2)}`}
        />
      </ChartCard>
    </div>
  )
}
