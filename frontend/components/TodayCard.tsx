"use client";
import { useState } from "react";
import { TodayCard as TodayCardType, api } from "@/lib/api";
import { motion } from "framer-motion";
import { Check, Info, Clock, Edit2, X } from "lucide-react";

interface Props {
  card: TodayCardType;
  userId: string;
  onCorrection?: () => void;
}

function Badge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`text-[11px] px-2.5 py-1 rounded-full font-medium inline-flex items-center gap-1 ${className}`}>
      {children}
    </span>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <div className="text-[11px] font-semibold text-brandTextGray mb-3 tracking-wider uppercase flex items-center gap-2">
        {title}
      </div>
      {children}
    </div>
  );
}

export default function TodayCardView({ card, userId, onCorrection }: Props) {
  const [correcting, setCorrecting] = useState<string | null>(null);
  const [correctionText, setCorrectionText] = useState("");
  const [saving, setSaving] = useState(false);

  async function submitCorrection(domain: string, original: string) {
    if (!correctionText.trim()) return;
    setSaving(true);
    await api.correction(userId, domain, original, correctionText.trim());
    setSaving(false);
    setCorrecting(null);
    setCorrectionText("");
    onCorrection?.();
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-6 md:p-8 relative overflow-hidden group"
    >
      {/* Decorative gradient blur */}
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-brandOrange/10 rounded-full blur-3xl group-hover:bg-brandOrange/20 transition-all duration-700 pointer-events-none" />

      {saving ? (
        <div className="animate-pulse space-y-6">
          <div className="h-16 bg-brandGray/40 rounded-xl w-full border border-white/5"></div>
          <div className="space-y-4">
            <div className="h-4 bg-brandGray/40 rounded-md w-1/4"></div>
            <div className="h-20 bg-brandGray/40 rounded-xl w-full"></div>
            <div className="h-20 bg-brandGray/40 rounded-xl w-full"></div>
            <div className="h-12 bg-brandGray/40 rounded-xl w-3/4"></div>
          </div>
        </div>
      ) : (
        <>
          {/* System note */}
          <div className="text-sm text-brandTextGray mb-6 p-3.5 bg-brandGray/40 backdrop-blur-sm rounded-xl border-l-2 border-brandOrange flex items-start gap-3">
            <Info className="w-5 h-5 text-brandOrange shrink-0 mt-0.5" />
            <p className="leading-relaxed">{card.system_note}</p>
          </div>

          {/* Dinner */}
          <Section title="Tonight's Dinner">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="text-base font-medium text-white mb-1.5 font-serif">{card.dinner.meal}</div>
                <div className="text-sm text-brandTextGray mb-3 leading-relaxed">{card.dinner.why}</div>
                <Badge className="bg-white/5 text-gray-300 border border-white/10">
                  <Clock className="w-3 h-3" /> {card.dinner.cook_time_minutes} min
                </Badge>
              </div>
              <button
                onClick={() => setCorrecting(correcting === "meal" ? null : "meal")}
                className="text-xs text-brandTextGray hover:text-white transition-colors p-2 hover:bg-white/5 rounded-lg flex items-center gap-1.5"
              >
                {correcting === "meal" ? <X className="w-3 h-3" /> : <Edit2 className="w-3 h-3" />}
                {correcting === "meal" ? "Cancel" : "Change"}
              </button>
            </div>

            {correcting === "meal" && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                className="mt-4 flex gap-2 overflow-hidden"
              >
                <input
                  placeholder="What would work better?"
                  value={correctionText}
                  onChange={e => setCorrectionText(e.target.value)}
                  className="flex-1 text-sm px-3.5 py-2.5 rounded-xl border border-white/10 bg-black/40 text-white placeholder:text-gray-600 focus:outline-none focus:border-brandOrange/50 focus:ring-1 focus:ring-brandOrange/50 transition-all"
                  onKeyDown={e => e.key === "Enter" && submitCorrection("meal", card.dinner.meal)}
                />
                <button
                  onClick={() => submitCorrection("meal", card.dinner.meal)}
                  disabled={saving}
                  className="text-sm px-4 py-2.5 rounded-xl bg-brandOrange text-white font-medium hover:bg-[#E64600] disabled:opacity-50 transition-colors"
                >
                  {saving ? "Saving…" : "Save"}
                </button>
              </motion.div>
            )}
          </Section>

          {/* Tasks */}
          <Section title="Focus Tasks">
            <div className="flex flex-col gap-3">
              {card.top_tasks.map((task, i) => (
                <div key={i} className={`p-4 rounded-xl border ${i === 0
                  ? "bg-brandOrange/10 border-brandOrange/30 shadow-[0_0_15px_rgba(255,79,0,0.1)]"
                  : "bg-white/5 border-white/5"
                  }`}>
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 shrink-0 rounded-full p-1 ${i === 0 ? "bg-brandOrange/20 text-brandOrange" : "bg-white/10 text-gray-400"}`}>
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className={`text-sm font-medium mb-1 ${i === 0 ? "text-white" : "text-gray-200"}`}>
                        {task.task}
                      </div>
                      <div className="text-xs text-brandTextGray leading-relaxed">
                        <span className="text-gray-400 font-medium">{task.best_time}</span> — {task.reason}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          {/* Grocery */}
          <Section title={`Grocery List (${card.grocery_list.to_buy.length})`}>
            {card.grocery_list.to_buy.length === 0 ? (
              <div className="text-sm text-brandTextGray">You have everything — no shopping needed.</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {card.grocery_list.to_buy.map((item) => (
                  <span key={item} className="text-xs px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 text-gray-300">
                    {item}
                  </span>
                ))}
              </div>
            )}
            {card.grocery_list.already_have.length > 0 && (
              <div className="text-xs text-brandTextGray mt-4 pt-4 border-t border-white/5">
                <span className="font-medium text-gray-400">Already have:</span> {card.grocery_list.already_have.join(", ")}
              </div>
            )}
          </Section>
        </>
      )}
    </motion.div>
  );
}
