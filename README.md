# AI SAM
Only one variable is required: `NVIDIA_API_KEY`.

Local: `npm install`, copy `.env.example` to `.env.local`, add the key, `npm run dev`.
Vercel: import the repo, add `NVIDIA_API_KEY`, deploy.

- Auto picks a model from NVIDIA's live model list.
- Search and Research use Wikipedia. Optional: add `TAVILY_API_KEY` for full web search.
- Voice input needs a browser with speech recognition; the browser may process audio on its vendor's servers.
- No login or rate limit: add both before sharing widely.
