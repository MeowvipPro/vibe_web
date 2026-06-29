import { useEffect, useState } from 'react'
import { Loader2, Package, Download, Trash2 } from 'lucide-react'
import Badge from '../components/ui/Badge'
import { api } from '../lib/api'
import { cn } from '../lib/utils'

function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={onChange}
      className={cn(
        'relative w-10 h-6 rounded-full transition-all duration-200 flex-shrink-0',
        checked ? 'bg-violet-600' : 'bg-gray-700'
      )}
    >
      <span className={cn(
        'absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200',
        checked ? 'translate-x-4' : 'translate-x-0'
      )} />
    </button>
  )
}

export default function SkillsPlugin({ toast }) {
  const [data, setData] = useState(null)
  const [activeCategory, setActiveCategory] = useState('All')
  const [installed, setInstalled] = useState([])

  useEffect(() => {
    api.get('/skills/')
      .then(d => {
        setData(d)
        setInstalled(d.installed || [])
      })
      .catch(() => {})
  }, [])

  if (!data) {
    return (
      <div className="flex items-center gap-2 text-gray-400 text-sm p-6">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading plugins...
      </div>
    )
  }

  const categories = data.categories || ['All']

  const filtered = (data.available || []).filter(p =>
    activeCategory === 'All' || p.category === activeCategory
  )

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
          <Package className="w-6 h-6 text-violet-400" />
          Skills &amp; Plugins
        </h2>
        <p className="mt-1 text-sm text-gray-400">
          Extend the portal with AI skills, tools, and data connectors
        </p>
      </div>

      <div className="space-y-8">
        {/* Section 1: Installed Plugins */}
        <div>
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            Installed
            <span className="text-xs text-gray-500 font-normal">({installed.length})</span>
          </h3>

          {installed.length === 0 ? (
            <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-8 text-center text-gray-500 text-sm">
              No plugins installed yet. Browse and install from below.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {installed.map(p => (
                <div key={`installed-${p.id}`} className="bg-gray-900 border border-gray-700/50 rounded-xl p-4 flex flex-col">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-violet-500/20 flex items-center justify-center text-violet-300 font-semibold text-sm flex-shrink-0">
                      {p.name[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-white truncate">{p.name}</span>
                        <Badge label={p.category} />
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">v{p.version} · {p.author}</p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed flex-1 mb-3">{p.description}</p>
                  <div className="flex items-center gap-2">
                    <Toggle
                      checked={!!p.enabled}
                      onChange={() => {
                        setInstalled(prev => prev.map(x => x.id === p.id ? { ...x, enabled: !x.enabled } : x))
                        toast({ title: `${p.name} ${p.enabled ? 'disabled' : 'enabled'}`, type: 'info' })
                      }}
                    />
                    <span className="text-xs text-gray-500">{p.enabled ? 'Enabled' : 'Disabled'}</span>
                    <button
                      onClick={() => {
                        setInstalled(prev => prev.filter(x => x.id !== p.id))
                        toast({ title: 'Removed', description: `${p.name} has been removed.`, type: 'info' })
                      }}
                      className="ml-auto p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 2: Browse & Install */}
        <div>
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Download className="w-4 h-4 text-violet-400" />
            Browse &amp; Install
          </h3>

          {/* Category filter */}
          <div className="flex gap-1.5 flex-wrap mb-4">
            {categories.map(c => (
              <button
                key={c}
                onClick={() => setActiveCategory(c)}
                className={cn(
                  'px-3 py-1.5 text-xs font-medium rounded-lg transition-all',
                  activeCategory === c
                    ? 'bg-gray-700 text-white'
                    : 'text-gray-400 hover:text-gray-300 hover:bg-gray-800'
                )}
              >
                {c}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-8 text-center text-gray-500 text-sm">
              No plugins found in this category.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map(p => {
                const isInstalled = installed.some(i => i.id === p.id)
                return (
                  <div key={`available-${p.id}`} className="bg-gray-900 border border-gray-700/50 rounded-xl p-4 flex flex-col">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-10 h-10 rounded-xl bg-gray-800 flex items-center justify-center text-gray-400 font-semibold text-sm flex-shrink-0">
                        {p.name[0]}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-white truncate">{p.name}</span>
                          <Badge label={p.category} />
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                          <Download className="w-3 h-3" />
                          {p.downloads.toLocaleString()} · {p.author}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed flex-1 mb-3">{p.description}</p>
                    <button
                      disabled={isInstalled}
                      onClick={() => {
                        setInstalled(prev => [...prev, { ...p, enabled: true }])
                        toast({ title: 'Installing...', description: p.name, type: 'success' })
                      }}
                      className={cn(
                        'w-full py-2 text-xs font-medium rounded-lg border transition-all',
                        isInstalled
                          ? 'border-emerald-500/30 text-emerald-400 cursor-default'
                          : 'border-gray-700/50 text-gray-400 hover:border-violet-500/50 hover:text-violet-400'
                      )}
                    >
                      {isInstalled ? '✓ Installed' : 'Install'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
