"""
main.py  (Sprint 2)
"""
import json
from fastapi import FastAPI, Depends, HTTPException, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlmodel import Session

from backend.models import UserContext, TodayCard
from backend.reasoner import generate_today_card
from backend.db import init_db, get_session, save_today_card, save_correction, get_corrections
from backend.memory import (
    record_correction, get_memory_context,
    append_conversation_turn, get_conversation_history, load_profile,
)
from backend.chains.chat_chain import run_chat_chain
from backend.voice.transcriber import transcribe_audio
from backend.voice.intent_parser import parse_intent
from backend.voice.executor import execute_voice_action, VoiceResult

app = FastAPI(title="LifeLoad MVP", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://*.vercel.app"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    init_db()

@app.get("/health")
def health():
    return {"status": "ok", "version": "0.2.0"}

class GenerateRequest(BaseModel):
    context: UserContext
    model: str = "mistral"

@app.post("/generate", response_model=TodayCard)
def generate(req: GenerateRequest, session: Session = Depends(get_session)):
    try:
        card = generate_today_card(req.context, model=req.model)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chain failed: {str(e)}")
    save_today_card(user_id=req.context.user_id, card_json=card.model_dump_json(), session=session)
    return card

class ChatRequest(BaseModel):
    user_id: str
    message: str
    context_summary: str = ""
    model: str = "mistral"

class ChatResponse(BaseModel):
    reply: str
    user_id: str

@app.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    history = get_conversation_history(req.user_id)
    memory_ctx = get_memory_context(req.user_id)
    try:
        reply = run_chat_chain(
            user_message=req.message,
            conversation_history=history,
            user_context_summary=req.context_summary,
            memory_context=memory_ctx,
            model=req.model,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")
    append_conversation_turn(req.user_id, "user", req.message)
    append_conversation_turn(req.user_id, "assistant", reply)
    return ChatResponse(reply=reply, user_id=req.user_id)

class CorrectionRequest(BaseModel):
    user_id: str
    domain: str
    original: str
    correction: str

@app.post("/correction", status_code=201)
def log_correction(req: CorrectionRequest, session: Session = Depends(get_session)):
    save_correction(user_id=req.user_id, domain=req.domain, original=req.original, correction=req.correction, session=session)
    record_correction(user_id=req.user_id, domain=req.domain, original=req.original, correction=req.correction)
    return {"saved": True}

@app.get("/corrections/{user_id}")
def list_corrections(user_id: str, session: Session = Depends(get_session)):
    rows = get_corrections(user_id, session)
    return [{"domain": r.domain, "original": r.original, "correction": r.correction, "at": str(r.created_at)} for r in rows]

@app.get("/profile/{user_id}")
def get_profile(user_id: str):
    profile = load_profile(user_id)
    return {
        "name": profile.get("name", ""),
        "dietary_prefs": profile.get("dietary_prefs", []),
        "learned_dislikes": profile.get("learned_dislikes", []),
        "corrections_summary": profile.get("corrections_summary", []),
    }

@app.post("/voice", response_model=VoiceResult)
async def process_voice(user_id: str = Form(...), audio: UploadFile = File(...)):
    try:
        audio_bytes = await audio.read()
        transcript = transcribe_audio(audio_bytes)
        
        # parse intent gives us VoiceAction
        action = parse_intent(transcript, model="mistral")
        
        # execute applying changes to state
        result = execute_voice_action(action, user_id=user_id, model="mistral")
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Voice processing failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
