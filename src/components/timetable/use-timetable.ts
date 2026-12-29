"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { notify } from "@/components/ui/Notice";
import { SEMESTER } from "@/data/calendar";
import { createClient } from "@/lib/supabase/client";
import { readClasses, type Class } from "@/lib/timetable";

export type Saved = { classes: Class[]; shared: boolean };
/** A classmate's shared timetable, on offer to copy. */
export type Offer = { id: string; classes: Class[]; students: number };

/**
 * The student's timetable for this semester. Changes show at once and are saved
 * behind the scenes. Row rules in the database keep it to its owner.
 * undefined while loading, null if it couldn't be loaded.
 */
export function useTimetable(userId: string) {
  const [mine, setMine] = useState<Saved | null | undefined>(undefined);
  const [offer, setOffer] = useState<Offer | null>(null);
  const saved = useRef<Saved>({ classes: [], shared: false });
  const queue = useRef<Promise<void>>(Promise.resolve());
  const waiting = useRef(0);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("timetables")
      .select("classes, shared")
      .eq("owner", userId)
      .eq("semester", SEMESTER.from)
      .maybeSingle();
    if (waiting.current) return; // Something changed meanwhile, and it's newer.
    if (error) return setMine((m) => m ?? null);

    const next = { classes: readClasses(data?.classes), shared: data?.shared ?? false };
    if (!next.classes.length) {
      const { data: found } = await supabase.rpc("class_timetable", { p_semester: SEMESTER.from }).maybeSingle();
      const row = found as { id: string; classes: unknown; students: number } | null;
      const classes = readClasses(row?.classes);
      setOffer(row && classes.length ? { id: row.id, classes, students: row.students } : null);
      if (waiting.current) return;
    }
    saved.current = next;
    setMine(next);
  }, [userId]);

  useEffect(() => {
    // Coming back to an old tab picks up changes made on another device.
    const onShow = () => {
      if (document.visibilityState === "visible" && !waiting.current) load();
    };
    const first = setTimeout(load, 0);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearTimeout(first);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [load]);

  const save = useCallback((next: Saved, copiedFrom?: string | null) => {
    setMine(next);
    waiting.current++;
    // One save at a time, so an older one can't land last.
    queue.current = queue.current.then(async () => {
      const { error } = await createClient()
        .from("timetables")
        .upsert(
          { semester: SEMESTER.from, ...next, ...(copiedFrom !== undefined && { copied_from: copiedFrom }) },
          { onConflict: "owner,semester" },
        );
      waiting.current--;
      if (!error) {
        saved.current = next;
      } else if (!waiting.current) {
        setMine(saved.current);
        notify("Couldn’t save that. Check your connection and try again.");
      }
    });
  }, []);

  return { mine, offer, save, reload: load };
}
