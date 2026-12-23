import { createClient } from "@supabase/supabase-js";

// A cookie-free client for public reads, so results can be cached and shared
// between visitors. Row Level Security still applies (anon role).
export function createPublicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
