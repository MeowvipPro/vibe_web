import { useState } from 'react'
import { Brain, Rocket, Info } from 'lucide-react'
import Badge from '../components/ui/Badge'
import Modal from '../components/ui/Modal'

const MODELS = [
  {
    id: 'gpt-4.1', name: 'GPT-4.1', provider: 'OpenAI', version: '4.1-2026-04',
    status: 'Active', context: '1M tokens', cost: '$2.00 / 1M tokens',
    tags: ['Text', 'Code', 'Vision'],
    description: 'Most capable GPT model. Excels at complex reasoning, coding, and nuanced instruction following at enterprise scale.',
    color: 'from-emerald-500 to-teal-600',
    initials: 'GP',
  },
  {
    id: 'claude', name: 'Claude Sonnet 4.5', provider: 'Anthropic', version: 'claude-sonnet-4-5',
    status: 'Active', context: '200K tokens', cost: '$3.00 / 1M tokens',
    tags: ['Text', 'Code', 'Analysis'],
    description: 'Balanced intelligence and speed. Ideal for enterprise tasks requiring accuracy, safety, and thoughtful long-form responses.',
    color: 'from-orange-500 to-amber-600',
    initials: 'CL',
  },
  {
    id: 'gemini', name: 'Gemini Pro', provider: 'Google DeepMind', version: 'gemini-2.0-pro',
    status: 'Active', context: '2M tokens', cost: '$1.25 / 1M tokens',
    tags: ['Text', 'Vision', 'Audio'],
    description: "Google's flagship multimodal model with the largest context window available. Strong at analysis and summarization.",
    color: 'from-blue-500 to-indigo-600',
    initials: 'GM',
  },
  {
    id: 'llama', name: 'Llama 3.3', provider: 'Meta AI', version: '3.3-70B-Instruct',
    status: 'Active', context: '128K tokens', cost: 'Self-hosted',
    tags: ['Text', 'Code', 'Open Source'],
    description: 'Open-source 70B model. Self-hostable for maximum data privacy and cost control. Strong code generation.',
    color: 'from-violet-500 to-purple-600',
    initials: 'LL',
  },
  {
    id: 'qwen', name: 'Qwen 2.5', provider: 'Alibaba Cloud', version: '2.5-72B-Instruct',
    status: 'Beta', context: '128K tokens', cost: '$0.40 / 1M tokens',
    tags: ['Text', 'Code', 'Multilingual'],
    description: 'High-performance multilingual model with strong math, coding, and reasoning. Excellent for Asian language tasks.',
    color: 'from-rose-500 to-pink-600',
    initials: 'QW',
  },
]

export default function Models({ toast }) {
  const [selected, setSelected] = useState(null)

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-semibold text-white">Models</h2>
        <p className="text-gray-500 text-sm mt-0.5">{MODELS.length} models available in your registry</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {MODELS.map(m => (
          <div
            key={m.id}
            className="group bg-gray-900 border border-gray-700/50 rounded-xl p-5 hover:border-gray-600/70 transition-all duration-200 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${m.color} flex items-center justify-center text-sm font-bold text-white`}>
                {m.initials}
              </div>
              <Badge label={m.status} />
            </div>

            {/* Name */}
            <div className="mb-3">
              <h3 className="text-base font-semibold text-white">{m.name}</h3>
              <p className="text-xs text-gray-500">{m.provider} · {m.version}</p>
            </div>

            {/* Description */}
            <p className="text-sm text-gray-400 leading-relaxed mb-4 flex-1">{m.description}</p>

            {/* Tags */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {m.tags.map(t => (
                <span key={t} className="px-2 py-0.5 text-xs bg-gray-800 text-gray-400 rounded-md border border-gray-700/50">{t}</span>
              ))}
            </div>

            {/* Meta */}
            <div className="flex items-center justify-between text-xs text-gray-500 mb-4 pb-4 border-b border-gray-700/30">
              <span>Context: <span className="text-gray-300">{m.context}</span></span>
              <span className="text-gray-300 font-medium">{m.cost}</span>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={() => toast({ title: `${m.name} deployed`, description: 'Deployment pipeline initiated.', type: 'success' })}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-all"
              >
                <Rocket className="w-3.5 h-3.5" /> Deploy
              </button>
              <button
                onClick={() => setSelected(m)}
                className="w-9 h-9 flex items-center justify-center text-gray-500 bg-gray-800 border border-gray-700/50 rounded-lg hover:text-white hover:bg-gray-700 transition-all"
              >
                <Info className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name ?? ''}>
        {selected && (
          <div className="space-y-4">
            <p className="text-sm text-gray-400">{selected.description}</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Provider',        value: selected.provider },
                { label: 'Version',         value: selected.version },
                { label: 'Context Window',  value: selected.context },
                { label: 'Pricing',         value: selected.cost },
                { label: 'Status',          value: selected.status },
                { label: 'Capabilities',    value: selected.tags.join(', ') },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-800 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-0.5">{label}</p>
                  <p className="text-sm text-white font-medium">{value}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => { toast({ title: `${selected.name} deployed`, type: 'success' }); setSelected(null) }}
              className="w-full flex items-center justify-center gap-2 py-2.5 text-sm text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-all"
            >
              <Rocket className="w-4 h-4" /> Deploy to Project
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}
