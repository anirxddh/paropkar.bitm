"use client";

import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { field, label, pillRadio, primary, secondary } from "@/components/ui/styles";
import { clock, DAYS, EARLIEST, fromField, LATEST, SHORTEST, toField, type Slotted } from "@/lib/timetable";

export type ClassInput = { subject: string; days: number[]; start: number; end: number; room?: string };

const OTHER = "\u0000other";

/** Adds a class, or changes one when `editing` is given. */
export function ClassForm({
  subjects,
  slot,
  editing,
  onSave,
  onRemove,
  onClose,
}: {
  /** This semester's subjects, offered first. */
  subjects: string[];
  /** Filled in when a slot was picked in the grid. */
  slot?: Slotted;
  editing?: { subject: string; room?: string };
  /** Returns what's wrong, or null once it's saved. */
  onSave: (c: ClassInput) => string | null;
  onRemove?: () => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState(editing?.subject ?? (subjects.length ? "" : OTHER));
  const [name, setName] = useState("");
  const [days, setDays] = useState<number[]>(slot ? [slot.day] : []);
  const [start, setStart] = useState(toField(slot?.start ?? 9 * 60));
  const [end, setEnd] = useState(toField(slot?.end ?? 10 * 60));
  const [error, setError] = useState<string | null>(null);

  // Moving the start keeps the length.
  function changeStart(v: string) {
    const length = fromField(end) - fromField(start);
    const next = fromField(v);
    if (next && length > 0) setEnd(toField(Math.min(LATEST, next + length)));
    setStart(v);
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const subject = (picked === OTHER ? name : picked).trim().replace(/\s+/g, " ");
    const room = String(new FormData(e.currentTarget).get("room") ?? "").trim();
    const from = fromField(start);
    const to = fromField(end);
    if (!subject) return setError("Pick a subject.");
    if (!days.length) return setError("Pick at least one day.");
    if (!(from >= EARLIEST && to <= LATEST)) return setError(`Classes can be from ${clock(EARLIEST)} to ${clock(LATEST)}.`);
    if (to - from < SHORTEST) return setError("It has to end after it starts, and last at least 20 minutes.");
    setError(onSave({ subject, days, start: from, end: to, room: room || undefined }));
  }

  return (
    <Sheet title={editing ? "Edit class" : "Add a class"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <fieldset className="min-w-0">
          <legend className={`${label} mb-2`}>Subject</legend>
          {subjects.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {[...subjects, OTHER].map((s) => (
                <label key={s} className="max-w-full">
                  <input type="radio" name="subject" checked={picked === s} onChange={() => setPicked(s)} className="peer sr-only" />
                  <span className={pillRadio}>{s === OTHER ? "Something else" : s}</span>
                </label>
              ))}
            </div>
          )}
          {picked === OTHER && (
            <input
              aria-label="Subject name"
              autoFocus={subjects.length > 0}
              autoComplete="off"
              maxLength={80}
              placeholder="Subject name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`${field} ${subjects.length ? "mt-3" : ""}`}
            />
          )}
        </fieldset>

        <fieldset>
          <legend className={`${label} mb-2`}>{editing ? "Day" : "Days"}</legend>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((text, i) => {
              const day = i + 1;
              const on = days.includes(day);
              return (
                <label key={text}>
                  <input
                    // A new class can be on many days. An existing one is on a single day.
                    type={editing ? "radio" : "checkbox"}
                    name="day"
                    checked={on}
                    onChange={() => setDays(editing ? [day] : on ? days.filter((d) => d !== day) : [...days, day])}
                    className="peer sr-only"
                  />
                  <span className={pillRadio}>{text}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <label className="grid min-w-0 gap-2">
            <span className={label}>Starts</span>
            <input type="time" required value={start} onChange={(e) => changeStart(e.target.value)} className={`${field} min-w-0 [color-scheme:dark]`} />
          </label>
          <label className="grid min-w-0 gap-2">
            <span className={label}>Ends</span>
            <input type="time" required value={end} onChange={(e) => setEnd(e.target.value)} className={`${field} min-w-0 [color-scheme:dark]`} />
          </label>
        </div>

        <label className="grid gap-2">
          <span className={label}>Room (optional)</span>
          <input name="room" maxLength={40} autoComplete="off" defaultValue={editing?.room} className={field} />
        </label>

        {error && (
          <p role="alert" className="text-small text-marigold">
            {error}
          </p>
        )}
        <div className="grid gap-3">
          <button type="submit" className={primary}>
            {editing ? "Save changes" : "Add to timetable"}
          </button>
          {onRemove && (
            <button type="button" onClick={onRemove} className={secondary}>
              Remove from timetable
            </button>
          )}
        </div>
      </form>
    </Sheet>
  );
}
