import { cn } from '../../lib/utils'

export default function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn(
      'flex flex-col items-center justify-center py-16 text-center',
      className
    )}>
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-gray-800 flex items-center justify-center mb-4">
          <Icon className="w-7 h-7 text-gray-600" />
        </div>
      )}
      <h3 className="text-sm font-medium text-gray-300 mb-1">{title}</h3>
      {description && <p className="text-sm text-gray-500 max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
