# LifeLoad MVP

LifeLoad is a local-first AI personal assistant that helps you plan your day across **energy, meals, groceries, and tasks**.

It takes your context (schedule, pantry, tasks, energy) and generates a practical **Today Card** with:
- a dinner suggestion
- a grocery list (what to buy vs what you already have)
- prioritized tasks with best-time recommendations
- a system note that explains tradeoffs

## Why This Project
People especially women carry too much planning overhead balancing the life between work and personal daily routines in their heads. LifeLoad reduces that mental load and turns messy daily inputs into a clear, actionable plan.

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

## Future pipeline
- To integrate twilio for whatsapp message notification on the plan for the day
- Whatsapp communication with lifeload agent regarding correction on the daily rotine created.
- Integration with grocery Apps like blinkit and swiggy instamart for automated cart creation according to the grocery items needed to prepare food
- Integration to teams and slack to fetch daily work planned (meetings, calls) to calculate an eefort of energy left.
  
## Contributing
PRs and feedback are welcome. Keep changes focused, documented, and tested.

## License
MIT (or your preferred license).
