import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { EnergyLevel, CalendarSlot, TodayCard } from './api';

export interface Message {
    role: "user" | "assistant";
    content: string;
}

export interface AppState {
    energy: EnergyLevel;
    pantry: string[];
    tasks: string[];
    meetings: CalendarSlot[];
    servings: number;
    plansByDate: Record<string, TodayCard>;
    messages: Message[];

    setEnergy: (energy: EnergyLevel) => void;
    setPantry: (pantry: string[]) => void;
    setTasks: (tasks: string[]) => void;
    setMeetings: (meetings: CalendarSlot[]) => void;
    setServings: (servings: number) => void;
    saveTodayPlan: (dateKey: string, card: TodayCard) => void;
    setMessages: (updater: Message[] | ((prev: Message[]) => Message[])) => void;
}

export const useAppStore = create<AppState>()(
    persist(
        (set) => ({
            energy: 'medium',
            pantry: ['pasta', 'olive oil', 'garlic', 'eggs', 'onions'],
            tasks: [],
            meetings: [],
            servings: 2,
            plansByDate: {},
            messages: [
                { role: "assistant", content: "Hi — what's on your mind? I can help with dinner tonight, your grocery list, or figuring out what to tackle first at work." },
            ],

            setEnergy: (energy) => set({ energy }),
            setPantry: (pantry) => set({ pantry }),
            setTasks: (tasks) => set({ tasks }),
            setMeetings: (meetings) => set({ meetings }),
            setServings: (servings) => set({ servings }),
            saveTodayPlan: (dateKey, card) =>
                set((state) => ({
                    plansByDate: { ...state.plansByDate, [dateKey]: card },
                })),
            setMessages: (updater) =>
                set((state) => ({
                    messages: typeof updater === 'function' ? updater(state.messages) : updater,
                })),
        }),
        {
            name: 'lifeload-storage', // name of item in the storage (must be unique)
        }
    )
);
