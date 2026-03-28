"use client";
import { useState, useEffect } from "react";
import { api, UserContext, TodayCard, CalendarSlot } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import EnergyCheckIn from "@/components/EnergyCheckIn";
import TodayCardView from "@/components/TodayCard";
import Link from "next/link";
import { X, Plus, Calendar, Coffee, ListTodo, Search, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const DEFAULT_USER_ID = "user-1";

// Generate time options for meeting dropdown
const TIME_OPTIONS = Array.from({ length: 34 }).map((_, i) => {
  const hour24 = Math.floor(i / 2) + 6; // Starts at 6:00 AM
  const mins = i % 2 === 0 ? "00" : "30";
  const ampm = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 > 12 ? hour24 - 12 : hour24;
  return `${hour12}:${mins} ${ampm}`;
});

function EditableTag({
  label, onRemove, onEdit
}: {
  label: string; onRemove: () => void; onEdit: (newVal: string) => void
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [val, setVal] = useState(label);

  if (isEditing) {
    return (
      <input
        autoFocus
        value={val}
        onChange={e => setVal(e.target.value)}
        onBlur={() => { setIsEditing(false); if (val.trim() && val !== label) onEdit(val.trim()); else setVal(label); }}
        onKeyDown={e => {
          if (e.key === 'Enter') { setIsEditing(false); if (val.trim() && val !== label) onEdit(val.trim()); }
          if (e.key === 'Escape') { setIsEditing(false); setVal(label); }
        }}
        className="text-xs px-3 py-1.5 rounded-lg bg-black/60 border border-brandOrange text-white outline-none w-24"
      />
    );
  }

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      onClick={() => setIsEditing(true)}
      className="text-xs px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 text-white flex items-center gap-2 group hover:bg-white/20 transition-colors cursor-text shadow-sm"
    >
      {label}
      <button onClick={(e) => { e.stopPropagation(); onRemove(); }} className="text-gray-400 hover:text-white transition-colors ml-1">
        <X className="w-3 h-3" />
      </button>
    </motion.span>
  );
}

export default function Home() {
  const {
    energy, setEnergy,
    pantry, setPantry,
    tasks, setTasks,
    meetings, setMeetings,
    servings, setServings,
    plansByDate, saveTodayPlan
  } = useAppStore();

  const [mounted, setMounted] = useState(false);
  const [pantryInput, setPantryInput] = useState("");
  const [taskInput, setTaskInput] = useState("");

  // Meeting form state
  const [meetStart, setMeetStart] = useState("10:00 AM");
  const [meetEnd, setMeetEnd] = useState("11:00 AM");
  const [meetPurpose, setMeetPurpose] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Get today's date string
  const todayKey = new Date().toISOString().split('T')[0];
  const card = plansByDate[todayKey] || null;

  useEffect(() => setMounted(true), []);
  if (!mounted) return null; // Avoid hydration mismatch

  function addPantry() {
    const val = pantryInput.trim();
    if (val && !pantry.includes(val)) setPantry([...pantry, val]);
    setPantryInput("");
  }

  function addTask() {
    const val = taskInput.trim();
    if (val && !tasks.includes(val)) setTasks([...tasks, val]);
    setTaskInput("");
  }

  function addMeeting() {
    if (!meetPurpose.trim()) return;
    const label = `${meetStart} - ${meetEnd}: ${meetPurpose.trim()}`;
    const slot: CalendarSlot = { time: `${meetStart}-${meetEnd}`, label, load: "heavy" };
    setMeetings([...meetings, slot]);
    setMeetPurpose("");
  }

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const ctx: UserContext = {
        user_id: DEFAULT_USER_ID,
        name: "you",
        energy,
        calendar_slots: meetings,
        free_cooking_time_minutes: 30,
        pantry_items: pantry,
        dietary_prefs: [],
        servings,
        raw_tasks: tasks,
        work_day_end: "6pm",
      };
      const result = await api.generate(ctx);
      saveTodayPlan(todayKey, result);
    } catch (e: any) {
      setError(e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen relative font-sans">
      <nav className="border-b border-white/10 bg-black/30 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-brandOrange text-white flex items-center justify-center font-serif italic text-lg font-bold shadow-lg shadow-brandOrange/20">L</div>
            <span className="font-serif italic text-xl tracking-wide">Lifeload</span>
          </div>
          <Link href="/chat" className="text-sm font-medium text-white hover:bg-white/10 bg-white/5 border border-white/10 px-5 py-2.5 rounded-full transition-all shadow-sm">
            Open Chat
          </Link>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="text-center mb-16">
          <h1 className="font-serif italic text-4xl md:text-5xl lg:text-6xl mb-4 tracking-tight text-white drop-shadow-sm">Less in your head.<br />More in your life.</h1>
          <p className="text-gray-300 text-lg max-w-2xl mx-auto drop-shadow-sm">Your family's personal AI assistant. Feed it your schedule, tasks, and pantry, and it will plan your perfect day.</p>
        </div>

        <div className="grid lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_480px] gap-8 md:gap-12 items-start">

          <div className="flex flex-col gap-6">

            {/* Energy */}
            <section className="glass-card p-6 space-y-4 shadow-lg border-white/10 bg-white/5">
              <div className="flex items-center gap-2 text-white">
                <Coffee className="w-5 h-5 text-brandOrange" />
                <h2 className="font-medium">How's your energy today?</h2>
              </div>
              <EnergyCheckIn value={energy} onChange={setEnergy} />
            </section>

            {/* Meetings (Updated UI) */}
            <section className="glass-card p-6 space-y-4 shadow-lg border-white/10 bg-white/5">
              <div className="flex items-center gap-2 text-white">
                <Calendar className="w-5 h-5 text-brandOrange" />
                <h2 className="font-medium">Meetings & Schedule</h2>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <select value={meetStart} onChange={e => setMeetStart(e.target.value)} className="bg-black/40 border border-white/10 rounded-xl px-3 py-3 text-sm text-white focus:border-brandOrange/50 focus:outline-none w-full sm:w-28">
                  {TIME_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <div className="flex items-center text-gray-400">to</div>
                <select value={meetEnd} onChange={e => setMeetEnd(e.target.value)} className="bg-black/40 border border-white/10 rounded-xl px-3 py-3 text-sm text-white focus:border-brandOrange/50 focus:outline-none w-full sm:w-28">
                  {TIME_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <div className="flex flex-1 gap-2">
                  <input
                    value={meetPurpose}
                    onChange={e => setMeetPurpose(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addMeeting()}
                    placeholder="Purpose (e.g. Client call)"
                    className="flex-1 text-sm px-4 py-3 rounded-xl border border-white/10 bg-black/40 text-white placeholder:text-gray-500 focus:outline-none focus:border-brandOrange/50 focus:ring-1 focus:ring-brandOrange/50 transition-all"
                  />
                  <button onClick={addMeeting} className="p-3 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl transition-all shadow-sm">
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <AnimatePresence>
                <div className="flex flex-wrap gap-2">
                  {meetings.map((m, i) => (
                    <EditableTag key={i} label={m.label}
                      onEdit={(newVal) => setMeetings(meetings.map((x, j) => i === j ? { ...x, label: newVal } : x))}
                      onRemove={() => setMeetings(meetings.filter((_, j) => j !== i))}
                    />
                  ))}
                </div>
              </AnimatePresence>
            </section>

            {/* Tasks */}
            <section className="glass-card p-6 space-y-4 shadow-lg border-white/10 bg-white/5">
              <div className="flex items-center gap-2 text-white">
                <ListTodo className="w-5 h-5 text-gray-400" />
                <h2 className="font-medium">Tasks for today</h2>
              </div>
              <div className="flex gap-2">
                <input
                  value={taskInput}
                  onChange={e => setTaskInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && addTask()}
                  placeholder="e.g. finish Q3 report"
                  className="w-full text-sm px-4 py-3 rounded-xl border border-white/10 bg-black/40 text-white placeholder:text-gray-500 focus:outline-none focus:border-brandOrange/50 transition-all"
                />
                <button onClick={addTask} className="p-3 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl transition-all shadow-sm">
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <AnimatePresence>
                <div className="flex flex-wrap gap-2">
                  {tasks.map((t, i) => (
                    <EditableTag key={i} label={t}
                      onEdit={(newVal) => setTasks(tasks.map((x, j) => i === j ? newVal : x))}
                      onRemove={() => setTasks(tasks.filter(x => x !== t))}
                    />
                  ))}
                </div>
              </AnimatePresence>
            </section>

            {/* Pantry & Details */}
            <section className="glass-card p-6 space-y-6 shadow-lg border-white/10 bg-white/5 mb-16">
              <div className="flex items-center gap-2 text-white">
                <Search className="w-5 h-5 text-gray-400" />
                <h2 className="font-medium">Pantry & Serving Size</h2>
              </div>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    value={pantryInput}
                    onChange={e => setPantryInput(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addPantry()}
                    placeholder="What's in the pantry? (e.g. rice, chicken)"
                    className="w-full text-sm px-4 py-3 rounded-xl border border-white/10 bg-black/40 text-white placeholder:text-gray-500 focus:outline-none focus:border-brandOrange/50 transition-all"
                  />
                  <button onClick={addPantry} className="p-3 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl transition-all shadow-sm">
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-2 pt-4 border-t border-white/10">
                  <span className="text-gray-300 text-sm font-medium">Servings</span>
                  <div className="flex items-center gap-3 bg-black/40 rounded-lg p-1 border border-white/10">
                    <button onClick={() => setServings(Math.max(1, servings - 1))} className="px-3 py-1 text-white hover:bg-white/10 rounded-md transition-colors">-</button>
                    <span className="min-w-[20px] text-center text-sm font-medium text-white">{servings}</span>
                    <button onClick={() => setServings(servings + 1)} className="px-3 py-1 text-white hover:bg-white/10 rounded-md transition-colors">+</button>
                  </div>
                </div>
                <AnimatePresence>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {pantry.map((item, i) => (
                      <EditableTag key={i} label={item}
                        onEdit={(newVal) => setPantry(pantry.map((x, j) => i === j ? newVal : x))}
                        onRemove={() => setPantry(pantry.filter(p => p !== item))}
                      />
                    ))}
                  </div>
                </AnimatePresence>
              </div>
            </section>

          </div>

          <div className="lg:sticky lg:top-24 flex flex-col gap-6">
            <button
              onClick={generate}
              disabled={loading}
              className="w-full py-4 px-6 rounded-2xl bg-brandOrange text-white font-medium text-lg hover:bg-[#E64600] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-brandOrange/20 hover:shadow-brandOrange/40 flex justify-center items-center gap-2 border border-brandOrange/50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating your day…
                </>
              ) : (
                card ? "Update my day →" : "Plan my day →"
              )}
            </button>

            {error && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}

            <div className="relative min-h-[400px]">
              <AnimatePresence mode="wait">
                {card ? (
                  <motion.div
                    key="card"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    <TodayCardView card={card} userId={DEFAULT_USER_ID} onCorrection={generate} />
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 border border-white/20 border-dashed rounded-2xl flex flex-col items-center justify-center p-8 text-center bg-black/20 backdrop-blur-sm"
                  >
                    <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4 border border-white/10">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brandOrange/40 to-transparent" />
                    </div>
                    <p className="max-w-[250px] leading-relaxed text-gray-300">Fill in your context and hit "Plan my day" — your unified daily plan will appear here.</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
