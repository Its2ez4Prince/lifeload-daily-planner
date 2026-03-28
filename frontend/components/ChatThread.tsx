"use client";
import { useState, useRef, useEffect } from "react";
import { api } from "@/lib/api";
import { useAppStore, Message } from "@/lib/store";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Sparkles, Mic, Square } from "lucide-react";

interface Props {
  userId: string;
  contextSummary?: string;
}

export default function ChatThread({ userId, contextSummary = "" }: Props) {
  const messages = useAppStore((s) => s.messages);
  const setMessages = useAppStore((s) => s.setMessages);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading || recording) return;

    setInput("");
    const userMsg: Message = { role: "user", content: text };
    setMessages((prev: Message[]) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await api.chat(userId, text, contextSummary);
      const assistantMsg: Message = { role: "assistant", content: res.reply };
      setMessages((prev: Message[]) => [...prev, assistantMsg]);
    } catch {
      const errMsg: Message = { role: "assistant", content: "Something went wrong — is the backend running?" };
      setMessages((prev: Message[]) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  }

  function stopStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }

  async function toggleRecording() {
    if (recording) {
      mediaRecorderRef.current?.stop();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        setRecording(false);
        setLoading(true);
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });

        try {
          const res = await api.voice(userId, audioBlob);
          const userVoice: Message = { role: "user", content: "🎙️ (voice note)" };
          const assistantReply: Message = { role: "assistant", content: res.spoken_reply || "Done." };
          setMessages((prev: Message[]) => [...prev, userVoice, assistantReply]);
        } catch {
          const errMsg: Message = { role: "assistant", content: "Sorry, I couldn't process your voice note. Make sure the backend is running and faster-whisper is installed." };
          setMessages((prev: Message[]) => [...prev, errMsg]);
        } finally {
          setLoading(false);
          stopStream();
        }
      };

      recorder.start();
      setRecording(true);
    } catch {
      alert("Microphone access denied or unavailable.");
    }
  }

  return (
    <div className="flex flex-col h-full relative">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto pt-4 pb-24 px-2 space-y-6 scrollbar-hide">
        <AnimatePresence initial={false}>
          {messages.map((msg: Message, i: number) => (
            <motion.div
              key={`${i}-${msg.role}`}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-brandOrange/10 border border-brandOrange/20 flex items-center justify-center shrink-0 mr-3 mt-1">
                  <Sparkles className="w-4 h-4 text-brandOrange" />
                </div>
              )}
              <div
                className={`max-w-[85%] md:max-w-[75%] px-4 py-3 text-[15px] leading-relaxed relative ${msg.role === "user"
                    ? "bg-brandOrange text-white rounded-[20px] rounded-br-sm shadow-md"
                    : "bg-brandGray/80 backdrop-blur-md border border-white/10 text-gray-200 rounded-[20px] rounded-bl-sm"
                  }`}
              >
                {msg.content}
              </div>
            </motion.div>
          ))}
          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <div className="w-8 h-8 rounded-full bg-brandOrange/10 border border-brandOrange/20 flex items-center justify-center shrink-0 mr-3 mt-1">
                <Sparkles className="w-4 h-4 text-brandOrange" />
              </div>
              <div className="px-4 py-3 rounded-[20px] rounded-bl-sm bg-brandGray/80 backdrop-blur-md border border-white/10 flex gap-1.5 items-center">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={bottomRef} className="h-4" />
      </div>

      {/* Input */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-brandDark via-brandDark/90 to-transparent pt-12 pb-6 px-2">
        <div className="relative max-w-2xl mx-auto flex items-end gap-2 bg-brandGray/90 backdrop-blur-xl border border-white/10 rounded-[24px] p-2 shadow-2xl">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask your assistant..."
            disabled={loading || recording}
            rows={1}
            className="flex-1 bg-transparent text-white placeholder-gray-500 text-[15px] px-4 py-3 resize-none max-h-32 focus:outline-none"
            style={{ minHeight: "44px" }}
          />
          <button
            onClick={toggleRecording}
            disabled={loading && !recording}
            className={`p-3.5 rounded-full transition-all shrink-0 mb-0.5 mr-1 ${recording
                ? "bg-red-500 animate-pulse text-white shadow-[0_0_15px_rgba(239,68,68,0.5)]"
                : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
              }`}
            title={recording ? "Stop Recording" : "Record Voice Note"}
          >
            {recording ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-5 h-5" />}
          </button>
          <button
            onClick={send}
            disabled={loading || recording || !input.trim()}
            className="p-3.5 rounded-full bg-brandOrange text-white hover:bg-[#E64600] disabled:bg-white/5 disabled:text-gray-500 disabled:cursor-not-allowed transition-all shrink-0 mb-0.5 mr-0.5"
          >
            <Send className="w-5 h-5 ml-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
