import { cn } from '../../lib/utils'

const COLORS = [
  'from-violet-500 to-indigo-600',
  'from-blue-500 to-cyan-600',
  'from-emerald-500 to-teal-600',
  'from-rose-500 to-pink-600',
  'from-amber-500 to-orange-600',
  'from-fuchsia-500 to-purple-600',
]

function getColor(initials) {
  const code = (initials || 'AA').charCodeAt(0) + (initials || 'AA').charCodeAt(1)
  return COLORS[code % COLORS.length]
}

export default function Avatar({ initials, size = 'md', className }) {
  const sizes = { sm: 'w-7 h-7 text-xs', md: 'w-9 h-9 text-sm', lg: 'w-11 h-11 text-base' }
  return (
    <div className={cn(
      'rounded-full bg-gradient-to-br flex items-center justify-center font-semibold text-white flex-shrink-0',
      getColor(initials), sizes[size], className
    )}>
      {initials}
    </div>
  )
}
