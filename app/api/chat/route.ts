export const maxDuration = 60
const list = () => (process.env.NVIDIA_MODEL || '').split(',').map(s => s.trim()).filter(Boolean)
export function GET() {
  return Response.json({ models: list(), search: !!process.env.TAVILY_API_KEY })
}
export async function POST(req: Request) {
  const { messages, model, vision } = await req.json()
  const key = process.env.NVIDIA_API_KEY
  const id = vision ? process.env.NVIDIA_VISION_MODEL : list().includes(model) ? model : list()[0]
  if (!key || !id) return new Response(vision ? 'Set NVIDIA_VISION_MODEL to read images.' : 'Set NVIDIA_API_KEY and NVIDIA_MODEL.', { status: 500 })
  const r = await fetch(`${process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1'}/chat/completions`, {
    method: 'POST', signal: req.signal,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: id, stream: true, max_tokens: 2048,
      messages: [{ role: 'system', content: 'You are AI SAM, a clear, accurate assistant. Use Markdown. Cite only sources you were given.' }, ...messages] })
  })
  if (!r.ok) return new Response(r.status === 429 ? 'Rate limit reached. Wait a moment and retry.' : `NVIDIA API error ${r.status}.`, { status: r.status })
  return new Response(r.body, { headers: { 'Content-Type': 'text/event-stream' } })
}
