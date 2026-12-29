"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { notify } from "@/components/ui/Notice";
import { addDays, noClasses, weekday, type TimelineDate } from "@/lib/dates";
import { clash, clock, DAYS, EARLIEST, hour, LATEST, type Class, type Now, type Slotted } from "@/lib/timetable";
import { startDrag } from "./drag";

const HOUR = 92; // Pixels, from the design.
const SNAP = 30; // Minutes.
const TIMES = 64; // Width of the column of times.
const GAP = 8;

type Drag = {
  /** The class being moved or resized. Missing when drawing a new one. */
  c?: Class;
  slot: Slotted;
  busy: boolean;
  /** Where the lifted class is drawn. Only when moving. */
  lift?: { x: number; y: number; w: number; h: number };
};

/** Monday to Saturday, side by side. Shown from 1024px up. */
export function WeekGrid({
  classes,
  shown,
  week,
  dates,
  now,
  next,
  onOpen,
  onAdd,
  onMove,
}: {
  /** Every class, to check for clashes. */
  classes: Class[];
  /** The ones held this week. */
  shown: Class[];
  week: string;
  dates: TimelineDate[];
  now: Now;
  next?: { id: string; date: string };
  onOpen: (c: Class) => void;
  onAdd: (slot: Slotted) => void;
  onMove: (c: Class, slot: Slotted) => void;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  // 9 to 5, stretched to fit any earlier or later class.
  const from = Math.floor(Math.min(9 * 60, ...shown.map((c) => c.start)) / 60) * 60;
  const to = Math.ceil(Math.max(17 * 60, ...shown.map((c) => c.end)) / 60) * 60;
  const days = DAYS.map((_, i) => {
    const date = addDays(week, i);
    return { date, day: i + 1, off: noClasses(dates, date) };
  });

  /** The day and time under a point on the screen. */
  function at(x: number, y: number) {
    const box = grid.current!.getBoundingClientRect();
    const col = (box.width - TIMES + GAP) / 6;
    const day = Math.min(6, Math.max(1, Math.floor((x - box.left - TIMES) / col) + 1));
    return { day, minutes: from + ((y - box.top) / HOUR) * 60 };
  }
  const snap = (m: number) => Math.round(m / SNAP) * SNAP;
  const clamp = (m: number, min: number, max: number) => Math.min(max, Math.max(min, m));

  function drop(c: Class, slot: Slotted) {
    if (slot.day === c.day && slot.start === c.start && slot.end === c.end) return;
    const taken = clash(classes, { ...c, ...slot }, week);
    if (taken) notify(`${DAYS[slot.day - 1]}, ${clock(slot.start)} already has ${taken.subject}`);
    else onMove(c, slot);
  }

  function move(e: PointerEvent<HTMLElement>, c: Class) {
    e.stopPropagation();
    const box = e.currentTarget.getBoundingClientRect();
    const grip = { x: e.clientX - box.left, y: e.clientY - box.top };
    const target = (x: number, y: number): Slotted => {
      const p = at(x, y - grip.y);
      const start = clamp(snap(p.minutes), EARLIEST, LATEST - (c.end - c.start));
      return { day: p.day, start, end: start + c.end - c.start };
    };
    startDrag(e, {
      onMove: (x, y) => {
        const slot = target(x, y);
        const lift = { x: x - grip.x, y: y - grip.y, w: box.width, h: box.height };
        setDrag({ c, slot, lift, busy: Boolean(clash(classes, { ...c, ...slot }, week)) });
      },
      onDrop: (x, y) => drop(c, target(x, y)),
      onEnd: () => setDrag(null),
    });
  }

  function resize(e: PointerEvent, c: Class) {
    e.stopPropagation();
    const target = (y: number): Slotted => ({ day: c.day, start: c.start, end: clamp(snap(at(0, y).minutes), c.start + SNAP, LATEST) });
    startDrag(e, {
      onMove: (_, y) => {
        const slot = target(y);
        setDrag({ c, slot, busy: Boolean(clash(classes, { ...c, ...slot }, week)) });
      },
      onDrop: (_, y) => drop(c, target(y)),
      onEnd: () => setDrag(null),
    });
  }

  function draw(e: PointerEvent) {
    const p = at(e.clientX, e.clientY);
    const start = Math.floor(p.minutes / SNAP) * SNAP;
    const target = (y: number): Slotted => ({ day: p.day, start, end: clamp(snap(at(0, y).minutes), start + SNAP, LATEST) });
    const busy = (slot: Slotted) => Boolean(clash(classes, { id: "", ...slot }, week));
    startDrag(e, {
      onMove: (_, y) => setDrag({ slot: target(y), busy: busy(target(y)) }),
      onDrop: (_, y) => {
        if (busy(target(y))) notify("That slot already has a class");
        else onAdd(target(y));
      },
      onEnd: () => setDrag(null),
    });
  }

  const place = (s: Slotted): CSSProperties => ({
    left: `calc(${TIMES}px + (100% - ${TIMES - GAP}px) / 6 * ${s.day - 1})`,
    width: `calc((100% - ${TIMES - GAP}px) / 6 - ${GAP}px)`,
    top: ((s.start - from) / 60) * HOUR + 4,
    height: ((s.end - s.start) / 60) * HOUR - 8,
  });

  return (
    <section aria-label="Your week" className="hidden gap-2 lg:grid">
      <div className="flex gap-2 text-small font-semibold text-ink-soft" style={{ paddingLeft: TIMES }}>
        {days.map((d) => (
          <p key={d.date} className={`min-w-0 flex-1 py-1.5 text-center ${d.date === now.day ? "text-jade" : ""}`}>
            {weekday(d.date)}
            {d.off && <span className="block truncate font-normal">{d.off}</span>}
          </p>
        ))}
      </div>

      <div
        ref={grid}
        onPointerDown={draw}
        onClick={(e) => {
          if (e.target !== e.currentTarget) return;
          const p = at(e.clientX, e.clientY);
          const start = Math.floor(p.minutes / SNAP) * SNAP;
          onAdd({ day: p.day, start, end: start + 60 });
        }}
        className="relative cursor-copy select-none"
        style={{ height: ((to - from) / 60) * HOUR }}
      >
        {Array.from({ length: (to - from) / 60 }, (_, i) => (
          <div key={i} className="pointer-events-none absolute inset-x-0" style={{ top: i * HOUR }}>
            <span className="absolute right-0 h-px bg-line" style={{ left: TIMES }} />
            <span className={`absolute text-small text-ink-soft ${i ? "-top-2.5" : "top-0"}`}>{hour(from + i * 60)}</span>
          </div>
        ))}

        {shown.map((c) => {
          const { date, off } = days[c.day - 1];
          const isNext = next?.id === c.id && next.date === date;
          const quiet = off || date < now.day || (date === now.day && c.end <= now.minutes);
          const lifted = drag?.c?.id === c.id;
          const slot = lifted && !drag.lift ? drag.slot : c;
          const tall = slot.end - slot.start >= 50;
          let look = "border border-line bg-ink-2";
          if (lifted && drag.lift) look = "border border-dashed border-paper/30 *:invisible";
          else if (lifted) look = "z-10 border-2 border-jade bg-ink-2";
          else if (isNext) look = "bg-jade text-ink";
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onOpen(c)}
              onPointerDown={(e) => move(e, c)}
              aria-label={`${c.subject}, ${DAYS[c.day - 1]} ${clock(c.start)}${c.room ? `, ${c.room}` : ""}. Edit`}
              className={`absolute flex cursor-grab flex-col justify-center overflow-hidden rounded-[10px] py-2 pr-2 pl-3 text-left text-small ${look}`}
              style={place(slot)}
            >
              <span className={`font-semibold ${tall ? "line-clamp-2" : "truncate"} ${quiet && !isNext ? "text-ink-soft" : ""}`}>{c.subject}</span>
              {c.room && tall && <span className={`truncate ${isNext ? "" : "text-ink-soft"}`}>{c.room}</span>}
              <span onPointerDown={(e) => resize(e, c)} className="absolute inset-x-0 bottom-0 h-2.5 cursor-ns-resize" />
            </button>
          );
        })}

        {drag && !drag.busy && (drag.lift || !drag.c) && (
          <div
            className="pointer-events-none absolute flex items-end rounded-[10px] border border-dashed border-jade bg-jade/16 px-3 py-2 text-small font-semibold text-jade"
            style={place(drag.slot)}
          >
            {DAYS[drag.slot.day - 1]}, {clock(drag.slot.start)}
          </div>
        )}

        {days.some((d) => d.date === now.day) && now.minutes >= from && now.minutes <= to && (
          <div
            aria-hidden
            className="pointer-events-none absolute z-10 bg-jade"
            style={{
              ...place({ day: days.findIndex((d) => d.date === now.day) + 1, start: now.minutes, end: now.minutes }),
              top: ((now.minutes - from) / 60) * HOUR,
              height: 2,
            }}
          />
        )}
      </div>

      {drag?.lift && drag.c && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 flex rotate-3 flex-col justify-center overflow-hidden rounded-[10px] border-2 border-jade bg-ink-2 py-2 pr-2 pl-3 text-small shadow-[0_16px_40px_rgb(0_0_0/0.45)]"
          style={{ left: drag.lift.x, top: drag.lift.y, width: drag.lift.w, height: drag.lift.h }}
        >
          <span className="line-clamp-2 font-semibold">{drag.c.subject}</span>
          {drag.c.room && <span className="truncate text-ink-soft">{drag.c.room}</span>}
        </div>
      )}
      <p className="mt-6 text-small text-ink-soft">
        Drag a class to move it, or drag its bottom edge to make it longer. Drag on an empty slot to add one.
      </p>
    </section>
  );
}
