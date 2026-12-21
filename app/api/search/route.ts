type Hit = { title: string; url: string; content: string }
async function find(q: string): Promise<Hit[]> {
  const key = process.env.TAVILY_API_KEY
  if (key) {
    const r = await fetch('https://api.tavily.com/search', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q, max_results: 4 }) })
    if (!r.ok) throw new Error()
    return (await r.json()).results
  }
  const u = new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrsearch: q, gsrlimit: '4', prop: 'extracts', exintro: '1', explaintext: '1', exlimit: 'max' })
  const r = await fetch(`https://en.wikipedia.org/w/api.php?${u}`, { headers: { 'User-Agent': 'AI-SAM/1.0' } })
  if (!r.ok) throw new Error()
  const pages: any[] = Object.values((await r.json()).query?.pages || {})
  return pages.sort((a, b) => a.index - b.index).map(p => ({ title: p.title, url: `https://en.wikipedia.org/?curid=${p.pageid}`, content: (p.extract || '').slice(0, 1500) }))
}
export async function POST(req: Request) {
  const { queries } = await req.json()
  try {
    const hits = (await Promise.all(queries.slice(0, 3).map((q: string) => find(q.slice(0, 300))))).flat()
    return Response.json([...new Map(hits.map(h => [h.url, h])).values()].slice(0, 8))
  } catch { return new Response('Search failed. Retry.', { status: 502 }) }
}
