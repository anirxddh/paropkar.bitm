"use client";

import { useSyncExternalStore } from "react";
import { createClient } from "./client";

export type Me = {
  id: string;
  name: string;
  email: string;
  /** undefined while loading, null if they haven't finished signing up. */
  profile: { name: string; campus: string; branch: string; batch_year: number } | null | undefined;
  uploads: number;
};

// One copy for the whole page, so the nav, lists and forms share a single
// lookup and every page can stay static.
let me: Me | null | undefined;
let started = false;
const listeners = new Set<() => void>();

function set(next: Me | null) {
  me = next;
  listeners.forEach((l) => l());
}

/** Reload after the profile or the student's uploads change. */
export async function refreshMe() {
  const id = me?.id;
  if (!id) return;
  const supabase = createClient();
  const [profile, uploads] = await Promise.all([
    supabase.from("profiles").select("name, campus, branch, batch_year").eq("id", id).maybeSingle(),
    supabase.from("resources").select("id", { count: "exact", head: true }).eq("uploader", id),
  ]);
  if (me?.id !== id) return;
  // Offline or a paused database: treat it as "no profile" rather than waiting forever.
  set({ ...me, name: profile.data?.name ?? me.name, profile: profile.data, uploads: uploads.count ?? 0 });
}

function start() {
  if (started) return;
  started = true;
  createClient().auth.onAuthStateChange((_event, session) => {
    const u = session?.user;
    if (!u) return set(null);
    if (me?.id === u.id) return;
    const meta = u.user_metadata as { full_name?: string; name?: string };
    set({ id: u.id, email: u.email ?? "", name: meta.full_name ?? meta.name ?? u.email ?? "", profile: undefined, uploads: 0 });
    // Supabase can lock up if it's called again from inside this callback.
    setTimeout(refreshMe, 0);
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
  };
}

/** The signed-in student: undefined while checking, null when signed out. */
export function useMe() {
  return useSyncExternalStore(
    subscribe,
    () => me,
    () => undefined,
  );
}
