import './globals.css'
import { GeistSans as f } from 'geist/font/sans'
export const metadata = { title: 'AI SAM', icons: '/logo.svg' }
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' as const }
export default function L({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className={f.className}>{children}</body></html>
}
