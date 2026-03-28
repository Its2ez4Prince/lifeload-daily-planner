"use client";
import Link from "next/link";
import { useAppStore } from "@/lib/store";
import ChatThread from "@/components/ChatThread";
import { ArrowLeft } from "lucide-react";

export default function ChatPage() {
  const { energy, pantry, tasks, meetings } = useAppStore();

  // Build a context summary from the Zustand state so the assistant
  // knows about the user's current inputs even on the chat screen.
  const contextSummary = [
    `energy: ${energy}`,
    pantry.length > 0 ? `pantry: ${pantry.join(", ")}` : "",
    tasks.length > 0 ? `tasks: ${tasks.join(", ")}` : "",
    meetings.length > 0
      ? `schedule: ${meetings.map((m) => m.label).join("; ")}`
      : "",
  ]
    .filter(Boolean)
    .join(". ");

  return (
    <div className="min-h-screen bg-brandDark flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/20 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors group"
            >
              <ArrowLeft className="w-5 h-5 text-gray-400 group-hover:text-white transition-colors" />
            </Link>
            <div>
              <h1 className="font-serif italic text-lg font-medium text-white tracking-wide">
                Lifeload
              </h1>
              <p className="text-xs text-brandTextGray">AI Assistant</p>
            </div>
          </div>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 md:px-6 relative h-[calc(100vh-64px)] overflow-hidden">
        <ChatThread userId="user-1" contextSummary={contextSummary} />
      </main>
    </div>
  );
}
