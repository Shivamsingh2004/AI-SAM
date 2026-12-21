# AI SAM
1. `npm install`
2. Copy `.env.example` to `.env.local`; add your NVIDIA key and model ID (from build.nvidia.com). Tavily key and vision model are optional.
3. `npm run dev`
4. Deploy: push to GitHub, import into Vercel, add the same variables, deploy.

Chats are stored in your browser only. The API routes have no login or rate limiting: add both before sharing widely, or others can use up your quota.
