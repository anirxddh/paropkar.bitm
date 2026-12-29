"use client";

import { Pencil } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { changeDate, undoChange } from "@/app/semester/actions";
import { notify } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { field, label, pillRadio, primary, secondary } from "@/components/ui/styles";
import { CHANGE_KINDS, type ChangeKind, type TimelineDate } from "@/lib/dates";
import { campusLabel } from "@/lib/resources";
import { useMe } from "@/lib/supabase/use-me";

export function UpdateDates({ dates }: { dates: TimelineDate[] }) {
  const me = useMe();
  const [open, setOpen] = useState(false);
  const content = (
    <>
      Update the dates <Pencil size={16} aria-hidden />
    </>
  );

  if (me === null || (me && me.profile === null))
    return (
      <Link href={`${me ? "/welcome" : "/signin"}?next=%2Fsemester`} className={secondary}>
        {content}
      </Link>
    );
  return (
    <>
      <button type="button" disabled={!me?.profile} onClick={() => setOpen(true)} className={secondary}>
        {content}
      </button>
      {open && me?.profile && <UpdateForm dates={dates} campus={me.profile.campus} onClose={() => setOpen(false)} />}
    </>
  );
}

export function UpdateForm({ dates, campus, onClose }: { dates: TimelineDate[]; campus: string; onClose: () => void }) {
  const [kind, setKind] = useState<ChangeKind>("holiday");
  const [title, setTitle] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [ownCampus, setOwnCampus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Picking a date that's already listed fills in what we know about it.
  function name(value: string) {
    setTitle(value);
    const known = dates.find((d) => d.kind !== "event" && d.title.toLowerCase() === value.trim().toLowerCase());
    if (!known) return;
    setKind(known.kind as ChangeKind);
    setFrom(known.from);
    setTo(known.to);
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const notice = String(new FormData(e.currentTarget).get("notice") ?? "");
    setError(null);
    start(async () => {
      const res = await changeDate({ kind, title, from, to, ownCampus, notice });
      if (!res.ok) return setError(res.error);
      notify("Date published", async () => {
        const undone = await undoChange(res.id);
        notify(undone.ok ? "Change undone" : undone.error);
      });
      onClose();
    });
  }

  const choice = (group: string, id: string, text: string, checked: boolean, pick: () => void) => (
    <label key={id}>
      <input type="radio" name={group} checked={checked} onChange={pick} className="peer sr-only" />
      <span className={pillRadio}>{text}</span>
    </label>
  );

  return (
    <Sheet title="Update the dates" onClose={() => !pending && onClose()}>
      <form onSubmit={submit} className="grid gap-5">
        <fieldset>
          <legend className={`${label} mb-2`}>What is it?</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.entries(CHANGE_KINDS) as [ChangeKind, string][]).map(([id, text]) =>
              choice("kind", id, text, kind === id, () => setKind(id)),
            )}
          </div>
        </fieldset>

        <label className="grid gap-2">
          <span className={label}>Name</span>
          <input
            type="text"
            list="known-dates"
            required
            minLength={2}
            maxLength={80}
            autoComplete="off"
            placeholder="Eid-ul-Fitr"
            value={title}
            onChange={(e) => name(e.target.value)}
            className={field}
          />
          <datalist id="known-dates">
            {dates.filter((d) => d.kind !== "event").map((d) => (
              <option key={d.title} value={d.title} />
            ))}
          </datalist>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="grid min-w-0 gap-2">
            <span className={label}>From</span>
            <input
              type="date"
              required
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                if (!to || to < e.target.value) setTo(e.target.value);
              }}
              className={`${field} min-w-0 [color-scheme:dark]`}
            />
          </label>
          <label className="grid min-w-0 gap-2">
            <span className={label}>To</span>
            <input
              type="date"
              required
              min={from || undefined}
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={`${field} min-w-0 [color-scheme:dark]`}
            />
          </label>
        </div>

        <fieldset>
          <legend className={`${label} mb-2`}>Who is it for?</legend>
          <div className="flex flex-wrap gap-2">
            {choice("who", "all", "All campuses", !ownCampus, () => setOwnCampus(false))}
            {choice("who", "own", `Only ${campusLabel(campus)}`, ownCampus, () => setOwnCampus(true))}
          </div>
        </fieldset>

        <label className="grid gap-2">
          <span className={label}>Link to the college notice</span>
          <input type="url" name="notice" required maxLength={500} placeholder="https://bitmesra.ac.in/" className={field} />
        </label>

        {error && (
          <p role="alert" className="text-small text-marigold">
            {error}
          </p>
        )}
        <div className="grid gap-3">
          <button type="submit" disabled={pending} className={primary}>
            {pending ? "Publishing…" : `Publish for ${ownCampus ? campusLabel(campus) : "all campuses"}`}
          </button>
          <p className="text-center text-small text-ink-soft">
            Shows at once with your name, marked “Not checked yet” until a maintainer matches it to the notice.
          </p>
        </div>
      </form>
    </Sheet>
  );
}
