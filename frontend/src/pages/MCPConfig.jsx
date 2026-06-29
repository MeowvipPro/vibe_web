import { useEffect, useState } from 'react'
import { Loader2, Plus, Trash2, Copy, CheckCircle, Server, Plug, ChevronRight } from 'lucide-react'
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

const inputCls = 'w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all'

export default function MCPConfig({ toast }) {
  const [servers, setServers] = useState([])
  const [loading, setLoading] = useState(true)

  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [transport, setTransport] = useState('stdio')
  const [command, setCommand] = useState('')
  const [args, setArgs] = useState([''])
  const [tools, setTools] = useState([{ name: '', description: '' }])
  const [configResult, setConfigResult] = useState(null)
  const [validating, setValidating] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    api.get('/mcp/')
      .then(d => setServers(d.servers || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  function addArg() {
    setArgs(prev => [...prev, ''])
  }

  function updateArg(i, val) {
    setArgs(prev => prev.map((a, idx) => idx === i ? val : a))
  }

  function removeArg(i) {
    setArgs(prev => prev.filter((_, idx) => idx !== i))
  }

  function addTool() {
    setTools(prev => [...prev, { name: '', description: '' }])
  }

  function updateTool(i, field, val) {
    setTools(prev => prev.map((t, idx) => idx === i ? { ...t, [field]: val } : t))
  }

  function removeTool(i) {
    if (tools.length === 1) return
    setTools(prev => prev.filter((_, idx) => idx !== i))
  }

  async function handleValidate() {
    setValidating(true)
    setConfigResult(null)
    try {
      const res = await api.post('/mcp/validate/', {
        name,
        transport,
        command,
        args: args.filter(a => a.trim()),
        tools: tools.filter(t => t.name.trim()),
      })
      setConfigResult(res)
    } catch {
      setConfigResult({ valid: false, errors: ['Validation request failed.'], config_json: null })
    } finally {
      setValidating(false)
      setStep(3)
    }
  }

  function handleCopy() {
    if (!configResult?.config_json) return
    navigator.clipboard.writeText(configResult.config_json)
    setCopied(true)
    toast({ title: 'Config copied to clipboard!', type: 'success' })
    setTimeout(() => setCopied(false), 2000)
  }

  function resetWizard() {
    setStep(1)
    setName('')
    setDescription('')
    setTransport('stdio')
    setCommand('')
    setArgs([''])
    setTools([{ name: '', description: '' }])
    setConfigResult(null)
    setCopied(false)
    setValidating(false)
  }

  const canGoStep2 = name.trim() && command.trim()

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
          <Plug className="w-6 h-6 text-violet-400" />
          MCP Config
        </h2>
        <p className="mt-1 text-sm text-gray-400">
          Manage Model Context Protocol servers and create custom MCP configurations
        </p>
      </div>

      <div className="space-y-8">
        {/* Section 1: Connected Servers */}
        <div>
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <Server className="w-4 h-4 text-violet-400" />
            Connected Servers
            <span className="text-xs text-gray-600 font-normal ml-1">({servers.length})</span>
          </h3>

          {loading ? (
            <div className="flex items-center gap-2 text-gray-400 text-sm py-8">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading servers...
            </div>
          ) : servers.length === 0 ? (
            <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-8 text-center text-gray-500 text-sm">
              No servers connected yet. Create one below.
            </div>
          ) : (
            <div className="space-y-3">
              {servers.map(s => (
                <div key={s.id} className="bg-gray-900 border border-gray-700/50 rounded-xl p-4 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-gray-800 flex items-center justify-center text-sm font-semibold text-gray-300 flex-shrink-0 uppercase">
                    {s.name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-sm font-medium text-white">{s.name}</span>
                      <Badge label={s.transport} />
                      <Badge label={s.status} />
                    </div>
                    <code className="text-xs font-mono text-gray-400">{s.command} {(s.args || []).join(' ')}</code>
                    <p className="text-xs text-gray-600 mt-0.5">{s.tools} tools available</p>
                  </div>
                  <Toggle
                    checked={!!s.enabled}
                    onChange={() => {
                      setServers(prev => prev.map(x => x.id === s.id ? { ...x, enabled: !x.enabled } : x))
                      toast({ title: `${s.name} ${s.enabled ? 'disabled' : 'enabled'}`, type: 'info' })
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 2: Create MCP Server Wizard */}
        <div className="bg-gray-900 border border-gray-700/50 rounded-xl overflow-hidden">
          {/* Wizard header with step dots */}
          <div className="px-5 py-4 border-b border-gray-700/40 flex items-center gap-3">
            <Plus className="w-4 h-4 text-violet-400" />
            <span className="text-sm font-semibold text-white">Create MCP Server</span>
            <div className="ml-auto flex items-center gap-1.5">
              {[1, 2, 3].map(i => (
                <div
                  key={i}
                  className={cn(
                    'w-2 h-2 rounded-full transition-all',
                    step === i ? 'bg-violet-500' : step > i ? 'bg-violet-800' : 'bg-gray-700'
                  )}
                />
              ))}
              <span className="text-xs text-gray-500 ml-2">Step {step} of 3</span>
            </div>
          </div>

          <div className="p-5">
            {/* Step 1 — Server Info */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Server Name</label>
                  <input
                    className={inputCls}
                    placeholder="my-custom-server"
                    value={name}
                    onChange={e => setName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Description</label>
                  <input
                    className={inputCls}
                    placeholder="What does this server do?"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Transport</label>
                  <div className="flex gap-4">
                    {['stdio', 'sse'].map(t => (
                      <label key={t} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          className="accent-violet-500"
                          checked={transport === t}
                          onChange={() => setTransport(t)}
                        />
                        <span className="text-sm text-gray-300">{t}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Command</label>
                  <input
                    className={inputCls}
                    placeholder="npx"
                    value={command}
                    onChange={e => setCommand(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Arguments</label>
                  <div className="space-y-2">
                    {args.map((a, i) => (
                      <div key={i} className="flex gap-2">
                        <input
                          className={inputCls}
                          placeholder={`arg ${i + 1}`}
                          value={a}
                          onChange={e => updateArg(i, e.target.value)}
                        />
                        <button
                          onClick={() => removeArg(i)}
                          className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={addArg}
                      className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Arg
                    </button>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => setStep(2)}
                    disabled={!canGoStep2}
                    className={cn(
                      'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
                      canGoStep2
                        ? 'bg-violet-600 hover:bg-violet-500 text-white'
                        : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                    )}
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 2 — Define Tools */}
            {step === 2 && (
              <div className="space-y-4">
                <p className="text-xs text-gray-400">Define the tools your MCP server exposes.</p>

                <div className="space-y-2">
                  {tools.map((tool, i) => (
                    <div key={i} className="bg-gray-800/50 border border-gray-700/40 rounded-lg p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-gray-400">Tool {i + 1}</span>
                        {tools.length > 1 && (
                          <button
                            onClick={() => removeTool(i)}
                            className="p-1 rounded text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <input
                        className={inputCls}
                        placeholder="tool_name"
                        value={tool.name}
                        onChange={e => updateTool(i, 'name', e.target.value)}
                      />
                      <input
                        className={inputCls}
                        placeholder="What this tool does"
                        value={tool.description}
                        onChange={e => updateTool(i, 'description', e.target.value)}
                      />
                    </div>
                  ))}
                </div>

                <button
                  onClick={addTool}
                  className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Tool
                </button>

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => setStep(1)}
                    className="px-4 py-2 text-sm font-medium text-gray-400 border border-gray-700/50 rounded-lg hover:text-white hover:border-violet-500/50 transition-all"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={handleValidate}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-all"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 3 — Generated Config */}
            {step === 3 && (
              <div className="space-y-4">
                {validating ? (
                  <div className="flex items-center justify-center gap-2 text-gray-400 text-sm py-8">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Validating configuration...
                  </div>
                ) : configResult ? (
                  configResult.valid ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium">
                        <CheckCircle className="w-4 h-4" />
                        Configuration is valid
                      </div>
                      <div className="relative">
                        <pre className="text-xs font-mono text-gray-300 bg-gray-800 border border-gray-700/50 rounded-lg p-4 overflow-x-auto">
                          {configResult.config_json}
                        </pre>
                        <button
                          onClick={handleCopy}
                          className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white transition-all"
                        >
                          {copied ? (
                            <>
                              <CheckCircle className="w-3 h-3 text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Copy Config
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-red-400">Validation errors:</p>
                      <ul className="space-y-1">
                        {(configResult.errors || []).map((err, i) => (
                          <li key={i} className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                            {err}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                ) : null}

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => setStep(2)}
                    className="px-4 py-2 text-sm font-medium text-gray-400 border border-gray-700/50 rounded-lg hover:text-white hover:border-violet-500/50 transition-all"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={resetWizard}
                    className="px-4 py-2 text-sm font-medium text-violet-400 border border-violet-500/40 rounded-lg hover:text-white hover:bg-violet-500/10 transition-all"
                  >
                    Start Over
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
