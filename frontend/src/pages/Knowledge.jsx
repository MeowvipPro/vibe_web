import { useEffect, useRef, useState } from 'react'
import { Upload, FileText, FileSpreadsheet, File, Download, Trash2, Database, Zap, HardDrive, LayoutGrid, Scissors, Layers, Server, GitBranch, History, Search, Loader2 } from 'lucide-react'
import Badge from '../components/ui/Badge'
import SearchBox from '../components/ui/SearchBox'
import EmptyState from '../components/ui/EmptyState'
import StatsCard from '../components/ui/StatsCard'
import Modal from '../components/ui/Modal'
import { api } from '../lib/api'
import { cn, formatNumber } from '../lib/utils'

const FILE_ICONS = {
  pdf:  { icon: FileText,        color: 'text-red-400',     bg: 'bg-red-500/10' },
  docx: { icon: File,            color: 'text-blue-400',    bg: 'bg-blue-500/10' },
  xlsx: { icon: FileSpreadsheet, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  txt:  { icon: FileText,        color: 'text-gray-400',    bg: 'bg-gray-500/10' },
}

const TABS = [
  { id: 'overview',   label: 'Overview',     icon: LayoutGrid },
  { id: 'retrieval',  label: 'Retrieval',    icon: Search },
  { id: 'sources',    label: 'Data Sources', icon: Database },
  { id: 'chunking',   label: 'Chunking',     icon: Scissors },
  { id: 'embeddings', label: 'Embeddings',   icon: Layers },
  { id: 'vectordb',   label: 'Vector DB',    icon: Server },
  { id: 'versioning', label: 'Versioning',   icon: GitBranch },
]

const DATA_SOURCES = [
  { name: 'SharePoint',  type: 'Cloud Storage',  docs: 1240, status: 'Active', last_sync: '2m ago' },
  { name: 'MinIO / S3',  type: 'Object Storage', docs: 4820, status: 'Active', last_sync: '1h ago' },
  { name: 'Confluence',  type: 'Wiki',           docs: 820,  status: 'Active', last_sync: '30m ago' },
  { name: 'Web Scraper', type: 'Web',            docs: 240,  status: 'Active', last_sync: '6h ago' },
]

const EMBEDDING_MODELS = [
  { name: 'text-embedding-3-small',           provider: 'OpenAI',      dims: 1536, docs_embedded: 8240, status: 'Active' },
  { name: 'text-embedding-3-large',           provider: 'OpenAI',      dims: 3072, docs_embedded: 0,    status: 'Staged' },
  { name: 'sentence-transformers/all-MiniLM', provider: 'Self-hosted', dims: 384,  docs_embedded: 1420, status: 'Active' },
]

const VECTOR_COLLECTIONS = [
  { name: 'main_index',   vectors: 6242, dimensions: 1536, metric: 'cosine',    status: 'Active' },
  { name: 'draft_index',  vectors: 1420, dimensions: 384,  metric: 'dot',       status: 'Active' },
  { name: 'archive_2023', vectors: 1840, dimensions: 1536, metric: 'cosine',    status: 'Inactive' },
  { name: 'staging',      vectors: 158,  dimensions: 3072, metric: 'euclidean', status: 'Active' },
]

export default function Knowledge({ toast }) {
  const [docs, setDocs] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('overview')
  const [uploading, setUploading] = useState(false)

  // Chunking config (passed along on upload)
  const [chunkStrategy, setChunkStrategy] = useState('Fixed')
  const [chunkSize, setChunkSize] = useState(512)
  const [chunkOverlap, setChunkOverlap] = useState(64)

  // Versions modal
  const [versionDoc, setVersionDoc] = useState(null)
  const [versions, setVersions] = useState([])
  const [versionsLoading, setVersionsLoading] = useState(false)

  // Retrieval
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [retrieving, setRetrieving] = useState(false)

  const fileInputRef = useRef(null)
  const versionInputRef = useRef(null)
  const uploadTargetName = useRef(null) // when set, upload becomes a "new version" for that doc name

  const loadDocs = () => {
    setLoading(true)
    api.get('/knowledge/')
      .then(d => { setDocs(d.documents || []); setStats(d.stats || null) })
      .catch(() => toast?.({ title: 'Error', description: 'Failed to load documents.', type: 'error' }))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadDocs() }, [])

  const filtered = docs.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    (d.uploader || '').toLowerCase().includes(search.toLowerCase())
  )

  const doUpload = async (file) => {
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('strategy', chunkStrategy)
    fd.append('chunk_size', String(chunkSize))
    fd.append('chunk_overlap', String(chunkOverlap))
    try {
      const doc = await api.upload('/knowledge/documents/', fd)
      toast?.({ title: 'Upload complete', description: `${doc.name} · v${doc.current_version} · ${doc.chunks} chunks`, type: 'success' })
      loadDocs()
      if (versionDoc && versionDoc.name === doc.name) openVersions(doc)
    } catch {
      toast?.({ title: 'Upload failed', description: file.name, type: 'error' })
    } finally {
      setUploading(false)
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-selecting same file
    doUpload(file)
  }

  const handleDelete = async (id, name) => {
    try {
      await api.del(`/knowledge/documents/${id}/`)
      toast?.({ title: 'Document deleted', description: `"${name}" removed.`, type: 'success' })
      loadDocs()
    } catch {
      toast?.({ title: 'Delete failed', description: name, type: 'error' })
    }
  }

  const handleDownload = async (id, version) => {
    try {
      const { url } = await api.get(`/knowledge/documents/${id}/download/${version ? `?version=${version}` : ''}`)
      window.open(url, '_blank')
    } catch {
      toast?.({ title: 'Download failed', type: 'error' })
    }
  }

  const openVersions = (doc) => {
    setVersionDoc(doc)
    setVersionsLoading(true)
    api.get(`/knowledge/documents/${doc.id}/versions/`)
      .then(d => setVersions(d.versions || []))
      .catch(() => setVersions([]))
      .finally(() => setVersionsLoading(false))
  }

  const runRetrieve = async (e) => {
    e?.preventDefault()
    if (!query.trim()) return
    setRetrieving(true)
    try {
      const d = await api.post('/knowledge/retrieve/', { query, top_k: 8 })
      setResults(d.results || [])
    } catch {
      toast?.({ title: 'Retrieval failed', type: 'error' })
    } finally {
      setRetrieving(false)
    }
  }

  const totalChunks = stats?.total_chunks ?? docs.reduce((a, d) => a + (d.chunks || 0), 0)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* hidden file inputs (native OS dialog) */}
      <input ref={fileInputRef} type="file" accept=".pdf,.docx,.xlsx,.txt,.md,.csv" className="hidden" onChange={handleFileChange} />
      <input ref={versionInputRef} type="file" accept=".pdf,.docx,.xlsx,.txt,.md,.csv" className="hidden" onChange={handleFileChange} />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-white">Knowledge</h2>
          <p className="text-gray-500 text-sm mt-0.5">
            {docs.length} documents · {Number(totalChunks).toLocaleString()} chunks · {stats?.vector_store || '—'}
          </p>
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-all"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {uploading ? 'Uploading…' : 'Upload'}
        </button>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-gray-900 border border-gray-700/50 rounded-xl p-1 w-fit flex-wrap">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={cn('flex items-center gap-2 px-3.5 py-2 text-sm rounded-lg transition-all',
              tab === id ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-gray-300')}>
            <Icon className="w-3.5 h-3.5" />{label}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW TAB ── */}
      {tab === 'overview' && (
        <>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Total Documents', value: docs.length },
              { label: 'Total Chunks',    value: Number(totalChunks).toLocaleString() },
              { label: 'Storage',         value: stats?.total_size || '—' },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-900 border border-gray-700/50 rounded-xl px-5 py-4">
                <p className="text-xs text-gray-500 mb-1">{label}</p>
                <p className="text-xl font-semibold text-white">{value}</p>
              </div>
            ))}
          </div>

          <SearchBox value={search} onChange={setSearch} placeholder="Search documents..." className="max-w-sm" />

          {loading ? (
            <div className="flex items-center justify-center h-48 text-gray-500 gap-2">
              <Loader2 className="w-5 h-5 animate-spin" /> Loading…
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Database}
              title="No documents yet"
              description="Upload documents to build your knowledge base."
              action={
                <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-all">
                  <Upload className="w-4 h-4" /> Upload Document
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map(doc => {
                const cfg = FILE_ICONS[doc.type] || FILE_ICONS.txt
                const Icon = cfg.icon
                return (
                  <div key={doc.id} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 hover:border-gray-600/70 transition-all duration-200">
                    <div className="flex items-start gap-3 mb-4">
                      <div className={`w-10 h-10 rounded-xl ${cfg.bg} flex items-center justify-center flex-shrink-0`}>
                        <Icon className={`w-5 h-5 ${cfg.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{doc.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{doc.size} · {doc.pages} pages · v{doc.current_version}</p>
                      </div>
                      <Badge label={doc.status} />
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">Chunks</span>
                        <span className="text-gray-400">{doc.chunks > 0 ? doc.chunks.toLocaleString() : '—'}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">Versions</span>
                        <span className="text-gray-400">{doc.version_count}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">Uploaded</span>
                        <span className="text-gray-400">{doc.uploaded}</span>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-3 border-t border-gray-700/30">
                      <button
                        onClick={() => openVersions(doc)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 rounded-lg transition-all"
                      >
                        <History className="w-3.5 h-3.5" /> Versions
                      </button>
                      <button
                        onClick={() => handleDownload(doc.id)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 rounded-lg transition-all"
                      >
                        <Download className="w-3.5 h-3.5" /> Download
                      </button>
                      <button
                        onClick={() => handleDelete(doc.id, doc.name)}
                        className="w-8 h-8 flex items-center justify-center text-gray-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* ── RETRIEVAL TAB (real RAG over chunks) ── */}
      {tab === 'retrieval' && (
        <div className="space-y-4">
          <form onSubmit={runRetrieve} className="flex gap-2">
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Ask something about your documents…"
              className="flex-1 bg-gray-800 border border-gray-700/50 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
            />
            <button type="submit" disabled={retrieving}
              className="flex items-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-all">
              {retrieving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Retrieve
            </button>
          </form>
          <p className="text-xs text-gray-500">Lexical retrieval over indexed chunks from uploaded documents.</p>

          {results === null ? null : results.length === 0 ? (
            <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-8 text-center text-gray-500 text-sm">
              No matching chunks. Try uploading documents or different terms.
            </div>
          ) : (
            <div className="space-y-3">
              {results.map((r, i) => (
                <div key={i} className="bg-gray-900 border border-gray-700/50 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <code className="text-xs text-violet-300 bg-gray-800 px-2 py-0.5 rounded">{r.document} · v{r.version} · chunk #{r.index}</code>
                    <span className="text-xs text-emerald-400">score {r.score}</span>
                  </div>
                  <p className="text-sm text-gray-300 leading-relaxed">{r.snippet}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── DATA SOURCES TAB ── */}
      {tab === 'sources' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DATA_SOURCES.map(src => (
            <div key={src.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 hover:border-gray-600/70 transition-all">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-sm font-semibold text-white">{src.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{src.type}</p>
                </div>
                <Badge label={src.status} />
              </div>
              <p className="text-3xl font-bold text-white mb-1">{src.docs.toLocaleString()}</p>
              <p className="text-xs text-gray-500 mb-4">documents synced</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Last sync: {src.last_sync}</span>
                <button
                  onClick={() => toast?.({ title: 'Sync started', description: `Syncing ${src.name}...`, type: 'info' })}
                  className="px-3 py-1.5 text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white rounded-lg transition-all"
                >
                  Sync Now
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── CHUNKING TAB ── */}
      {tab === 'chunking' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white">Chunking Configuration</h3>
            <p className="text-xs text-gray-500">Applied to the next document you upload.</p>
            <div>
              <p className="text-xs text-gray-500 mb-2">Strategy</p>
              <div className="flex gap-2">
                {['Fixed', 'Semantic', 'Sentence'].map(s => (
                  <label key={s} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="strategy" value={s} checked={chunkStrategy === s} onChange={() => setChunkStrategy(s)} className="accent-violet-500" />
                    <span className="text-sm text-gray-300">{s}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Chunk Size (tokens)</label>
              <input type="number" value={chunkSize} onChange={e => setChunkSize(Number(e.target.value))}
                className="w-full bg-gray-800 border border-gray-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500" />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Overlap (tokens)</label>
              <input type="number" value={chunkOverlap} onChange={e => setChunkOverlap(Number(e.target.value))}
                className="w-full bg-gray-800 border border-gray-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500" />
            </div>
            <button
              onClick={() => { fileInputRef.current?.click() }}
              className="w-full py-2 text-sm bg-violet-600 hover:bg-violet-500 text-white rounded-lg transition-all flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" /> Upload with these settings
            </button>
          </div>

          <div className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white">How it works</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              On upload, the backend extracts text (pypdf / python-docx), splits it using the selected strategy,
              and stores each chunk in the database for retrieval. <span className="text-gray-400">Fixed</span> uses a
              sliding window of <span className="text-violet-300">{chunkSize}</span> tokens with
              <span className="text-violet-300"> {chunkOverlap}</span> overlap; <span className="text-gray-400">Sentence</span> packs
              whole sentences up to the size limit.
            </p>
            <div className="space-y-2 font-mono text-xs">
              {['Chunk 0 — first window of the document text…', 'Chunk 1 — overlapping continuation…', 'Chunk 2 — …'].map((t, i) => (
                <div key={i} className="bg-gray-800 rounded-lg p-3 text-gray-300">{t}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── EMBEDDINGS TAB ── */}
      {tab === 'embeddings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {EMBEDDING_MODELS.map(m => (
            <div key={m.name} className="bg-gray-900 border border-gray-700/50 rounded-xl p-5 hover:border-gray-600/70 transition-all">
              <div className="flex items-start justify-between mb-3">
                <code className="text-xs bg-gray-800 px-2 py-1 rounded text-violet-300">{m.name}</code>
                <Badge label={m.status} />
              </div>
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-xs"><span className="text-gray-500">Provider</span><span className="text-gray-300">{m.provider}</span></div>
                <div className="flex justify-between text-xs"><span className="text-gray-500">Dimensions</span><span className="text-gray-300">{m.dims.toLocaleString()}</span></div>
                <div className="flex justify-between text-xs"><span className="text-gray-500">Docs embedded</span><span className="text-gray-300">{formatNumber(m.docs_embedded)}</span></div>
              </div>
              <button
                onClick={() => toast?.({ title: 'Model activated', description: `${m.name} set as active embedding model.`, type: 'success' })}
                className="w-full py-1.5 text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white rounded-lg transition-all"
              >
                Set Active
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ── VECTOR DB TAB ── */}
      {tab === 'vectordb' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatsCard icon={Server}    label="Collections"   value="4"      color="violet" />
            <StatsCard icon={Database}  label="Total Vectors" value="9,660"  color="blue" />
            <StatsCard icon={Zap}       label="Avg Query"     value="12ms"   color="emerald" />
            <StatsCard icon={HardDrive} label="Index Size"    value="2.4 GB" color="amber" />
          </div>
          <div className="bg-gray-900 border border-gray-700/50 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-700/50">
              <h3 className="text-sm font-semibold text-white">Collections</h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700/30">
                  {['Name', 'Vectors', 'Dimensions', 'Distance', 'Status'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700/20">
                {VECTOR_COLLECTIONS.map(col => (
                  <tr key={col.name} className="hover:bg-gray-800/50 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-xs text-violet-300">{col.name}</td>
                    <td className="px-5 py-3.5 text-gray-400">{col.vectors.toLocaleString()}</td>
                    <td className="px-5 py-3.5 text-gray-400">{col.dimensions}</td>
                    <td className="px-5 py-3.5 text-gray-400">{col.metric}</td>
                    <td className="px-5 py-3.5"><Badge label={col.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ── VERSIONING TAB ── */}
      {tab === 'versioning' && (
        <div className="bg-gray-900 border border-gray-700/50 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-700/50">
            <h3 className="text-sm font-semibold text-white">Document Versions</h3>
            <p className="text-xs text-gray-500 mt-0.5">Every re-upload of the same filename creates a new immutable version.</p>
          </div>
          {docs.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">No documents yet.</div>
          ) : (
            <div className="divide-y divide-gray-700/20">
              {docs.map(doc => (
                <div key={doc.id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-800/40 transition-colors">
                  <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{doc.name}</p>
                    <p className="text-xs text-gray-500">{doc.size} · {doc.chunks} chunks</p>
                  </div>
                  <span className="font-mono text-xs bg-gray-800 border border-gray-700 px-2.5 py-1 rounded-lg text-violet-300 flex-shrink-0">v{doc.current_version}</span>
                  <span className="text-xs text-gray-500 flex-shrink-0">{doc.version_count} versions</span>
                  <button onClick={() => openVersions(doc)} className="px-3 py-1.5 text-xs rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-all flex-shrink-0">
                    History
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── VERSIONS MODAL ── */}
      <Modal open={!!versionDoc} onClose={() => setVersionDoc(null)} title={versionDoc ? `Versions — ${versionDoc.name}` : ''} size="lg">
        {versionsLoading ? (
          <div className="flex items-center gap-2 text-gray-400 text-sm py-6"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>
        ) : (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                onClick={() => versionInputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 px-3 py-1.5 text-xs bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white rounded-lg transition-all"
              >
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                Upload new version
              </button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {versions.map(v => (
                <div key={v.id} className="flex items-center gap-3 bg-gray-800/60 border border-gray-700/40 rounded-lg px-4 py-3">
                  <span className="font-mono text-xs bg-gray-800 border border-gray-700 px-2 py-1 rounded text-violet-300">v{v.version}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-300 truncate">{v.note || <span className="text-gray-600">no note</span>}</p>
                    <p className="text-xs text-gray-500">{v.size} · {v.chunks} chunks · {v.created_at}</p>
                  </div>
                  <Badge label={v.status} />
                  <button onClick={() => handleDownload(versionDoc.id, v.version)} className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-gray-700 transition-all">
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
