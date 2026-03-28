"""
voice/executor.py

Executes a VoiceAction against the user's live state.

For pantry updates: reads the user's memory profile, updates pantry_items, saves back.
For task updates: marks tasks done in the session context.
For chat: routes to the chat chain and returns the LLM's reply.

Returns a VoiceResult with:
  - confirmation: what to speak back
  - updated_state: what changed (for frontend to re-render)
"""
from pydantic import BaseModel
from backend.voice.intent_parser import VoiceAction
from backend.memory import load_profile, save_profile, get_memory_context, get_conversation_history, append_conversation_turn
from backend.chains.chat_chain import run_chat_chain


class VoiceResult(BaseModel):
    spoken_reply: str               # text to speak back via TTS
    action_type: str
    changes: dict = {}              # what changed: {"added": ["tomatoes"], "removed": []}


def execute_voice_action(
    action: VoiceAction,
    user_id: str,
    model: str = "mistral",
) -> VoiceResult:

    if action.action_type == "pantry_update":
        return _handle_pantry(action, user_id)

    elif action.action_type == "task_update":
        return _handle_task(action, user_id)

    else:
        return _handle_chat(action, user_id, model)


# ── Handlers ──────────────────────────────────────────────────────────────────

def _handle_pantry(action: VoiceAction, user_id: str) -> VoiceResult:
    profile = load_profile(user_id)
    pantry: list[str] = profile.get("pantry_items", [])

    added = []
    removed = []

    if action.operation in ("add", ""):
        for item in action.items:
            item_clean = item.lower().strip()
            if item_clean not in [p.lower() for p in pantry]:
                pantry.append(item_clean)
                added.append(item_clean)

    elif action.operation == "remove":
        kept = []
        for p in pantry:
            if any(item.lower() in p.lower() for item in action.items):
                removed.append(p)
            else:
                kept.append(p)
        pantry = kept

    profile["pantry_items"] = pantry
    save_profile(profile, user_id=user_id)

    # Build reply
    if added and removed:
        reply = f"Added {', '.join(added)} and removed {', '.join(removed)}."
    elif added:
        reply = action.reply or f"Added {', '.join(added)} to your pantry."
    elif removed:
        reply = action.reply or f"Removed {', '.join(removed)} from your pantry."
    else:
        reply = "Pantry is already up to date."

    return VoiceResult(
        spoken_reply=reply,
        action_type="pantry_update",
        changes={"added": added, "removed": removed, "pantry": pantry},
    )


def _handle_task(action: VoiceAction, user_id: str) -> VoiceResult:
    profile = load_profile(user_id)
    completed = profile.get("completed_tasks", [])

    if action.operation == "complete" and action.items:
        for task in action.items:
            if task not in completed:
                completed.append(task)
        profile["completed_tasks"] = completed
        save_profile(profile, user_id=user_id)
        reply = action.reply or f"Marked '{action.items[0]}' as done."
    elif action.operation == "add" and action.items:
        pending = profile.get("pending_tasks", [])
        for task in action.items:
            if task not in pending:
                pending.append(task)
        profile["pending_tasks"] = pending
        save_profile(profile, user_id=user_id)
        reply = action.reply or f"Added '{action.items[0]}' to your tasks."
    else:
        reply = action.reply or "Got it."

    return VoiceResult(
        spoken_reply=reply,
        action_type="task_update",
        changes={"completed": completed},
    )


def _handle_chat(action: VoiceAction, user_id: str, model: str) -> VoiceResult:
    history = get_conversation_history(user_id)
    memory_ctx = get_memory_context(user_id)

    # Load pantry context for the chat chain
    profile = load_profile(user_id)
    pantry = profile.get("pantry_items", [])
    context_summary = f"pantry: {', '.join(pantry[:8])}" if pantry else ""

    reply = run_chat_chain(
        user_message=action.raw_text,
        conversation_history=history,
        user_context_summary=context_summary,
        memory_context=memory_ctx,
        model=model,
    )

    append_conversation_turn(user_id, "user", action.raw_text)
    append_conversation_turn(user_id, "assistant", reply)

    return VoiceResult(
        spoken_reply=reply,
        action_type="chat",
        changes={},
    )
