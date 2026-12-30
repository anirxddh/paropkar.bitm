"use client";

import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { field, label, pillRadio, primary } from "@/components/ui/styles";
import { addDays, isDay } from "@/lib/dates";
import { DUE_CHOICES, MAX_TITLE, type Book } from "@/lib/library";

type Choice = keyof typeof DUE_CHOICES | "date";

/** Adds a book, or with `book`, asks for its new date after a renewal. */
export function BookForm({
  book,
  today,
  onSave,
  onClose,
}: {
  book?: Book;
  today: string;
  onSave: (title: string, due: string) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(book?.title ?? "");
  const [choice, setChoice] = useState<Choice>("weeks");
  const [date, setDate] = useState("");
  const due = choice === "date" ? date : DUE_CHOICES[choice].from(today);
  // A book added late can already be overdue. A renewed one can't.
  const first = book ? today : addDays(today, -365);
  const last = addDays(today, 730);
  const ready = Boolean(title.trim()) && isDay(due) && due >= first && due <= last;

  return (
    <Sheet title={book ? book.title : "Add a book"} sub={book && "Renewed"} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) onSave(title.trim(), due);
        }}
        className="grid gap-5"
      >
        {!book && (
          <label className="grid gap-2">
            <span className={label}>Book</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={MAX_TITLE} autoComplete="off" required className={field} />
          </label>
        )}
        <fieldset>
          <legend className={`${label} mb-2`}>Due back</legend>
          <div className="flex flex-wrap gap-2">
            {(["weeks", "month", "date"] as const).map((c) => (
              <label key={c}>
                <input type="radio" name="due" value={c} checked={choice === c} onChange={() => setChoice(c)} className="peer sr-only" />
                <span className={pillRadio}>{c === "date" ? "Pick a date" : DUE_CHOICES[c].text}</span>
              </label>
            ))}
          </div>
          {choice === "date" && (
            <input
              type="date"
              aria-label="Due date"
              value={date}
              min={first}
              max={last}
              required
              onChange={(e) => setDate(e.target.value)}
              className={`${field} mt-3 [color-scheme:dark]`}
            />
          )}
        </fieldset>
        <button type="submit" disabled={!ready} className={primary}>
          {book ? "Save" : "Add book"}
        </button>
      </form>
    </Sheet>
  );
}
