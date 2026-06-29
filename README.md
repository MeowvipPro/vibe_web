# AI Portal — Enterprise AI Foundry · v1.0.0

A self-hostable Enterprise AI platform: document RAG, dataset collection &
labeling, an AI playground with conversation memory, and prompt version
management — all backed by a real database and object storage.

**Stack:** React + Vite + TailwindCSS · Django + DRF · SQLite · gunicorn ·
nginx · optional MinIO (S3) · optional Langfuse tracing

---

## Quick Start (Docker)

The whole stack runs from one command — no manual config needed.

```bash
docker compose up --build
# → http://localhost:8080
```

The frontend (nginx) serves the built SPA and reverse-proxies `/api` and
`/media` to the backend, so there is a **single entry point** and no CORS to
configure. On boot the backend applies migrations and seeds demo prompts
automatically.

**Optional object storage (MinIO):**

```bash
docker compose --profile storage up --build
# MinIO console → http://localhost:9001  (minioadmin / minioadmin)
```

Then create a bucket and set the `MINIO_*` values in `backend/.env`
(see `backend/.env.example`). Without these, uploads persist to the local
`media` volume — everything still works.

Data persists across restarts via named volumes: `media` (uploaded files),
`db` (SQLite), and `minio` (object storage).

---

## Local Development

**Backend**
```bash
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_prompts
python manage.py runserver        # → http://localhost:8000
```

**Frontend** (new terminal)
```bash
cd frontend
npm install
npm run dev                       # → http://localhost:5173
```

The dev frontend calls `/api`, which Vite proxies to the backend.

---

## Configuration

All config is optional — copy `backend/.env.example` to `backend/.env` and
fill in only what you need.

| Variable | Purpose | Default / fallback |
|---|---|---|
| `MINIO_ENDPOINT` / `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` | S3 object storage | Local `media/` volume |
| `MINIO_BUCKET` | Bucket name | `ai-portal` |
| `MINIO_SECURE` | Use HTTPS to MinIO | `false` |
| `LANGFUSE_PUBLIC_KEY` / `LANGFUSE_SECRET_KEY` / `LANGFUSE_BASE_URL` | LLM tracing | Tracing skipped |
| `SQLITE_PATH` | SQLite DB location | `db.sqlite3` (containers: `/app/data`) |
| `ANTHROPIC_API_KEY` | Enables autonomous ticket runs | Runs end `Failed` with a clear message |
| `TICKET_SANDBOX_REPO` | Repo the agent clones per run | This repo |
| `TICKET_SANDBOX_ROOT` | Where per-run sandboxes live | `backend/sandboxes/` (gitignored) |
| `TICKET_AGENT_MODEL` / `TICKET_MAX_TURNS` / `TICKET_RUN_TIMEOUT` | Agent model + guardrails | `claude-sonnet-4-6` / `30` / `1800` |

---

## Features

| Route | Page | What's real |
|---|---|---|
| `/` | Dashboard | Stats, projects, activity (illustrative) |
| `/playground` | AI Playground | **Persistent conversations + session memory** (recalls earlier facts) |
| `/knowledge` | Knowledge Base | **Real upload, document versions, text extraction, chunking, RAG retrieval** |
| `/datasets` | Datasets | **Collect from docs/chats, human labeling, immutable version snapshots** |
| `/llmops` | LLMOps | **Prompt registry: create/edit, immutable versions, diff, activate/rollback** |
| `/tickets` | Tickets | **Jira-like board; approving a ticket runs an autonomous Claude agent in an isolated sandbox** |
| `/projects` · `/models` · `/services` · `/monitoring` · `/users` · `/settings` | — | UI demos |

### Knowledge / RAG
Upload `.pdf` / `.docx` / `.xlsx` / `.txt` via the native file dialog. The
backend stores the file (MinIO or local), extracts text, chunks it per the
configured strategy, and records counts. Re-uploading the same name creates a
new **version** with full history. A retrieval endpoint scores chunks against a
query (pluggable lexical scorer — swap in embeddings/vector DB later).

### Datasets
Create datasets (RAG / Training / Evaluation), **collect** records from existing
document chunks or playground conversations, **label** them by hand against a
schema, and freeze immutable **version snapshots** for reproducible training/RAG.

