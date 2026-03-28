// lib/api.ts
// Typed API client for the LifeLoad FastAPI backend.

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export type EnergyLevel = "high" | "medium" | "low";

export interface CalendarSlot {
  time: string;
  label: string;
  load: "light" | "medium" | "heavy";
}

export interface UserContext {
  user_id: string;
  name: string;
  energy: EnergyLevel;
  calendar_slots: CalendarSlot[];
  free_cooking_time_minutes: number;
  pantry_items: string[];
  dietary_prefs: string[];
  servings: number;
  raw_tasks: string[];
  work_day_end: string;
}

export interface MealDay {
  day: string;
  meal: string;
  cook_time_minutes: number;
  ingredients: string[];
  why: string;
}

export interface GroceryList {
  to_buy: string[];
  already_have: string[];
  note?: string;
}

export interface ScoredTask {
  task: string;
  priority: number;
  best_time: string;
  reason: string;
}

export interface TodayCard {
  dinner: MealDay;
  grocery_list: GroceryList;
  top_tasks: ScoredTask[];
  system_note: string;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `API error ${res.status}`);
  }
  return res.json();
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}

export const api = {
  generate: (context: UserContext, model = "mistral") =>
    post<TodayCard>("/generate", { context, model }),

  chat: (user_id: string, message: string, context_summary = "") =>
    post<{ reply: string; user_id: string }>("/chat", {
      user_id,
      message,
      context_summary,
    }),

  correction: (user_id: string, domain: string, original: string, correction: string) =>
    post("/correction", { user_id, domain, original, correction }),

  profile: (user_id: string) =>
    get<{ name: string; dietary_prefs: string[]; learned_dislikes: string[]; corrections_summary: string[] }>(
      `/profile/${user_id}`
    ),

  voice: async (user_id: string, audioBlob: Blob) => {
    const formData = new FormData();
    formData.append("user_id", user_id);
    formData.append("audio", audioBlob, "recording.webm");

    const res = await fetch(`${BASE}/voice`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) throw new Error("Voice processing failed");
    return res.json();
  },

  health: () => get<{ status: string }>("/health"),
};
