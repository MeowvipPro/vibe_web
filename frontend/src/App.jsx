import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/layout/Sidebar'
import TopNav from './components/layout/TopNav'
import ToastContainer from './components/ui/Toast'
import { useToast } from './hooks/useToast'

import Dashboard from './pages/Dashboard'
import Projects from './pages/Projects'
import ProjectDetail from './pages/ProjectDetail'
import Playground from './pages/Playground'
import Models from './pages/Models'
import Knowledge from './pages/Knowledge'
import Datasets from './pages/Datasets'
import AIServices from './pages/AIServices'
import Guardrails from './pages/Guardrails'
import Tracing from './pages/Tracing'
import AIAssistants from './pages/AIAssistants'
import Automation from './pages/Automation'
import DocumentAI from './pages/DocumentAI'
import Vision from './pages/Vision'
import LLMOps from './pages/LLMOps'
import Governance from './pages/Governance'
import MCPConfig from './pages/MCPConfig'
import Tickets from './pages/Tickets'
import SkillsPlugin from './pages/SkillsPlugin'
import Monitoring from './pages/Monitoring'
import Users from './pages/Users'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'

export default function App() {
  const { toasts, toast, dismiss } = useToast()

  return (
    <div className="flex h-screen overflow-hidden bg-gray-950">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopNav />
        <main className="flex-1 overflow-y-auto">
          <div className="p-6 max-w-screen-2xl mx-auto">
            <Routes>
              <Route path="/" element={<Dashboard toast={toast} />} />
              <Route path="/playground" element={<Playground toast={toast} />} />
              <Route path="/projects" element={<Projects toast={toast} />} />
              <Route path="/projects/:id" element={<ProjectDetail toast={toast} />} />
              <Route path="/knowledge" element={<Knowledge toast={toast} />} />
              <Route path="/datasets" element={<Datasets toast={toast} />} />
              <Route path="/models" element={<Models toast={toast} />} />
              <Route path="/services" element={<AIServices toast={toast} />} />
              <Route path="/guardrails" element={<Guardrails toast={toast} />} />
              <Route path="/tracing" element={<Tracing />} />
              <Route path="/tracing/:traceId" element={<Tracing />} />
              <Route path="/users" element={<Users toast={toast} />} />
              <Route path="/monitoring" element={<Monitoring />} />
              <Route path="/settings" element={<Settings toast={toast} />} />
              <Route path="/assistants" element={<AIAssistants toast={toast} />} />
              <Route path="/automation" element={<Automation toast={toast} />} />
              <Route path="/document-ai" element={<DocumentAI toast={toast} />} />
              <Route path="/vision" element={<Vision toast={toast} />} />
              <Route path="/llmops" element={<LLMOps toast={toast} />} />
              <Route path="/governance" element={<Governance toast={toast} />} />
              <Route path="/tickets" element={<Tickets toast={toast} />} />
              <Route path="/mcp" element={<MCPConfig toast={toast} />} />
              <Route path="/skills" element={<SkillsPlugin toast={toast} />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </main>
      </div>
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </div>
  )
}
