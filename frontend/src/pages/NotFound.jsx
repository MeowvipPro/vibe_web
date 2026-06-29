import { Link } from 'react-router-dom'
import { Home, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-fade-in">
      <div className="text-8xl font-bold text-gray-800 mb-4 tracking-tight">404</div>
      <h2 className="text-xl font-semibold text-white mb-2">Page not found</h2>
      <p className="text-gray-500 text-sm max-w-xs mb-8">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <div className="flex gap-3">
        <Link
          to="/"
          className="flex items-center gap-2 px-5 py-2.5 text-sm text-white bg-violet-600 hover:bg-violet-500 rounded-lg font-medium transition-all"
        >
          <Home className="w-4 h-4" /> Go to Dashboard
        </Link>
        <button
          onClick={() => window.history.back()}
          className="flex items-center gap-2 px-5 py-2.5 text-sm text-gray-400 bg-gray-800 border border-gray-700/50 hover:text-white rounded-lg transition-all"
        >
          <ArrowLeft className="w-4 h-4" /> Go back
        </button>
      </div>
    </div>
  )
}
