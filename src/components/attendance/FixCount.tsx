"use client";

import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { field, label, primary } from "@/components/ui/styles";
import { advice, standing, TARGET, type Count, type Subject } from "@/lib/attendance";

const MOST = 300;

/** Types in a subject's count by hand. Later marks are added on top of it. */
export function FixCount({ subject, onSave, onClose }: { subject: Subject; onSave: (c: Count) => void; onClose: () => void }) {
  const [attended, setAttended] = useState(String(subject.attended));
  const [held, setHeld] = useState(String(subject.held));
  const count = { attended: Number(attended), held: Number(held) };

  let problem: string | null = null;
  if (!/^\d+$/.test(attended) || !/^\d+$/.test(held)) problem = "Type both numbers.";
  else if (count.attended > count.held) problem = "Attended can’t be more than held.";
  else if (count.held > MOST) problem = `Held can be up to ${MOST}.`;
  const s = problem ? null : standing(count);

  return (
    <Sheet title={subject.name} sub="Fix the count, for example after joining mid-semester" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!problem) onSave(count);
        }}
        className="grid gap-5"
      >
        <div className="grid grid-cols-2 gap-3">
          <NumberField text="Attended" value={attended} onChange={setAttended} />
          <NumberField text="Held so far" value={held} onChange={setHeld} />
        </div>
        <p aria-live="polite" className="flex items-center gap-3 rounded-xl bg-ink p-4 text-small">
          {s && <span className={`font-mono font-semibold ${s.below ? "text-marigold" : "text-jade"}`}>{s.percent}%</span>}
          <span className={problem ? "text-marigold" : ""}>
            {problem ?? (s ? `${advice(s)}${s.below ? ` to reach ${TARGET}%` : ""}` : "No classes counted yet")}
          </span>
        </p>
        <button type="submit" disabled={Boolean(problem)} className={primary}>
          Save
        </button>
      </form>
    </Sheet>
  );
}

function NumberField({ text, value, onChange }: { text: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="grid min-w-0 gap-2">
      <span className={label}>{text}</span>
      <input
        inputMode="numeric"
        autoComplete="off"
        maxLength={3}
        value={value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => onChange(e.target.value.trim())}
        className={field}
      />
    </label>
  );
}
