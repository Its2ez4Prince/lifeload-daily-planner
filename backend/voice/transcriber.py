"""
voice/transcriber.py

Transcribes audio using openai-whisper running locally.
No API key. No cloud. Works on CPU (slow but functional).
GPU (CUDA/Metal) makes it near-instant.

Model sizes vs speed:
  tiny   — fastest, lower accuracy, good for short commands
  base   — good balance for kitchen commands
  small  — better accuracy, still fast on M-series Mac
  medium — highest accuracy, slower on CPU

For LifeLoad MVP: "base" is the right default.
User is giving short, clear commands — not dictating paragraphs.
"""
import os
import tempfile
from pathlib import Path

# openai-whisper is the official Whisper implementation
# pip install openai-whisper
import whisper

_model: whisper.Whisper | None = None
MODEL_SIZE = os.environ.get("WHISPER_MODEL", "base")


def _get_model() -> whisper.Whisper:
    """Lazy-load the model — only loads once, stays in memory."""
    global _model
    if _model is None:
        # device="cpu" works everywhere
        # device="cuda" or device="mps" for GPU acceleration
        device = os.environ.get("WHISPER_DEVICE", "cpu")
        _model = whisper.load_model(MODEL_SIZE, device=device)
    return _model


def transcribe_audio(audio_bytes: bytes, language: str = "en") -> str:
    """
    Transcribe raw audio bytes to text.

    audio_bytes: raw audio data (webm, mp4, wav, ogg all work)
    language: hint for Whisper — "en", "hi", "ta" etc.
               Pass None to auto-detect (slightly slower).

    Returns the transcribed text, stripped and lowercased for easier parsing.
    """
    model = _get_model()

    # Write to a temp file — Whisper needs a file path
    with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as tmp:
        tmp.write(audio_bytes)
        tmp_path = tmp.name

    try:
        result = model.transcribe(
            tmp_path,
            language=language if language != "auto" else None,
            fp16=False,  # disable fp16 on CPU for compatibility
        )
        text = result.get("text", "").strip()
        return text
    finally:
        Path(tmp_path).unlink(missing_ok=True)
