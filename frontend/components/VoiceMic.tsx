"use client";
// components/VoiceMic.tsx
// Hold-to-speak voice input. No install needed — uses browser MediaRecorder API.
// Sends audio to /voice, plays spoken reply via browser TTS.

import { useState, useRef, useCallback } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface VoiceResult {
  spoken_reply: string;
  action_type: string;
  transcript: string;
  changes: Record<string, unknown>;
}

interface Props {
  userId: string;
  onUpdate?: (result: VoiceResult) => void;  // called after pantry/task changes
  language?: string;                          // "en", "hi", "ta" etc.
}

type MicState = "idle" | "recording" | "processing" | "done" | "error";

export default function VoiceMic({ userId, onUpdate, language = "en" }: Props) {
  const [state, setState] = useState<MicState>("idle");
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const mediaRef  = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = useCallback(async () => {
    if (state !== "idle" && state !== "done" && state !== "error") return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      chunksRef.current = [];
      recorder.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.start(100);
      mediaRef.current = recorder;
      setState("recording");
    } catch {
      setState("error");
      setReply("Microphone access denied.");
    }
  }, [state]);

  const stopRecording = useCallback(async () => {
    if (state !== "recording" || !mediaRef.current) return;
    setState("processing");

    mediaRef.current.stop();
    mediaRef.current.stream.getTracks().forEach(t => t.stop());

    // Wait for final ondataavailable
    await new Promise(r => setTimeout(r, 200));

    const blob = new Blob(chunksRef.current, { type: "audio/webm" });
    const form = new FormData();
    form.append("audio", blob, "voice.webm");
    form.append("user_id", userId);
    form.append("language", language);

    try {
      const res = await fetch(`${API}/voice`, { method: "POST", body: form });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data: VoiceResult = await res.json();

      setTranscript(data.transcript);
      setReply(data.spoken_reply);
      setState("done");

      // Speak the reply using browser TTS
      if (data.spoken_reply && "speechSynthesis" in window) {
        const utt = new SpeechSynthesisUtterance(data.spoken_reply);
        utt.rate = 1.0;
        utt.pitch = 1.0;
        window.speechSynthesis.speak(utt);
      }

      onUpdate?.(data);

      // Auto-reset after 4 seconds
      setTimeout(() => { setState("idle"); setTranscript(""); setReply(""); }, 4000);

    } catch (e) {
      setState("error");
      setReply("Something went wrong. Try again.");
      setTimeout(() => setState("idle"), 3000);
    }
  }, [state, userId, language, onUpdate]);

  const isRecording = state === "recording";
  const isProcessing = state === "processing";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>

      {/* Mic button */}
      <button
        onMouseDown={startRecording}
        onMouseUp={stopRecording}
        onTouchStart={startRecording}
        onTouchEnd={stopRecording}
        disabled={isProcessing}
        style={{
          width: 56, height: 56,
          borderRadius: "50%",
          border: `1.5px solid ${isRecording ? "var(--color-border-danger)" : "var(--color-border-secondary)"}`,
          background: isRecording ? "var(--color-background-danger)" : "var(--color-background-secondary)",
          cursor: isProcessing ? "default" : "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "all 0.15s ease",
          opacity: isProcessing ? 0.5 : 1,
        }}
        aria-label={isRecording ? "Release to send" : "Hold to speak"}
      >
        {/* Mic SVG icon */}
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke={isRecording ? "var(--color-text-danger)" : "var(--color-text-secondary)"}
          strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="2" width="6" height="11" rx="3"/>
          <path d="M5 10a7 7 0 0 0 14 0"/>
          <line x1="12" y1="19" x2="12" y2="22"/>
          <line x1="9"  y1="22" x2="15" y2="22"/>
        </svg>
      </button>

      {/* Status label */}
      <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", textAlign: "center", minHeight: 16 }}>
        {state === "idle"       && "Hold to speak"}
        {state === "recording"  && "Listening…"}
        {state === "processing" && "Processing…"}
        {state === "error"      && reply}
      </div>

      {/* Transcript + reply */}
      {(transcript || reply) && state === "done" && (
        <div style={{
          width: "100%", padding: "10px 12px", borderRadius: 8,
          background: "var(--color-background-secondary)",
          border: "0.5px solid var(--color-border-tertiary)",
          fontSize: 12,
        }}>
          {transcript && (
            <div style={{ color: "var(--color-text-tertiary)", marginBottom: 4 }}>
              "{transcript}"
            </div>
          )}
          {reply && (
            <div style={{ color: "var(--color-text-primary)", fontWeight: 500 }}>
              {reply}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
