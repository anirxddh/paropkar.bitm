"use client";

import { useActionState } from "react";
import { saveProfile, type WelcomeState } from "@/app/welcome/actions";

const campuses = ["Mesra", "Deoghar", "Jaipur", "Noida", "Patna"];
const branches = [
  { id: "cse", label: "CSE" },
  { id: "ece", label: "ECE" },
  { id: "eee", label: "EEE" },
  { id: "mech", label: "MECH" },
  { id: "other", label: "Other" },
];

const field =
  "w-full rounded-lg border border-line bg-ink-2 px-4 py-3 text-small text-paper focus:border-marigold focus:outline-none";

export function WelcomeForm({ defaultName, next }: { defaultName: string; next: string }) {
  const [state, action, pending] = useActionState<WelcomeState, FormData>(saveProfile, {});
  const year = new Date().getFullYear();
  const batches = Array.from({ length: 8 }, (_, i) => year - i);

  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="next" value={next} />

      <label className="grid gap-2 text-small text-ink-soft">
        Name
        <input name="name" required maxLength={80} defaultValue={defaultName} autoComplete="name" className={field} />
      </label>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-small text-ink-soft">Campus</legend>
        <div className="flex flex-wrap gap-2">
          {campuses.map((c) => (
            <label key={c} className="cursor-pointer">
              <input type="radio" name="campus" value={c.toLowerCase()} required className="peer sr-only" />
              <span className="block rounded-lg border border-line px-4 py-2 text-small transition peer-checked:border-marigold peer-checked:bg-marigold peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-marigold">
                {c}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-small text-ink-soft">Branch</legend>
        <div className="flex flex-wrap gap-2">
          {branches.map((b) => (
            <label key={b.id} className="cursor-pointer">
              <input type="radio" name="branch" value={b.id} required className="peer sr-only" />
              <span className="block rounded-lg border border-line px-4 py-2 font-mono text-small transition peer-checked:border-marigold peer-checked:bg-marigold peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-marigold">
                {b.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="grid gap-2 text-small text-ink-soft">
        Batch (year you joined)
        <select name="batch_year" required defaultValue="" className={field}>
          <option value="" disabled>
            Select
          </option>
          {batches.map((y) => (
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

      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-lg bg-marigold px-5 py-3.5 font-mono text-small font-semibold text-ink transition hover:bg-marigold-hover disabled:opacity-60"
      >
        {pending ? "Saving…" : "Done"}
      </button>
    </form>
  );
}
