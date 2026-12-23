"use client";

import { useEffect, useState } from "react";
import { createClient } from "./client";

/** The signed-in user's id: undefined while checking, null when signed out. */
export function useUserId() {
  const [id, setId] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    const supabase = createClient();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  return id;
}
