"use client";

import { ChevronRight } from "lucide-react";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { notify } from "@/components/ui/Notice";
import { addDays, noClasses, shortDay, type TimelineDate } from "@/lib/dates";
import { clash, clock, DAYS, type Class, type Now, type Slotted } from "@/lib/timetable";
import { startDrag } from "./drag";

/** One day at a time, for phones and tablets: a strip of days, the card, then that day's classes. */
export function DayView({
  classes,
  shown,
  week,
  dates,
  now,
  next,
  onOpen,
  onMove,
  children,
}: {
  classes: Class[];
  shown: Class[];
  week: string;
  dates: TimelineDate[];
  now: Now;
  next?: { id: string; date: string };
  onOpen: (c: Class) => void;
  onMove: (c: Class, slot: Slotted) => void;
  children: ReactNode;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ c: Class; over: number | null; x: number; y: number; w: number } | null>(null);

  const days = DAYS.map((_, i) => addDays(week, i));
  // Until they pick one: today, or else the next day with a class.
  const selected = [picked, now.day, next?.date].find((d) => d && days.includes(d)) ?? days[0];
  const day = days.indexOf(selected) + 1;
  const list = shown.filter((c) => c.day === day);
  const off = noClasses(dates, selected);

  function hold(e: PointerEvent<HTMLElement>, c: Class) {
    const box = e.currentTarget.getBoundingClientRect();
    const w = Math.min(300, box.width);
    const gripX = Math.min(e.clientX - box.left, w - 20);
    const dayUnder = (x: number, y: number) => {
      const tiles = [...(strip.current?.children ?? [])].map((t) => t.getBoundingClientRect());
      const i = tiles.findIndex((t) => x >= t.left && x <= t.right && y >= t.top && y <= t.bottom);
      return i < 0 ? null : i + 1;
    };
    startDrag(e, {
      // Hangs below the finger, so the day under it stays visible.
      onMove: (x, y) => setDrag({ c, over: dayUnder(x, y), x: x - gripX, y: y + 8, w }),
      onDrop: (x, y) => {
        const to = dayUnder(x, y);
        if (!to || to === c.day) return;
        const slot = { day: to, start: c.start, end: c.end };
        const taken = clash(classes, { ...c, ...slot }, week);
        if (taken) notify(`${DAYS[to - 1]}, ${clock(c.start)} already has ${taken.subject}`);
        else onMove(c, slot);
      },
      onEnd: () => setDrag(null),
    });
  }

  return (
    <>
      <div
        ref={strip}
        role="group"
        aria-label="Day"
        // Stays in reach while a class is held, even from far down the page.
        className={`flex gap-1.5 lg:hidden ${drag ? "sticky top-[77px] z-40 bg-ink shadow-[0_0_0_8px_var(--color-ink)]" : ""}`}
      >
        {days.map((date, i) => {
          const isSelected = date === selected;
          let look = date === now.day ? "border-marigold bg-ink-2" : "border-line bg-ink-2";
          if (drag?.over === i + 1) look = "border-jade bg-[#263236] ring-1 ring-jade";
          else if (isSelected) look = "border-marigold bg-marigold text-ink";
          return (
            <button
              key={date}
              type="button"
              aria-pressed={isSelected}
              aria-label={shortDay(date)}
              onClick={() => setPicked(date)}
              className={`grid h-[72px] min-w-0 flex-1 content-center justify-items-center gap-1 rounded-xl border ${look}`}
            >
              <span className={`text-small ${isSelected ? "" : "text-ink-soft"}`}>{DAYS[i]}</span>
              <span className={`leading-[1.4] font-semibold ${date < now.day && !isSelected ? "text-ink-soft" : ""}`}>{Number(date.slice(8))}</span>
            </button>
          );
        })}
      </div>

      {children}

      <section aria-labelledby="day-heading" className="grid gap-3 lg:hidden">
        <h2 id="day-heading" className="leading-[1.4] font-semibold">
          {selected === now.day ? "Today" : shortDay(selected)}
        </h2>
        {(off || !list.length) && <p className="text-small text-ink-soft">{off ?? "No classes"}</p>}
        {list.map((c) => {
          const isNext = next?.id === c.id && next.date === selected;
          const quiet = off || selected < now.day || (selected === now.day && c.end <= now.minutes);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onOpen(c)}
              onPointerDown={(e) => hold(e, c)}
              className={`flex min-h-[72px] w-full items-center gap-3 rounded-2xl border bg-ink-2 px-5 py-4 text-left select-none [-webkit-touch-callout:none] ${
                isNext ? "border-jade" : "border-line"
              } ${drag?.c.id === c.id ? "opacity-35" : ""}`}
            >
              <RowText c={c} quiet={Boolean(quiet)} isNext={isNext} />
            </button>
          );
        })}
      </section>

      {drag && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 flex min-h-[72px] rotate-2 items-center gap-3 rounded-2xl border-2 border-jade bg-ink-2 px-5 py-4 shadow-[0_16px_40px_rgb(0_0_0/0.45)] lg:hidden"
          style={{ left: drag.x, top: drag.y, width: drag.w }}
        >
          <RowText c={drag.c} quiet={false} isNext={false} />
        </div>
      )}
    </>
  );
}

function RowText({ c, quiet, isNext }: { c: Class; quiet: boolean; isNext: boolean }) {
  return (
    <>
      <span className={`w-20 shrink-0 font-mono text-small font-semibold ${isNext ? "text-jade" : "text-ink-soft"}`}>{clock(c.start)}</span>
      <span className="min-w-0 flex-1">
        <span className={`block font-medium break-words ${quiet ? "text-ink-soft" : ""}`}>{c.subject}</span>
        {c.room && <span className="block text-small break-words text-ink-soft">{c.room}</span>}
      </span>
      <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-soft" />
    </>
  );
}
