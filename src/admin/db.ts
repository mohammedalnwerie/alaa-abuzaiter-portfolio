import { createClient } from "@supabase/supabase-js";
import config from "@/lib/supabase-config.json";
import type { Json, SectionKey } from "./store";

export const supabase = createClient(config.url, config.publishableKey, {
  auth: { storageKey: "abuzaiter-admin" },
});

export type ContentRow = { key: SectionKey; draft: Json; updated_at: string };
export type Release = { id: number; note: string | null; restored_from: number | null; created_at: string };