### Playground
Conversations persist server-side. The assistant extracts facts you mention and
**recalls them later in the session**. Optional Langfuse traces per turn.

### Prompt versioning (LLMOps)
Every save is a new immutable version. View the version timeline, **diff** any
two versions, and **activate / rollback** to any version.

### Tickets — autonomous Claude agent
A Jira-like board (`Open → Approved → In Progress → In Review → Done`). Raise a
ticket describing the work; when you **Approve** it, a background worker drives
the **Claude Agent SDK** to do the work in an **isolated, throwaway clone** of a
target repo. The produced **git diff + summary** land on the ticket (status
`Review`) for a human to inspect — **never auto-merged**. Live agent output
streams into the ticket's run detail.

The agent runs directly on the host (no extra container). Prerequisites for
real execution:

```bash
pip install claude-agent-sdk            # already in requirements.txt
npm i -g @anthropic-ai/claude-code      # Node 18+; the Python SDK drives this CLI
# set ANTHROPIC_API_KEY in backend/.env (see .env.example)
```

Run the board:

```bash
cd backend
python manage.py migrate
python manage.py seed_tickets           # optional demo tickets
python manage.py runserver              # terminal A
python manage.py run_ticket_worker      # terminal B — claims approved runs
```

**Without `ANTHROPIC_API_KEY` the board still works** — runs simply end `Failed`
with a clear message (consistent with the MinIO/Langfuse fallback philosophy).
Guardrails: human approval gate, sandbox isolation, `TICKET_MAX_TURNS` +
`TICKET_RUN_TIMEOUT` bounds, and no auto-merge.

---

## API Endpoints (all DB-backed unless noted)

```
POST   /api/auth/login/                                  POST /api/auth/refresh/
GET    /api/knowledge/                                   POST /api/knowledge/documents/
GET    /api/knowledge/documents/<id>/versions/           GET  /api/knowledge/documents/<id>/download/
DELETE /api/knowledge/documents/<id>/                    POST /api/knowledge/retrieve/
GET    /api/prompts/                                     POST /api/prompts/
GET    /api/prompts/<name>/                              POST /api/prompts/<name>/versions/
POST   /api/prompts/<name>/activate/                     GET  /api/prompts/<name>/diff/
POST   /api/playground/chat/                             GET/POST /api/playground/conversations/
GET/PUT/DELETE /api/playground/conversations/<id>/
GET/POST /api/datasets/                                  GET/PUT/DELETE /api/datasets/<id>/
POST   /api/datasets/<id>/records/                       PUT/DELETE /api/datasets/<id>/records/<rec>/
POST   /api/datasets/<id>/snapshot/                      POST /api/datasets/<id>/collect/
GET/POST /api/tickets/                                   GET/PUT/DELETE /api/tickets/<id>/
POST   /api/tickets/<id>/approve/                        POST /api/tickets/<id>/cancel/
POST   /api/tickets/<id>/comments/                       POST /api/tickets/<id>/runs/
GET    /api/tickets/<id>/runs/<run_id>/                  # polled for live log + diff
# Illustrative (mock JSON): /dashboard /projects /models /users /services
# /monitoring /settings /traces /guardrails /assistants /automation /llmops ...
```

---

## Project Layout

```
ai-portal/
├── docker-compose.yml        # v1 stack: frontend (nginx) + backend (gunicorn) + optional minio
├── VERSION                   # 1.0.0
├── backend/
│   ├── Dockerfile            # gunicorn; auto-migrate + seed on boot
│   ├── .env.example          # optional MinIO + Langfuse config
│   ├── requirements.txt
│   ├── config/               # settings, urls, wsgi
│   └── api/                  # models, views, storage, urls, seed_prompts cmd
└── frontend/
    ├── Dockerfile            # multi-stage: vite build → nginx
    ├── nginx.conf            # SPA + reverse-proxy /api and /media
    └── src/                  # pages, components, lib/api.js
```

---

## Deferred / Future

Embeddings-based semantic RAG (lexical scorer is pluggable), real auth (login is
mock), and commercial/Ollama LLM wiring. Dataset versioning uses immutable JSON
snapshots; DVC/LakeFS could layer on later.
