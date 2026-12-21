'use client'
import { useEffect, useRef, useState } from 'react'
import Markdown from 'react-markdown'
import gfm from 'remark-gfm'
import gsap from 'gsap'
import { ArrowUp, ArrowDown, Copy, Globe, Menu, Paperclip, Mic, Pencil, Pin, PinOff, Plus, RotateCcw, Square, Trash2, X } from 'lucide-react'
import Auth from './auth'
import Picker from './picker'
import { parse, relevant, Att } from '../lib/files'

type Src = { title: string; url: string; content: string }
type Msg = { role: 'user' | 'assistant'; content: string; files?: Att[]; sources?: Src[]; model?: string; error?: string }
type Chat = { id: string; title: string; at: number; msgs: Msg[] }
const ideas = [['Research something', 'Research the current state of '], ['Write code', 'Write code that '], ['Analyze a document', ''], ['Explore an idea', 'Help me explore this idea: ']]

export default function Page() {
  const [chats, setChats] = useState<Chat[]>([])
  const [cur, setCur] = useState('')
  const [text, setText] = useState('')
  const [files, setFiles] = useState<Att[]>([])
  const [cfg, setCfg] = useState<{ models: string[] }>({ models: [] })
  const [model, setModel] = useState('')
  const [mode, setMode] = useState<'chat' | 'search' | 'research'>('chat')
  const [mic, setMic] = useState(false)
  const rec = useRef<any>(null)
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState('')
  const [side, setSide] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [q, setQ] = useState('')
  const [away, setAway] = useState(false)
  const [ready, setReady] = useState(false)
  const ctl = useRef<AbortController | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const pick = useRef<HTMLInputElement>(null)
  const msgs = chats.find(c => c.id === cur)?.msgs ?? []

  useEffect(() => {
    try { setChats(JSON.parse(localStorage.getItem('sam') || '[]')); setModel(localStorage.getItem('sam-model') || ''); const pin = localStorage.getItem('sam-pin') === '1'; setPinned(pin); setSide(pin && innerWidth >= 768) } catch {}
    setReady(true)
    fetch('/api/chat').then(r => r.json()).then(setCfg).catch(() => setNote('Cannot reach the server.'))
  }, [])
  useEffect(() => {
    if (!ready) return
    try {
      localStorage.setItem('sam', JSON.stringify(chats.map(c => ({ ...c, msgs: c.msgs.map(m => ({ ...m, files: m.files?.map(f => ({ name: f.name, size: f.size })) })) }))))
      localStorage.setItem('sam-model', model); localStorage.setItem('sam-pin', pinned ? '1' : '0')
    } catch { setNote('Browser storage is full.') }
  }, [chats, model, pinned, ready])
  useEffect(() => { if (!away) box.current?.scrollTo({ top: box.current.scrollHeight }) }, [chats, away])
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.from('.msg:last-child', { y: 10, opacity: 0, duration: 0.3 })
  }, [msgs.length])

  async function add(list: FileList | File[]) {
    for (const f of Array.from(list).slice(0, 5)) {
      setNote(`Reading ${f.name}…`)
      try { const a = await parse(f); setFiles(x => [...x, a]); setNote('') } catch (e: any) { setNote(e.message) }
    }
  }

  function voice() {
    if (mic) return rec.current?.stop()
    const S = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!S) return setNote('Voice input is not supported in this browser. Try Chrome.')
    const x = rec.current = new S(), start = text ? text + ' ' : ''
    x.lang = navigator.language; x.interimResults = true; x.continuous = true
    x.onresult = (e: any) => setText(start + Array.from(e.results).map((v: any) => v[0].transcript).join(''))
    x.onerror = (e: any) => setNote(`Voice input failed: ${e.error}`)
    x.onend = () => setMic(false)
    x.start(); setMic(true)
  }

  async function send(content: string, att: Att[], history: Msg[]) {
    if (busy || (!content.trim() && !att.length)) return
    rec.current?.abort()
    const id = cur || crypto.randomUUID()
    const all: Msg[] = [...history, { role: 'user', content, files: att }]
    const reply: Msg = { role: 'assistant', content: '' }
    const paint = () => setChats(cs => {
      const old = cs.find(c => c.id === id)
      const next = { id, title: old?.title || content.slice(0, 40) || att[0].name, at: Date.now(), msgs: [...all, { ...reply }] }
      return old ? cs.map(c => c.id === id ? next : c) : [next, ...cs]
    })
    setCur(id); setText(''); setFiles([]); setAway(false); setBusy(mode === 'chat' ? 'Thinking…' : 'Planning the search…'); paint()
    const ac = ctl.current = new AbortController()
    const post = async (url: string, body: object) => {
      const r = await fetch(url, { method: 'POST', body: JSON.stringify(body), signal: ac.signal })
      if (!r.ok) throw new Error(await r.text())
      return r
    }
    try {
      const research = mode === 'research'
      if (mode !== 'chat') {
        const recent = history.filter(m => m.role === 'user').slice(-2).map(m => ({ role: 'user', content: m.content.slice(0, 500) }))
        const queries = await (await post('/api/chat', { plan: true, research, messages: [...recent, { role: 'user', content }] })).json()
        setBusy(`Searching: ${queries.join(', ')}`)
        reply.sources = await (await post('/api/search', { queries: queries.length ? queries : [content] })).json()
        if (!reply.sources!.length) throw new Error('No sources found. Try different words or turn search off.')
        paint(); setBusy(research ? 'Writing the report…' : 'Thinking…')
      }
      let vision = false
      const out = all.slice(-12).map((m, i, a) => {
        let c = m.content + (m.files || []).filter(f => f.text).map(f => `\n\n[File: ${f.name}]\n${relevant(f.text!, content)}`).join('')
        if (i === a.length - 1 && reply.sources) c += '\n\nWeb results (cite as [1], [2]):\n' + reply.sources.map((s, n) => `[${n + 1}] ${s.title}: ${s.content}`).join('\n')
        const imgs = i === a.length - 1 ? (m.files || []).filter(f => f.image) : []
        if (imgs.length) vision = true
        return { role: m.role, content: imgs.length ? [{ type: 'text', text: c }, ...imgs.map(f => ({ type: 'image_url', image_url: { url: f.image } }))] : c }
      })
      const res = await post('/api/chat', { messages: out, model, vision, research, question: content })
      reply.model = res.headers.get('X-Model') || ''
      const reader = res.body!.getReader()
      const dec = new TextDecoder()
      let buf = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const lines = buf.split('\n'); buf = lines.pop()!
        for (const l of lines) {
          if (!l.startsWith('data:') || l.includes('[DONE]')) continue
          try { reply.content += JSON.parse(l.slice(5)).choices?.[0]?.delta?.content || '' } catch {}
        }
        paint()
      }
    } catch (e: any) { if (e.name !== 'AbortError') { reply.error = e.message; paint() } }
    setBusy('')
  }

  const fresh = () => { ctl.current?.abort(); setCur(''); setFiles([]); setText(''); if (!pinned || innerWidth < 768) setSide(false) }
  const redo = () => { const u = msgs.at(-2)!; send(u.content, u.files || [], msgs.slice(0, -2)) }
  const cite = (m: Msg) => m.content.replace(/\[(\d+)\]/g, (t, n) => m.sources?.[n - 1] ? `[\\[${n}\\]](${m.sources[n - 1].url})` : t)

  return <div className="flex h-dvh overflow-hidden" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); add(e.dataTransfer.files) }}>
    <aside className={`${side ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-10 w-72 shrink-0 flex-col gap-2 border-r border-white/10 bg-[#0d0f12] p-3 ${pinned ? 'md:static' : 'shadow-2xl'}`}>
      <div className="flex justify-between"><button className="btn" onClick={fresh}><Plus size={16} />New chat</button><button className="btn ml-auto max-md:hidden" aria-label={pinned ? 'Unpin chat history' : 'Pin chat history'} aria-pressed={pinned} onClick={() => setPinned(!pinned)}>{pinned ? <PinOff size={16} /> : <Pin size={16} />}</button><button className="btn max-md:ml-auto" aria-label="Close sidebar" onClick={() => setSide(false)}><X size={16} /></button></div>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search chats" className="rounded-lg bg-white/5 px-3 py-2 text-sm" />
      <div className="flex-1 overflow-y-auto">
        {[...chats].sort((a, b) => b.at - a.at).filter(c => c.title.toLowerCase().includes(q.toLowerCase())).map(c => <div key={c.id} className="flex">
          <button className={`btn min-w-0 flex-1 ${c.id === cur ? 'on' : ''}`} onClick={() => { ctl.current?.abort(); setCur(c.id); if (!pinned || innerWidth < 768) setSide(false) }}><span className="truncate">{c.title}</span></button>
          <button className="btn" aria-label="Rename" onClick={() => { const t = prompt('Rename chat', c.title); if (t) setChats(x => x.map(y => y.id === c.id ? { ...y, title: t } : y)) }}><Pencil size={13} /></button>
          <button className="btn" aria-label="Delete" onClick={() => { if (c.id === cur) fresh(); setChats(x => x.filter(y => y.id !== c.id)) }}><Trash2 size={13} /></button>
        </div>)}
      </div>
      <p className="text-xs text-neutral-500">Chats are saved in this browser only and do not sync.</p>
      <button className="btn" onClick={() => { if (confirm('Delete all chats?')) { fresh(); setChats([]) } }}>Clear history</button>
    </aside>
    {side && <div className={`fixed inset-0 bg-black/50 ${pinned ? 'md:hidden' : ''}`} onClick={() => setSide(false)} />}

    <main className="relative flex min-w-0 flex-1 flex-col bg-[radial-gradient(60%_40%_at_50%_100%,#76d13b12,transparent)]">
      <header className="flex items-center gap-2 p-3">
        <button className="btn" aria-label="Toggle sidebar" onClick={() => setSide(!side)}><Menu size={18} /></button>
        <img src="/logo.svg" alt="" width={24} height={24} /><b className="flex-1">AI SAM</b>
        <button className="btn" onClick={fresh}><Plus size={16} />New chat</button>
        <Auth />
      </header>

      <div ref={box} onScroll={e => { const t = e.currentTarget; setAway(t.scrollHeight - t.scrollTop - t.clientHeight > 100) }} className="flex-1 overflow-y-auto px-4">
        <div className="mx-auto max-w-3xl">
          {!msgs.length ? <div className="pt-[5vh]">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Your thoughts. Amplified.</h1>
            <p className="mt-3 text-neutral-400">Ask anything. Explore everything.</p>
            <img src="/dance-cat.svg" alt="Animated dancing cat" width={224} height={224} className="mx-auto mt-4 h-36 w-36 sm:h-56 sm:w-56" />
            <div className="mt-8 grid grid-cols-2 gap-2">{ideas.map(([label, start]) => <button key={label} className="btn border border-white/10 !p-4" onClick={() => start ? setText(start) : pick.current?.click()}>{label}</button>)}</div>
          </div> : msgs.map((m, i) => <div key={cur + i} className="msg py-3">
            {m.role === 'user' ? <div className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl bg-white/5 px-4 py-3">
              {m.content}{m.files?.map(f => <div key={f.name} className="text-xs text-neutral-400">{f.name}</div>)}
              <button className="btn !p-1 align-middle" aria-label="Edit and resend" disabled={!!busy} onClick={() => { setText(m.content); setFiles((m.files || []).filter(f => f.text || f.image)); setChats(x => x.map(c => c.id === cur ? { ...c, msgs: msgs.slice(0, i) } : c)) }}><Pencil size={12} /></button>
            </div> : <div>
              <div className="md"><Markdown remarkPlugins={[gfm]} components={{ a: p => <a href={p.href} target="_blank" rel="noreferrer">{p.children}</a> }}>{cite(m)}</Markdown></div>
              {m.model && <p className="text-xs text-neutral-500">{m.model}</p>}
              {m.error && <p role="alert" className="text-red-400">{m.error}</p>}
              {m.sources && <div className="text-sm text-neutral-400">Sources{m.sources.map((s, n) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="block truncate hover:text-white">{n + 1}. {s.title} ({new URL(s.url).hostname})</a>)}</div>}
              {!busy && <div className="flex"><button className="btn" aria-label="Copy" onClick={() => navigator.clipboard.writeText(m.content)}><Copy size={14} /></button>{i === msgs.length - 1 && <button className="btn" onClick={redo}><RotateCcw size={14} />{m.error ? 'Retry' : 'Regenerate'}</button>}</div>}
            </div>}
          </div>)}
          <p aria-live="polite" className="animate-pulse text-sm text-neutral-400">{busy}</p>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-3xl p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        {away && <button className="btn absolute -top-10 right-4 bg-neutral-800" aria-label="Scroll to bottom" onClick={() => setAway(false)}><ArrowDown size={16} /></button>}
        {note && <p className="pb-1 text-sm text-amber-300">{note}</p>}
        <div className="rounded-3xl border border-white/10 bg-white/[.04] p-2 focus-within:border-[#76d13b66]">
          <div className="flex flex-wrap gap-2">{files.map((f, i) => <span key={i} className="btn bg-white/5">{f.image && <img src={f.image} alt="" className="h-8 w-8 rounded object-cover" />}{f.name} ({Math.ceil(f.size / 1024)} KB)<button aria-label="Remove" onClick={() => setFiles(files.filter((_, j) => j !== i))}><X size={13} /></button></span>)}</div>
          {files.some(f => f.text) && <div className="flex flex-wrap gap-1">{['Summarize', 'Key points', 'Action items', 'Explain simply', 'Find risks'].map(a => <button key={a} className="btn border border-white/10" disabled={!!busy} onClick={() => send(`${a}: the attached document`, files, msgs)}>{a}</button>)}</div>}
          <textarea value={text} rows={1} maxLength={8000} placeholder="Ask AI SAM anything..." className="max-h-48 w-full resize-none bg-transparent p-3 outline-none [field-sizing:content]"
            onChange={e => setText(e.target.value)} onPaste={e => e.clipboardData.files.length && add(e.clipboardData.files)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text, files, msgs) } }} />
          <div className="flex items-center gap-1">
            <input ref={pick} type="file" multiple hidden accept=".pdf,.doc,.docx,.txt,.md,.csv,.json,.xlsx,.png,.jpg,.jpeg,.webp" onChange={e => { add(e.target.files!); e.target.value = '' }} />
            <button className="btn" aria-label="Attach files" onClick={() => pick.current?.click()}><Paperclip size={17} /></button>
            {(['search', 'research'] as const).map(v => <button key={v} className={`btn capitalize ${mode === v ? 'on' : ''}`} aria-pressed={mode === v} onClick={() => setMode(mode === v ? 'chat' : v)}>{v === 'search' && <Globe size={16} />}{v}</button>)}
            <button className={`btn ${mic ? 'on animate-pulse' : ''}`} aria-label="Voice input" aria-pressed={mic} onClick={voice}><Mic size={17} /></button>
            <Picker models={cfg.models} value={model} onChange={setModel} />
            {busy ? <button className="btn on" aria-label="Stop" onClick={() => ctl.current?.abort()}><Square size={16} /></button> : <button className="btn !bg-[#76d13b] !text-black" aria-label="Send" disabled={!text.trim() && !files.length} onClick={() => send(text, files, msgs)}><ArrowUp size={17} /></button>}
          </div>
        </div>
      </div>
    </main>
  </div>
}
