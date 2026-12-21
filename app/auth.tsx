'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const sb = url && key ? createClient(url, key) : null

// Optional: renders nothing until both Supabase variables are set.
export default function Auth() {
  const [user, setUser] = useState('')
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState('')
  useEffect(() => {
    const sub = sb?.auth.onAuthStateChange((_, s) => setUser(s?.user.email || '')).data.subscription
    return () => sub?.unsubscribe()
  }, [])
  if (!sb) return null
  async function signIn() {
    setMsg('Sending…')
    const { error } = await sb!.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin } })
    setMsg(error ? error.message : 'Check your email for the sign-in link.')
  }
  if (user) return <button className="btn" title={user} onClick={() => sb.auth.signOut()}>Sign out</button>
  return <div className="relative">
    <button className="btn" onClick={() => setOpen(!open)}>Sign in</button>
    {open && <div className="absolute right-0 z-20 mt-2 w-64 rounded-2xl border border-white/10 bg-[#111318] p-3 shadow-2xl">
      <input type="email" aria-label="Email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && email && signIn()} className="w-full rounded-lg bg-white/5 px-3 py-2 text-sm" />
      <button className="btn mt-2 w-full justify-center !bg-[#76d13b] !text-black" disabled={!email} onClick={signIn}>Email me a link</button>
      <p className="mt-2 text-xs text-neutral-400">{msg || 'Optional. You can chat without signing in.'}</p>
    </div>}
  </div>
}
