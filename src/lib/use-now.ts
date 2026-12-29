"use client";

import { useSyncExternalStore } from "react";
import { nowInIndia } from "./timetable";

function subscribe(changed: () => void) {
  const timer = setInterval(changed, 5000);
  document.addEventListener("visibilitychange", changed);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", changed);
  };
}

/** The time in India, updated every minute so countdowns keep up. */
export function useNow() {
  const minute = useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / 60_000),
    () => 0,
  );
  return nowInIndia(minute * 60_000);
}
