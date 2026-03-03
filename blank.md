# My Chat Backend (local, your own code)

Minimal Node + TypeScript Fastify server for a local chatbot using Ollama.

## Prereqs
- Node 18+
- [Ollama](https://ollama.com/) running locally

## Setup
```bash
cp .env.example .env
npm install
```

## Run
- Start server:
```bash
npm run dev
```
- Health check: http://localhost:8787/health
- List models (from Ollama): http://localhost:8787/models

## Chat
- Example request:
```bash
curl -X POST http://localhost:8787/chat \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "llama3.1:8b",
    "messages": [
      {"role":"system","content":"You are a helpful assistant."},
      {"role":"user","content":"Say hi in one sentence."}
    ]
  }'
```

If you need another provider later (OpenAI, Azure), add a new adapter under `src/lib/` and route under `src/routes/`.
