# LifeLoad MVP

LifeLoad is a local-first AI personal assistant that helps you plan your day across **energy, meals, groceries, and tasks**.

It takes your context (schedule, pantry, tasks, energy) and generates a practical **Today Card** with:
- a dinner suggestion
- a grocery list (what to buy vs what you already have)
- prioritized tasks with best-time recommendations
- a system note that explains tradeoffs

## Why This Project
People carry too much planning overhead in their heads. LifeLoad reduces that mental load and turns messy daily inputs into a clear, actionable plan.

## Core Features
- **Daily planner generation** from unified user context
- **Context-aware chat** assistant with lightweight memory
- **Voice input flow** (Whisper transcription + intent parsing + action execution)
- **Corrections memory** so the assistant can learn preferences over time
- **Modern frontend UI** built with Next.js + Tailwind + Framer Motion
- **Local inference support** using Ollama (`mistral` by default)

## Tech Stack
- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, Zustand
- **Backend:** FastAPI, SQLModel, Pydantic, LangChain
- **LLM Runtime:** Ollama (`mistral`)
- **Voice:** openai-whisper (local)
- **Data:** SQLite
- **Orchestration:** Docker Compose

## Project Structure
```text
lifeload-mvp/
├── frontend/              # Next.js app
├── backend/               # FastAPI app, chains, voice pipeline
├── user_data/             # local user memory snapshots
├── docker-compose.yml     # backend + ollama services
└── lifeload.db            # local sqlite db (runtime artifact)
```

## Quick Start (Docker)
### 1. Clone and enter project
```bash
git clone <your-repo-url>
cd lifeload-mvp
```

### 2. Frontend environment
```bash
cp frontend/env.local.example frontend/.env.local
```

### 3. Start backend + Ollama
```bash
docker compose up --build
```
This launches:
- Backend at `http://localhost:8000`
- Ollama at `http://localhost:11434`

### 4. Start frontend
In another terminal:
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:3000`.

## Local Development (without Docker)
### Backend
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` (default is `http://localhost:8000`).

## API Endpoints
- `GET /health` - service health check
- `POST /generate` - generate Today Card from user context
- `POST /chat` - conversational assistant response
- `POST /correction` - persist user correction feedback
- `GET /corrections/{user_id}` - fetch stored corrections
- `GET /profile/{user_id}` - get user profile summary
- `POST /voice` - transcribe + parse + execute voice action

## Product Flow
1. User enters energy, meetings, pantry, and tasks.
2. Frontend sends context to backend `/generate`.
3. Backend chains produce meal + grocery + task recommendations.
4. System returns a unified Today Card.
5. User can continue with chat or voice commands.

## Roadmap Ideas
- multi-user auth + cloud sync
- richer memory personalization
- recurring routines and weekly planning
- analytics for energy/task completion trends
- mobile-first PWA mode

## Deployment Notes
- Frontend can be deployed on Vercel.
- Backend can be deployed on Railway/Render/Fly.
- Update `NEXT_PUBLIC_API_URL` to your deployed backend URL.

## Contributing
PRs and feedback are welcome. Keep changes focused, documented, and tested.

## License
MIT (or your preferred license).
