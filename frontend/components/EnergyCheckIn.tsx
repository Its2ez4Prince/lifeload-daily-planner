"use client";
import { EnergyLevel } from "@/lib/api";
import { motion } from "framer-motion";

interface Props {
  value: EnergyLevel;
  onChange: (v: EnergyLevel) => void;
}

const OPTIONS: { value: EnergyLevel; label: string; desc: string }[] = [
  { value: "high", label: "High", desc: "Sharp, ready to go" },
  { value: "medium", label: "Medium", desc: "Getting through it" },
  { value: "low", label: "Low", desc: "Running on empty" },
];

export default function EnergyCheckIn({ value, onChange }: Props) {
  return (
    <div className="flex gap-3">
      {OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`relative flex-1 p-3 rounded-xl border transition-colors duration-200 text-left ${active
                ? "border-brandOrange bg-brandOrange/10"
                : "border-white/10 bg-brandGray/50 hover:bg-brandGray"
              }`}
          >
            {active && (
              <motion.div
                layoutId="active-energy"
                className="absolute inset-0 rounded-xl border-2 border-brandOrange"
                initial={false}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
            )}
            <div className={`text-sm font-medium ${active ? "text-brandOrange" : "text-white"}`}>
              {opt.label}
            </div>
            <div className={`text-xs mt-1 ${active ? "text-brandOrange/80" : "text-brandTextGray"}`}>
              {opt.desc}
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
