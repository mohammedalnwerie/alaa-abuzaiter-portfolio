// Starts the GitHub Pages deployment after an admin publishes a release.
// Secrets (Supabase dashboard > Edge Functions > Secrets):
//   GITHUB_TOKEN  fine-grained token for this repository only, permission "Actions: read and write"
import { createClient } from "npm:@supabase/supabase-js@2.121.0";

const REPO = "mohammedalnwerie/alaa-abuzaiter-portfolio";
const ORIGINS = ["https://mohammedalnwerie.github.io", "http://localhost:3000"];

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin") ?? "";
  const headers = {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
    "Content-Type": "application/json",
  };
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });

  // Ask the database as the caller, so the allow-list there stays the only source of truth.
  const caller = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false },
  });
  const { data: admin, error } = await caller.rpc("am_i_admin");
  if (error || admin !== true) return reply(403, { error: "not_allowed" });

  const token = Deno.env.get("GITHUB_TOKEN");
  if (!token) return reply(503, { error: "not_configured" });

  const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/deploy.yml/dispatches`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "abuzaiter-portfolio-admin",
    },
    body: JSON.stringify({ ref: "main" }),
  });
  if (!res.ok) {
    console.error("GitHub refused the deployment", res.status, await res.text());
    return reply(502, { error: "github_refused", status: res.status });
  }
  return reply(202, { started: true });
});
