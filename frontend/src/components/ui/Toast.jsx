import { CheckCircle, XCircle, Info, X } from 'lucide-react'
import { cn } from '../../lib/utils'

const icons = {
  success: { icon: CheckCircle, cls: 'text-emerald-400' },
  error:   { icon: XCircle,     cls: 'text-red-400' },
  info:    { icon: Info,        cls: 'text-blue-400' },
  default: { icon: Info,        cls: 'text-gray-400' },
}

function ToastItem({ toast, onDismiss }) {
  const { icon: Icon, cls } = icons[toast.type] || icons.default
  return (
    <div className="flex items-start gap-3 w-80 bg-gray-900 border border-gray-700/50 rounded-xl px-4 py-3 shadow-xl shadow-black/40 animate-slide-in">
      <Icon className={cn('w-4 h-4 mt-0.5 flex-shrink-0', cls)} />
      <div className="flex-1 min-w-0">
        {toast.title && <p className="text-sm font-medium text-white">{toast.title}</p>}
        {toast.description && <p className="text-xs text-gray-400 mt-0.5">{toast.description}</p>}
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      {toasts.map(t => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  )
}
