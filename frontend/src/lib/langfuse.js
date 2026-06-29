// Self-hosted Langfuse instance. Update LANGFUSE_HOST / LANGFUSE_PROJECT to match
// your deployment if the trace deep-links land on the wrong project.
export const LANGFUSE_HOST = 'http://192.168.100.117:30222'
export const LANGFUSE_PROJECT = 'default'

// Base URL used by the "Open" button on the Tracing service card.
export const LANGFUSE_URL = `${LANGFUSE_HOST}/`

// Build a deep-link to a single trace in the Langfuse UI.
export function traceUrl(traceId) {
  return `${LANGFUSE_HOST}/project/${LANGFUSE_PROJECT}/traces/${traceId}`
}

// Generate a mock trace id (no real AI is connected in this demo).
export function genTraceId() {
  const hex = () => Math.random().toString(16).slice(2, 10)
  return `tr-${hex()}${hex()}`
}
