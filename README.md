# AI SAM

**Your thoughts. Amplified.** A dark, fast AI chat and research assistant built with Next.js and NVIDIA NIM.

**Live demo:** [AI SAM](https://ai-sam-six.vercel.app/)

## Features
- Streaming chat with Markdown, stop, retry, regenerate and edit
- Auto model selector with a searchable model panel
- Search and Research modes with numbered citations
- Document tools for PDF, DOCX, XLSX, CSV, JSON, TXT and MD; image input (PNG, JPG, WEBP)
- Voice input (browser speech recognition)
- Chat history saved in your browser, with rename, delete, search and a pinnable sidebar
- Optional email sign-in with Supabase

## Tech stack
Next.js (App Router), TypeScript, React, Tailwind CSS, GSAP, Lucide, Supabase Auth

## Run locally
Needs a current Node.js LTS release.

```bash
npm install
cp .env.example .env.local   # add your NVIDIA key
npm run dev
```

Open http://localhost:3000.

## Environment variables
| Name | Required | Purpose |
|---|---|---|
| `NVIDIA_API_KEY` | Yes | AI responses ([build.nvidia.com](https://build.nvidia.com)) |
| `NEXT_PUBLIC_SUPABASE_URL` | No | Sign-in |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | Sign-in (anon or publishable key only) |
| `TAVILY_API_KEY` | No | Full web search (otherwise Wikipedia only) |

Never commit `.env.local`.

## Deploy on Vercel
1. Push this repository to GitHub.
2. Import it in Vercel.
3. Add the environment variables.
4. Deploy.

For sign-in, also set your Vercel address as the Site URL and a Redirect URL in Supabase under Authentication > URL Configuration.

## Limitations
- Chats are not synced between devices or separated by account.
- Attached files are not kept after a page refresh.
- Uploads: 4 MB per document, 1 MB per image. Legacy `.doc` is not supported.
- The API routes have no login requirement or rate limit. Add them before heavy public use.
- Voice audio may be processed by your browser vendor's servers.
