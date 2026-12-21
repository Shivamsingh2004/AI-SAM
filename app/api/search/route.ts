export async function POST(req: Request) {
  const key = process.env.TAVILY_API_KEY
  if (!key) return new Response('Web search is not configured.', { status: 501 })
  const { query } = await req.json()
  const r = await fetch('https://api.tavily.com/search', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: String(query).slice(0, 400), max_results: 5 })
  })
  if (!r.ok) return new Response('Web search failed. Retry.', { status: 502 })
  const d = await r.json()
  return Response.json(d.results.map((x: any) => ({ title: x.title, url: x.url, content: x.content })))
}
