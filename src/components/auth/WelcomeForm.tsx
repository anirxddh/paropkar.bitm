"use client";

import { ArrowRight } from "lucide-react";
import { useActionState, useState } from "react";
import { saveProfile, type WelcomeState } from "@/app/welcome/actions";
import { field, label, pillRadio, primary } from "@/components/ui/styles";
import { BRANCHES, hostelsAt, joiningYears } from "@/lib/campus";
import { CAMPUSES } from "@/lib/resources";
import { HostelGrid } from "./HostelGrid";

export function WelcomeForm({ defaultName, next }: { defaultName: string; next: string }) {
  const [state, action, pending] = useActionState<WelcomeState, FormData>(saveProfile, {});
  // Held here because React clears a form after its action, even on an error.
  const [name, setName] = useState(defaultName);
  const [campus, setCampus] = useState("");
  const [hostel, setHostel] = useState("");
  const [branch, setBranch] = useState("");
  const [year, setYear] = useState("");

  return (
    <form action={action} className="grid gap-8">
      <input type="hidden" name="next" value={next} />

      <label className="grid gap-2">
        <span className={label}>Name</span>
        <input
          name="name"
          required
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          className={field}
        />
      </label>

      <fieldset>
        <legend className="mb-3 text-small font-semibold">Campus</legend>
        <div className="flex flex-wrap gap-2">
          {CAMPUSES.map((c) => (
            <label key={c.id}>
              <input
                type="radio"
                name="campus"
                value={c.id}
                required
                checked={campus === c.id}
                onChange={() => {
                  setCampus(c.id);
                  setHostel("");
                }}
                className="peer sr-only"
              />
              <span className={pillRadio}>{c.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {hostelsAt(campus).length > 0 && (
        <fieldset>
          <legend className="mb-3 text-small font-semibold">Hostel</legend>
          <HostelGrid campus={campus} value={hostel} onChange={setHostel} />
          <p className="mt-3 text-small text-ink-soft">This will pick your mess menu. Only you can see it.</p>
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-3 text-small font-semibold">Branch</legend>
        <div className="flex flex-wrap gap-2">
          {BRANCHES.map((b) => (
            <label key={b.id}>
              <input
                type="radio"
                name="branch"
                value={b.id}
                required
                checked={branch === b.id}
                onChange={() => setBranch(b.id)}
                className="peer sr-only"
              />
              <span className={pillRadio}>{b.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="grid gap-2">
        <span className={label}>Year you joined</span>
        <select name="batch_year" required value={year} onChange={(e) => setYear(e.target.value)} className={field}>
          <option value="" disabled>
            Select
          </option>
          {joiningYears().map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </label>

      {state.error && (
        <p role="alert" className="text-small text-marigold">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className={primary}>
        {pending ? "Saving…" : next === "/" ? "Open my home page" : "Save and carry on"} <ArrowRight size={16} aria-hidden />
      </button>
    </form>
  );
}
