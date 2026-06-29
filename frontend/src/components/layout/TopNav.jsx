import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Bell, Search, ChevronDown, LogOut, User, HelpCircle, Sun, Moon } from 'lucide-react'

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/playground': 'AI Playground',
  '/projects': 'Projects',
  '/knowledge': 'Knowledge',
  '/models': 'Models',
  '/services': 'AI Services',
  '/users': 'Users',
  '/monitoring': 'Monitoring',
  '/settings': 'Settings',
}

export default function TopNav() {
  const location = useLocation()
  const [showUser, setShowUser] = useState(false)
  const [showNotif, setShowNotif] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark')

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('light', theme === 'light')
    root.classList.toggle('dark', theme !== 'light')
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme(t => (t === 'light' ? 'dark' : 'light'))

  const basePath = '/' + location.pathname.split('/')[1]
  const title = PAGE_TITLES[basePath] || 'AI Portal'

  return (
    <header className="h-16 bg-gray-900/80 backdrop-blur border-b border-gray-700/50 flex items-center px-6 gap-4 flex-shrink-0 sticky top-0 z-10">
      {/* Title */}
      <div className="flex-1">
        <h1 className="text-base font-semibold text-white">{title}</h1>
      </div>

      {/* Search */}
      <div className="relative hidden md:flex items-center">
        <Search className="absolute left-3 w-4 h-4 text-gray-500" />
        <input
          type="text"
          placeholder="Search..."
          className="w-56 pl-9 pr-4 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-gray-300 placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
        />
        <kbd className="absolute right-3 text-xs text-gray-600 font-mono">⌘K</kbd>
      </div>

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        title={theme === 'light' ? 'Switch to dark' : 'Switch to light'}
        className="w-9 h-9 rounded-lg bg-gray-800 border border-gray-700/50 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-700 transition-all"
      >
        {theme === 'light'
          ? <Moon className="w-4 h-4" />
          : <Sun className="w-4 h-4" />}
      </button>

      {/* Notifications */}
      <div className="relative">
        <button
          onClick={() => { setShowNotif(!showNotif); setShowUser(false) }}
          className="relative w-9 h-9 rounded-lg bg-gray-800 border border-gray-700/50 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-700 transition-all"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-violet-500" />
        </button>
        {showNotif && (
          <div className="absolute right-0 top-11 w-80 bg-gray-900 border border-gray-700/50 rounded-xl shadow-2xl shadow-black/40 overflow-hidden animate-slide-in">
            <div className="px-4 py-3 border-b border-gray-700/50 flex items-center justify-between">
              <span className="text-sm font-medium text-white">Notifications</span>
              <span className="text-xs text-violet-400 cursor-pointer hover:text-violet-300">Mark all read</span>
            </div>
            {[
              { text: 'Invoice AI deployed successfully', time: '2h ago', dot: 'bg-green-500' },
              { text: 'New user Emma Wilson joined', time: '4h ago', dot: 'bg-blue-500' },
              { text: 'Cost alert: $180 threshold reached', time: '1d ago', dot: 'bg-yellow-500' },
            ].map((n, i) => (
              <div key={i} className="px-4 py-3 hover:bg-gray-800 cursor-pointer flex gap-3 items-start">
                <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${n.dot}`} />
                <div>
                  <p className="text-sm text-gray-300">{n.text}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{n.time}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* User menu */}
      <div className="relative">
        <button
          onClick={() => { setShowUser(!showUser); setShowNotif(false) }}
          className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-lg hover:bg-gray-800 transition-all"
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-xs font-semibold text-white">
            AJ
          </div>
          <div className="hidden md:block text-left">
            <div className="text-sm font-medium text-white leading-tight">Alex Johnson</div>
            <div className="text-xs text-gray-500 leading-tight">Admin</div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
        </button>
        {showUser && (
          <div className="absolute right-0 top-11 w-52 bg-gray-900 border border-gray-700/50 rounded-xl shadow-2xl shadow-black/40 overflow-hidden animate-slide-in">
            <div className="px-4 py-3 border-b border-gray-700/50">
              <div className="text-sm font-medium text-white">Alex Johnson</div>
              <div className="text-xs text-gray-500">alex@acme.ai</div>
            </div>
            {[
              { icon: User, label: 'Profile' },
              { icon: HelpCircle, label: 'Help & Docs' },
            ].map(({ icon: Icon, label }) => (
              <button key={label} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-300 hover:bg-gray-800 hover:text-white transition-all">
                <Icon className="w-4 h-4 text-gray-500" />
                {label}
              </button>
            ))}
            <div className="border-t border-gray-700/50">
              <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-gray-800 transition-all">
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
