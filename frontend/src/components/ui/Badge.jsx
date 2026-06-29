import { cn } from '../../lib/utils'

const variants = {
  Active:        'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  Deployed:      'bg-blue-500/15 text-blue-400 border-blue-500/20',
  Draft:         'bg-gray-500/15 text-gray-400 border-gray-600/30',
  Inactive:      'bg-gray-700/50 text-gray-500 border-gray-600/30',
  Beta:          'bg-amber-500/15 text-amber-400 border-amber-500/20',
  Processing:    'bg-blue-500/15 text-blue-400 border-blue-500/20',
  Indexed:       'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  'Coming Soon': 'bg-purple-500/15 text-purple-400 border-purple-500/20',
  Admin:         'bg-violet-500/15 text-violet-400 border-violet-500/20',
  Developer:     'bg-blue-500/15 text-blue-400 border-blue-500/20',
  Viewer:        'bg-gray-700/50 text-gray-400 border-gray-600/30',
  // Guardrails verdicts
  Blocked:       'bg-red-500/15 text-red-400 border-red-500/20',
  Flagged:       'bg-amber-500/15 text-amber-400 border-amber-500/20',
  Allowed:       'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  Passed:        'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  Redacted:      'bg-blue-500/15 text-blue-400 border-blue-500/20',
  // Severities
  Critical:      'bg-red-500/15 text-red-400 border-red-500/20',
  High:          'bg-red-500/15 text-red-400 border-red-500/20',
  Medium:        'bg-amber-500/15 text-amber-400 border-amber-500/20',
  Low:           'bg-gray-500/15 text-gray-400 border-gray-600/30',
  // Status variants
  Paused:        'bg-amber-500/15 text-amber-400 border-amber-500/20',
  Connected:     'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  Disconnected:  'bg-red-500/15 text-red-400 border-red-500/20',
  Pending:       'bg-amber-500/15 text-amber-400 border-amber-500/20',
  Approved:      'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  Rejected:      'bg-red-500/15 text-red-400 border-red-500/20',
  Running:       'bg-blue-500/15 text-blue-400 border-blue-500/20',
  Completed:     'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  Failed:        'bg-red-500/15 text-red-400 border-red-500/20',
  Ready:         'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  Staged:        'bg-gray-500/15 text-gray-400 border-gray-600/30',
  Healthy:       'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  // Trigger types
  Webhook:       'bg-violet-500/15 text-violet-400 border-violet-500/20',
  Schedule:      'bg-blue-500/15 text-blue-400 border-blue-500/20',
  Event:         'bg-cyan-500/15 text-cyan-400 border-cyan-500/20',
  // MCP transport
  stdio:         'bg-gray-500/15 text-gray-400 border-gray-600/30',
  sse:           'bg-purple-500/15 text-purple-400 border-purple-500/20',
  default:       'bg-gray-700/50 text-gray-400 border-gray-600/30',
}

export default function Badge({ label, className }) {
  const style = variants[label] || variants.default
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border',
      style, className
    )}>
      {label}
    </span>
  )
}
