"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { notify } from "@/components/ui/Notice";
import { SEMESTER } from "@/data/calendar";
import { applyPatch, type Attendance, type Patch } from "@/lib/attendance";
import { createClient } from "@/lib/supabase/client";

/**
 * This semester's attendance. Changes show at once, and only the change is sent.
 * undefined while loading, null if it couldn't be loaded.
 */
export function useAttendance(userId: string) {
  const [data, setData] = useState<Attendance | null | undefined>(undefined);
  const saved = useRef<Attendance>({ marks: {}, fixes: {} });
  const queue = useRef<Promise<void>>(Promise.resolve());
  const waiting = useRef(0);
  const saves = useRef(0);

  const load = useCallback(async () => {
    const before = saves.current;
    const { data: row, error } = await createClient()
      .from("attendance")
      .select("marks, fixes")
      .eq("owner", userId)
      .eq("semester", SEMESTER.from)
      .maybeSingle();
    if (waiting.current || saves.current !== before) return; // Something changed meanwhile, and it's newer.
    if (error) return setData((d) => d ?? null);
    saved.current = { marks: row?.marks ?? {}, fixes: row?.fixes ?? {} };
    setData(saved.current);
  }, [userId]);

  useEffect(() => {
    // Coming back to an old tab picks up marks made on another device.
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

  const save = useCallback((patch: Patch) => {
    setData((d) => d && applyPatch(d, patch));
    waiting.current++;
    saves.current++;
    // One at a time, so quick taps on the same class land in order.
    queue.current = queue.current.then(async () => {
      const { error } = await createClient().rpc("save_attendance", {
        p_semester: SEMESTER.from,
        p_marks: patch.marks ?? {},
        p_fixes: patch.fixes ?? {},
      });
      if (error) notify("Couldn’t save that. Check your connection and try again.");
      else saved.current = applyPatch(saved.current, patch);
      // Once everything is sent, show what was really saved.
      if (--waiting.current === 0) setData(saved.current);
    });
  }, []);

  return { data, save, reload: load };
}
