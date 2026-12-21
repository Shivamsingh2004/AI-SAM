'use client'
import { useState } from 'react'
import { Check, ChevronDown, Sparkles } from 'lucide-react'

const pretty = (id: string) => id.split('/').pop()!.replace(/[-_]/g, ' ').replace(/\b[a-z]/g, c => c.toUpperCase())
const tag = (id: string) => /coder|codestral/i.test(id) ? 'Code' : /vision|-vl|vlm/i.test(id) ? 'Vision' : /nano|mini|small|flash|[-_]8b/i.test(id) ? 'Fast' : /ultra|super|120b|deepseek/i.test(id) ? 'Deep' : 'Chat'

export default function Picker({ models, value, onChange }: { models: string[]; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const row = (id: string, title: string, sub: string, badge?: string) => <button key={id} role="option" aria-selected={value === id} onClick={() => { onChange(id); setOpen(false); setQ('') }} className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-white/5 ${value === id ? 'bg-[#76d13b14]' : ''}`}>
    <span className="min-w-0 flex-1"><span className="block truncate text-sm">{title}</span><span className="block truncate text-xs text-neutral-500">{sub}</span></span>
    {badge && <span className="rounded-full border border-white/10 px-2 text-[11px] text-neutral-400">{badge}</span>}
    {value === id && <Check size={15} className="text-[#8ee04f]" />}
  </button>
  return <div className="min-w-0 flex-1" onKeyDown={e => e.key === 'Escape' && setOpen(false)}>
    <button className="btn max-w-full border border-white/10" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
      <Sparkles size={15} className="shrink-0 text-[#8ee04f]" /><span className="truncate">{value ? pretty(value) : 'Auto'}</span><ChevronDown size={14} className="shrink-0" />
    </button>
    {open && <>
      <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
      <div className="absolute inset-x-3 bottom-full z-20 rounded-2xl border border-white/10 bg-[#101216f2] p-2 shadow-2xl backdrop-blur-xl sm:left-auto sm:w-96">
        {row('', 'Auto', 'Picks the model that fits your question', 'Smart')}
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search models" className="my-2 w-full rounded-lg bg-white/5 px-3 py-2 text-sm" />
        <div role="listbox" className="max-h-64 overflow-y-auto">{models.filter(m => m.toLowerCase().includes(q.toLowerCase())).map(m => row(m, pretty(m), m.split('/')[0], tag(m)))}</div>
      </div>
    </>}
  </div>
}
