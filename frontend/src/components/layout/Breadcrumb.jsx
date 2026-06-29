import { Link, useLocation } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'

const LABELS = {
  playground: 'AI Playground',
  projects: 'Projects',
  knowledge: 'Knowledge',
  models: 'Models',
  services: 'AI Services',
  users: 'Users',
  monitoring: 'Monitoring',
  settings: 'Settings',
}

export default function Breadcrumb({ extra }) {
  const location = useLocation()
  const parts = location.pathname.split('/').filter(Boolean)

  return (
    <nav className="flex items-center gap-1.5 text-sm mb-6">
      <Link to="/" className="text-gray-500 hover:text-gray-300 transition-colors">
        <Home className="w-3.5 h-3.5" />
      </Link>
      {parts.map((part, i) => {
        const path = '/' + parts.slice(0, i + 1).join('/')
        const isLast = i === parts.length - 1 && !extra
        const label = LABELS[part] || extra?.label || part
        return (
          <span key={path} className="flex items-center gap-1.5">
            <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
            {isLast
              ? <span className="text-gray-300 font-medium">{label}</span>
              : <Link to={path} className="text-gray-500 hover:text-gray-300 transition-colors">{LABELS[part] || part}</Link>
            }
          </span>
        )
      })}
      {extra && (
        <span className="flex items-center gap-1.5">
          <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
          <span className="text-gray-300 font-medium">{extra.label}</span>
        </span>
      )}
    </nav>
  )
}
