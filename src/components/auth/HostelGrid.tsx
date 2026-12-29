"use client";

import { OFF_CAMPUS, hostelsAt } from "@/lib/campus";

const button =
  "flex h-full min-h-13 items-center justify-center rounded-[10px] border border-line bg-ink-2 px-2 py-3 text-center text-small font-semibold transition hover:border-paper/30 peer-checked:border-marigold peer-checked:bg-marigold peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-marigold";

/** Hostels as big buttons. The list itself lives in src/lib/campus.ts. */
export function HostelGrid({ campus, value, onChange }: { campus: string; value: string; onChange: (id: string) => void }) {
  const hostels = hostelsAt(campus);
  // Long lists (Mesra) use narrower buttons, so they fit without much scrolling.
  const long = hostels.length > 6;
  // "Off campus" takes its own row when it would otherwise leave a gap.
  const ownRow = long || hostels.length % 2 === 1;

  return (
    <div className={`grid gap-2 ${long ? "grid-cols-3 sm:grid-cols-4" : "grid-cols-2"}`}>
      {hostels.map((h) => (
        <label key={h.id} className={`cursor-pointer ${ownRow && h.id === OFF_CAMPUS ? "col-span-full mt-2" : ""}`}>
          <input
            type="radio"
            name="hostel"
            value={h.id}
            required
            checked={value === h.id}
            onChange={() => onChange(h.id)}
            className="peer sr-only"
          />
          <span className={button}>{h.label}</span>
        </label>
      ))}
    </div>
  );
}
