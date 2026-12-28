import { createClient } from "@supabase/supabase-js";
import config from "@/lib/supabase-config.json";
import type { Json, SectionKey } from "./store";

/** How this window was opened: from a sign-in email, or from one that expired. Read before the client clears it. */
const hash = typeof window === "undefined" ? "" : window.location.hash;
export const openedFromEmail = /[#&]access_token=/.test(hash) ? "ok" : /[#&]error(_code)?=/.test(hash) ? "expired" : "no";

export const supabase = createClient(config.url, config.publishableKey, {
  auth: { storageKey: "abuzaiter-admin" },
});

export type ContentRow = { key: SectionKey; draft: Json; updated_at: string };
export type Release = { id: number; note: string | null; restored_from: number | null; created_at: string };
