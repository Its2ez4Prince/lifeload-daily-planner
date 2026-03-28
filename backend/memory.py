# ConversationBufferWindowMemory + user JSON store
"""
memory.py
File-based user memory: conversation history, corrections, energy log, and profile.
All data keyed by user_id and stored under ./user_data/<user_id>/.
"""
import json
import os
from pathlib import Path
from datetime import datetime

DATA_DIR = Path("./user_data")


def _user_dir(user_id: str) -> Path:
    d = DATA_DIR / user_id
    d.mkdir(parents=True, exist_ok=True)
    return d


# ── Conversation history ──────────────────────────────────────────────

def append_conversation_turn(user_id: str, role: str, content: str) -> None:
    """Append a single turn (role='user'|'assistant') to the conversation log."""
    path = _user_dir(user_id) / "conversation.json"
    history = _load_json(path, default=[])
    history.append({
        "role": role,
        "content": content,
        "at": datetime.utcnow().isoformat(),
    })
    # Keep last 50 turns max to avoid unbounded growth
    history = history[-50:]
    _save_json(path, history)


def get_conversation_history(user_id: str) -> list[dict]:
    """Return the stored conversation turns for a user."""
    path = _user_dir(user_id) / "conversation.json"
    return _load_json(path, default=[])


# ── Corrections (learning from user feedback) ────────────────────────

def record_correction(user_id: str, domain: str, original: str, correction: str) -> None:
    """Remember a user correction so future prompts can account for it."""
    path = _user_dir(user_id) / "corrections.json"
    corrections = _load_json(path, default=[])
    corrections.append({
        "domain": domain,
        "original": original,
        "correction": correction,
        "at": datetime.utcnow().isoformat(),
    })
    _save_json(path, corrections)


# ── Energy tracking ──────────────────────────────────────────────────

def record_energy(user_id: str, weekday: str, energy: str) -> None:
    """Log the user's energy level for a given weekday."""
    path = _user_dir(user_id) / "energy_log.json"
    log = _load_json(path, default=[])
    log.append({
        "weekday": weekday,
        "energy": energy if isinstance(energy, str) else energy.value,
        "at": datetime.utcnow().isoformat(),
    })
    # Keep last 30 entries
    log = log[-30:]
    _save_json(path, log)


# ── Profile ──────────────────────────────────────────────────────────

def load_profile(user_id: str) -> dict:
    """
    Load the user profile. Returns a dict with keys:
    name, dietary_prefs, learned_dislikes, corrections_summary.
    If no profile exists yet, returns sensible defaults.
    """
    path = _user_dir(user_id) / "profile.json"
    profile = _load_json(path, default=None)
    if profile is not None:
        return profile

    # Build a minimal profile from corrections if available
    corrections = _load_json(_user_dir(user_id) / "corrections.json", default=[])
    dislikes = []
    corrections_summary = []
    for c in corrections:
        corrections_summary.append(f"{c['domain']}: changed \"{c['original']}\" → \"{c['correction']}\"")
        if "don't" in c["correction"].lower() or "hate" in c["correction"].lower():
            dislikes.append(c["original"])

    return {
        "name": "",
        "dietary_prefs": [],
        "learned_dislikes": dislikes,
        "corrections_summary": corrections_summary,
    }


def save_profile(profile: dict, user_id: str = None) -> None:
    """
    Save a user profile to disk.
    If user_id is not provided, it must be in the profile dict.
    """
    if user_id is None and "user_id" in profile:
        user_id = profile["user_id"]
    elif user_id is None:
        raise ValueError("user_id must be provided either as parameter or in profile dict")
    
    path = _user_dir(user_id) / "profile.json"
    _save_json(path, profile)


# ── Memory context for prompts ───────────────────────────────────────

def get_memory_context(user_id: str) -> str:
    """
    Build a short text block summarising what we know about the user,
    suitable to inject into LLM system prompts.
    """
    profile = load_profile(user_id)
    corrections = _load_json(_user_dir(user_id) / "corrections.json", default=[])
    energy_log = _load_json(_user_dir(user_id) / "energy_log.json", default=[])

    parts = []

    if profile.get("dietary_prefs"):
        parts.append(f"Dietary preferences: {', '.join(profile['dietary_prefs'])}")

    if profile.get("learned_dislikes"):
        parts.append(f"Dislikes (learned): {', '.join(profile['learned_dislikes'])}")

    if corrections:
        recent = corrections[-5:]  # last 5 corrections
        summary = "; ".join(
            f"{c['domain']}: \"{c['original']}\" → \"{c['correction']}\""
            for c in recent
        )
        parts.append(f"Recent corrections: {summary}")

    if energy_log:
        recent_energy = energy_log[-5:]
        summary = ", ".join(f"{e['weekday']}: {e['energy']}" for e in recent_energy)
        parts.append(f"Recent energy levels: {summary}")

    return "\n".join(parts) if parts else ""


# ── JSON helpers ─────────────────────────────────────────────────────

def _load_json(path: Path, default=None):
    if not path.exists():
        return default
    try:
        with open(path, "r") as f:
            return json.load(f)
    except (json.JSONDecodeError, IOError):
        return default


def _save_json(path: Path, data) -> None:
    with open(path, "w") as f:
        json.dump(data, f, indent=2)
