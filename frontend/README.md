# Mindful Coach: the front end

A calm little chat page for the supportive mental coach that lives in `../api`. Type what's on your mind, hit Enter, and the coach answers. It's built with Next.js and React, works on your phone and your laptop, and follows your device's light or dark mode.

## What you get

- A chat window with your messages on the right and the coach's on the left.
- Three starter prompts, for when the blank box feels like too much.
- A text box that grows as you type. Enter sends, Shift+Enter adds a new line.
- A status dot in the corner: green when the backend answers, red when it can't be reached.
- Friendly error messages straight from the backend, such as a bad API key or a rate limit, instead of a silent failure.
- A Clear button to start over.

One honest heads-up: the backend answers each message on its own, so the coach doesn't remember what you said earlier in the chat.

## Run it locally

You need Node.js 20 or later, plus the backend running. Two terminals, two commands each.

**Terminal 1: the backend**, from the repository root. First copy `.env.example` to `.env` and put your OpenAI key in it.

```bash
uv sync
uv run uvicorn api.index:app --reload
```

The API is now at <http://localhost:8000>; check it at <http://localhost:8000/api/health>.

**Terminal 2: the front end**, from this `frontend` folder. Tell the page where the backend is, install, and start:

```bash
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local
npm install
npm run dev
```

Open <http://localhost:3000> and say hi.

## How it talks to the backend

The page calls two endpoints:

| Call | What it does |
| --- | --- |
| `GET /api/health` | Lights up the status dot |
| `POST /api/chat` with `{"message": "..."}` | Returns `{"reply": "..."}`, the coach's answer |

Locally, `NEXT_PUBLIC_API_URL` points the page at `http://localhost:8000`. On Vercel the page and the API share one domain, so leave it unset and the page calls `/api/...` directly.

## Deploy

Import the repository in Vercel with the root directory left as `./`. `vercel.json` defines two Vercel Services in one project: `frontend` (this Next.js folder) and `backend` (the FastAPI app in `api/index.py`). Requests to `/api/...` go to the backend with the path unchanged; everything else goes to this page. Add `OPENAI_API_KEY`, `LLM_PROVIDER=openai` and `OPENAI_MODEL` in the Vercel project's environment variables before deploying, or deploy once more after adding them.

## Where things live

| File | What it holds |
| --- | --- |
| `app/page.tsx` | The chat: state, sending, the status check, the layout |
| `app/globals.css` | Colours (light and dark), bubbles, the growing text box |
| `app/layout.tsx` | The page title and the mobile viewport |
