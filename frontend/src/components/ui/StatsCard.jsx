import { cn } from '../../lib/utils'

export default function StatsCard({ icon: Icon, label, value, change, color = 'violet' }) {
  const colors = {
    violet: 'bg-violet-500/10 text-violet-400',
    blue:   'bg-blue-500/10 text-blue-400',
    emerald:'bg-emerald-500/10 text-emerald-400',
    amber:  'bg-amber-500/10 text-amber-400',
  }
  return (
    <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-6 hover:border-gray-600/50 transition-all duration-200">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <p className="text-3xl font-semibold text-white tracking-tight">{value}</p>
          {change && <p className="text-xs text-gray-500 mt-2">{change}</p>}
        </div>
        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', colors[color])}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  )
}
