"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { assetPath } from "@/lib/asset";
import { openedFromEmail, supabase, type ContentRow, type Release } from "./db";
import { SectionEditor } from "./Editor";
import type { PreviewMessage } from "./Preview";
import { allIssues, changesBetween, GROUPS, sectionOf, SECTIONS, type Change } from "./sections";
import { builtContent, type Drafts, type Json, type SectionKey } from "./store";
import { Button, Dialog, inputCls, Note, ring, Segments } from "./ui";

type Stage = "loading" | "signed-out" | "not-admin" | "ready" | "offline";

export function AdminApp() {
  const [stage, setStage] = useState<Stage>("loading");
  const [email, setEmail] = useState("");

  const check = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return setStage("signed-out");
    setEmail(data.session.user.email ?? "");
    const { data: ok, error } = await supabase.rpc("am_i_admin");
    setStage(error ? "offline" : ok ? "ready" : "not-admin");
  }, []);

  useEffect(() => {
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
    check();
    const { data } = supabase.auth.onAuthStateChange((event) => event === "SIGNED_OUT" && setStage("signed-out"));
    return () => data.subscription.unsubscribe();
  }, [check]);

  return (
    <div dir="rtl" lang="ar" className="min-h-dvh bg-vellum font-text text-ink">
      {stage === "loading" && <p className="p-8 text-body text-nickel">عم نفتح اللوحة…</p>}
      {stage === "signed-out" && <SignIn onDone={check} />}
      {(stage === "not-admin" || stage === "offline") && (
        <main className="mx-auto max-w-md space-y-5 px-4 pt-[16vh]">
          <h1 className="text-title font-bold">{stage === "offline" ? "ما في اتصال بقاعدة البيانات" : "هالحساب ما إله صلاحية"}</h1>
          <p className="text-body leading-relaxed text-nickel">{stage === "offline" ? "تأكد من الإنترنت وجرّب مرة ثانية." : `${email} مسجّل، بس مش من المدراء.`}</p>
          <div className="flex gap-3">
            {stage === "offline" && <Button look="main" onClick={() => { setStage("loading"); check(); }}>جرّب مرة ثانية</Button>}
            <Button onClick={() => supabase.auth.signOut({ scope: "local" })}>سجّل خروج</Button>
          </div>
        </main>
      )}
      {stage === "ready" && <Workspace email={email} onOffline={() => setStage("offline")} />}
    </div>
  );
}

function SignIn({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(openedFromEmail === "expired" ? "رابط الدخول انتهى أو انفتح قبل. اطلب رابطاً جديداً." : "");
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email: String(form.get("email")).trim(), password: String(form.get("password")) });
    setBusy(false);
    if (!error) return onDone();
    setError(error.code === "invalid_credentials" ? "الإيميل أو كلمة السر غلط." : error.code === "email_not_confirmed" ? "الحساب لسّا مش مفعّل بـSupabase." : error.status === 429 ? "محاولات كثيرة. استنى دقيقة وجرّب." : "ما قدرنا نتصل. تأكد من الإنترنت وجرّب.");
  };
  return (
    <main className="mx-auto max-w-sm px-4 pt-[14vh]">
      <h1 className="text-head font-bold leading-tight">لوحة التحكم</h1>
      <p className="mt-2 text-body text-nickel">موقع د.م. علاء أبو زعيتر</p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        <div>
          <label htmlFor="email" className="mb-2 block text-body font-semibold">الإيميل</label>
          <input id="email" name="email" type="email" dir="ltr" autoComplete="username" required className={inputCls()} />
        </div>
        <div>
          <label htmlFor="password" className="mb-2 block text-body font-semibold">كلمة السر</label>
          <input id="password" name="password" type="password" dir="ltr" autoComplete="current-password" required className={inputCls()} />
        </div>
        {error && <Note tone="bad">{error}</Note>}
        <Button type="submit" look="main" disabled={busy} className="w-full">{busy ? "عم ندخلك…" : "ادخل"}</Button>
      </form>
    </main>
  );
}

type Saving = "saved" | "saving" | "failed" | "conflict";
type Publishing = { state: "idle" } | { state: "working" | "building" | "waiting" | "live" | "queued"; release?: number } | { state: "failed"; message: string };

function Workspace({ email, onOffline }: { email: string; onOffline: () => void }) {
  const [drafts, setDrafts] = useState<Drafts | null>(null);
  const [live, setLive] = useState<Drafts | null>(null);
  const [releases, setReleases] = useState<Release[]>([]);
  const [liveRelease, setLiveRelease] = useState<number | null>(null);
  const [current, setCurrent] = useState<SectionKey>("profile");
  const [openId, setOpenId] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState<Saving>("saved");
  const [dialog, setDialog] = useState<"" | "publish" | "history" | "account">(openedFromEmail === "ok" ? "account" : "");
  const [menu, setMenu] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [publishing, setPublishing] = useState<Publishing>({ state: "idle" });
  const versions = useRef<Partial<Record<SectionKey, string>>>({});
  const waiting = useRef(new Map<SectionKey, Json>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flushing = useRef<Promise<boolean> | null>(null);
  const top = useRef<HTMLElement>(null);
  const following = useRef(0);

  const load = useCallback(async () => {
    const [c, l, r] = await Promise.all([
      supabase.from("content").select("key,draft,updated_at"),
      supabase.from("live").select("release_id,data").maybeSingle(),
      supabase.from("releases").select("id,note,restored_from,created_at").order("id", { ascending: false }).limit(30),
    ]);
    if (c.error || l.error || r.error) return onOffline();
    const base = builtContent();
    const published = { ...base, ...((l.data?.data as Partial<Drafts>) ?? {}) };
    const mine = { ...published };
    versions.current = {};
    for (const row of c.data as ContentRow[]) { mine[row.key] = row.draft; versions.current[row.key] = row.updated_at; }
    setLive(published);
    setDrafts(mine);
    setReleases(r.data as Release[]);
    setLiveRelease(l.data?.release_id ?? null);
    setSaving("saved");
  }, [onOffline]);
  useEffect(() => { load(); }, [load]);

  // ---------- saving: every edit is kept as a draft shortly after typing stops ----------
  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    if (flushing.current) return flushing.current.then(() => (waiting.current.size ? flush() : true));
    if (!waiting.current.size) return Promise.resolve(true);
    const run = (async () => {
      setSaving("saving");
      for (const [key, draft] of [...waiting.current]) {
        waiting.current.delete(key);
        const known = versions.current[key];
        // Only overwrite the version this window loaded, so a second window cannot be lost silently.
        const q = known
          ? supabase.from("content").update({ draft }).eq("key", key).eq("updated_at", known).select("updated_at")
          : supabase.from("content").insert({ key, draft }).select("updated_at");
        const { data, error } = await q;
        if (error?.code === "23505" || (!error && !data?.length)) { setSaving("conflict"); return false; }
        if (error) {
          if (!waiting.current.has(key)) waiting.current.set(key, draft);
          setSaving("failed");
          return false;
        }
        versions.current[key] = data![0].updated_at;
      }
      setSaving(waiting.current.size ? "saving" : "saved");
      return true;
    })();
    flushing.current = run;
    return run.finally(() => { flushing.current = null; });
  }, []);

  const edit = (key: SectionKey, value: Json) => {
    setDrafts((d) => d && { ...d, [key]: value });
    if (saving === "conflict") return;
    waiting.current.set(key, value);
    setSaving("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 900);
  };

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (waiting.current.size || flushing.current) e.preventDefault(); };
    const hide = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", hide);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("visibilitychange", hide); };
  }, [flush]);

  const changes = useMemo(() => (drafts && live ? changesBetween(live, drafts) : []), [drafts, live]);
  const issues = useMemo(() => (drafts ? allIssues(drafts) : []), [drafts]);

  const go = (key: SectionKey, id: string | null = null) => {
    setCurrent(key); setOpenId(id); setMenu(false); setShowErrors(!!id && issues.some((i) => i.itemId === id));
    top.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  };

  // ---------- publishing ----------
  const follow = useCallback(async (release: number, soon: boolean) => {
    const mine = ++following.current; // a newer release replaces the one being watched
    setPublishing({ state: soon ? "building" : "waiting", release });
    for (let i = 0; i < (soon ? 48 : 360); i++) {
      await new Promise((r) => setTimeout(r, 10000));
      if (mine !== following.current) return;
      try {
        const v = await (await fetch(`${assetPath("/version.json")}?t=${Date.now()}`, { cache: "no-store" })).json();
        if (v.release >= release) return setPublishing({ state: "live", release });
      } catch { /* not there yet */ }
    }
    setPublishing({ state: "queued", release });
  }, []);

  const deploy = async (release: number) => {
    const { error } = await supabase.functions.invoke("publish-site", { method: "POST" });
    if (!error) return follow(release, true);
    const why = await (error as { context?: Response }).context?.json?.().catch(() => null);
    if (why?.error !== "not_configured") console.warn("Immediate deployment unavailable", why);
    // The scheduled check on GitHub picks the release up by itself.
    return follow(release, false);
  };

  const publish = async (note: string) => {
    setPublishing({ state: "working" });
    if (!(await flush())) return setPublishing({ state: "failed", message: "في تعديل ما انحفظ. تأكد من الإنترنت وجرّب مرة ثانية." });
    const { data, error } = await supabase.rpc("publish_content", { p_note: note || null });
    if (error) return setPublishing({ state: "failed", message: "ما انتشر إشي. جرّب مرة ثانية." });
    setDialog("");
    await load();
    await deploy(data as number);
  };

  const restore = async (id: number) => {
    setPublishing({ state: "working" });
    clearTimeout(timer.current);
    waiting.current.clear();
    const { data, error } = await supabase.rpc("restore_release", { p_id: id });
    if (error) return setPublishing({ state: "failed", message: "ما قدرنا نرجّع النسخة. جرّب مرة ثانية." });
    setDialog(""); setOpenId(null);
    await load();
    await deploy(data as number);
  };

  if (!drafts || !live) return <p className="p-8 text-body text-nickel">عم نحمّل البيانات…</p>;
  const section = sectionOf(current);
  const undoSection = () => { edit(current, live[current]); setOpenId(null); };
  const status = { saved: "محفوظ", saving: "عم نحفظ…", failed: "ما انحفظ", conflict: "تعديل من مكان ثاني" }[saving];
  const badges = new Map<SectionKey, number>();
  for (const c of changes) badges.set(c.section, (badges.get(c.section) ?? 0) + 1);

  return (
    <div className="lg:grid lg:h-dvh lg:grid-rows-[auto_minmax(0,1fr)]">
      <header className="sticky top-0 z-30 flex min-h-[64px] flex-wrap items-center gap-x-3 gap-y-2 border-b border-ink/10 bg-vellum-deep px-4 py-2 lg:px-6">
        <Button look="quiet" className="-ms-2 lg:hidden" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <svg viewBox="0 0 18 14" className="h-3.5 w-[18px]" aria-hidden><path d="M0 2h18M0 12h18" stroke="currentColor" strokeWidth="2" /></svg> الأقسام
        </Button>
        <p className="hidden text-lead font-bold lg:block">لوحة التحكم</p>
        <p role="status" className={`text-note ${saving === "failed" || saving === "conflict" ? "font-semibold text-[#F0958B]" : "text-nickel"}`}>{status}</p>
        {saving === "failed" && <Button look="quiet" onClick={flush}>احفظ هلق</Button>}
        <div className="ms-auto flex items-center gap-2">
          <Button look={showPreview ? "line" : "quiet"} aria-pressed={showPreview} onClick={() => setShowPreview(!showPreview)}>معاينة</Button>
          <Button look="main" disabled={publishing.state === "working"} onClick={() => setDialog("publish")}>
            نشر{changes.length > 0 && <span className="font-text text-note">({changes.length})</span>}
          </Button>
        </div>
      </header>

      <div className={`lg:grid lg:min-h-0 ${showPreview ? "lg:grid-cols-[220px_minmax(0,1fr)_minmax(0,1.05fr)]" : "lg:grid-cols-[260px_minmax(0,1fr)]"}`}>
        <nav aria-label="أقسام الموقع" className={`${menu ? "block" : "hidden"} border-b border-ink/10 bg-vellum-deep px-3 py-4 lg:block lg:overflow-y-auto lg:border-b-0 lg:border-e`}>
          {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((g) => (
            <div key={g} className="mb-5">
              <p className="px-3 pb-1.5 text-note text-nickel">{GROUPS[g]}</p>
              {SECTIONS.filter((s) => s.group === g).map((s) => (
                <button key={s.key} type="button" aria-current={s.key === current ? "page" : undefined} onClick={() => go(s.key)} className={`flex min-h-[44px] w-full items-center justify-between gap-2 px-3 text-start text-body font-medium transition-colors ${ring} ${s.key === current ? "bg-ink/10 text-ink" : "text-ink/75 hover:bg-ink/5 hover:text-ink"}`}>
                  {s.label}
                  {badges.has(s.key) && <span className="h-2 w-2 flex-none rounded-full bg-temper"><span className="sr-only">فيه تعديلات</span></span>}
                </button>
              ))}
            </div>
          ))}
          <div className="border-t border-ink/10 pt-3">
            <Button look="quiet" className="w-full !justify-start" onClick={() => setDialog("history")}>النسخ السابقة</Button>
            <a href={assetPath("/ar")} target="_blank" rel="noreferrer" className={`flex min-h-[44px] items-center px-3 text-body font-semibold text-nickel hover:bg-ink/5 hover:text-ink ${ring}`}>افتح الموقع <span aria-hidden className="ms-1">↗</span></a>
            <Button look="quiet" className="w-full !justify-start" onClick={() => setDialog("account")}>الحساب</Button>
          </div>
        </nav>

        <main ref={top} className="min-w-0 px-4 py-6 lg:overflow-y-auto lg:px-8 lg:py-8">
          <div className="mx-auto max-w-3xl">
            {saving === "conflict" && <div className="mb-6"><Note tone="bad">هالبيانات تعدّلت من شاشة ثانية، فوقفنا الحفظ عشان ما تضيع. <button type="button" className="font-semibold underline underline-offset-4" onClick={() => { waiting.current.clear(); load(); }}>حمّل آخر نسخة</button></Note></div>}
            <PublishStatus value={publishing} onClose={() => setPublishing({ state: "idle" })} />
            {!openId && (
              <div className="mb-7">
                <h1 className="text-head font-bold leading-tight">{section.label}</h1>
                <p className="mt-2 max-w-2xl text-body leading-relaxed text-nickel">{section.about}</p>
                {badges.has(current) && <Undo onUndo={undoSection} />}
              </div>
            )}
            <SectionEditor key={`${current}-${openId ?? ""}`} section={section} drafts={drafts} onChange={(v) => edit(current, v)} openId={openId} setOpenId={(id) => { setOpenId(id); setShowErrors(false); }} showErrors={showErrors} />
          </div>
        </main>

        {showPreview && <PreviewPane drafts={drafts} page={section.page} onClose={() => setShowPreview(false)} />}
      </div>

      {dialog === "publish" && (
        <Dialog title="نشر على الموقع" onClose={() => setDialog("")}>
          <PublishForm changes={changes} issues={issues} busy={publishing.state === "working"} onGo={(s, id) => { setDialog(""); go(s, id ?? null); }} onPublish={publish} />
          {publishing.state === "failed" && <div className="mt-4"><Note tone="bad">{publishing.message}</Note></div>}
        </Dialog>
      )}
      {dialog === "history" && (
        <Dialog title="النسخ السابقة" onClose={() => setDialog("")}>
          <History releases={releases} live={liveRelease} pending={changes.length} busy={publishing.state === "working"} onRestore={restore} />
        </Dialog>
      )}
      {dialog === "account" && <Dialog title="الحساب" onClose={() => setDialog("")}><Account email={email} beforeLeave={flush} /></Dialog>}
    </div>
  );
}

function Undo({ onUndo }: { onUndo: () => void }) {
  const [ask, setAsk] = useState(false);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-note text-temper-text">
      <span>في تعديلات لسّا ما انتشرت.</span>
      {ask ? <><Button look="danger" onClick={() => { onUndo(); setAsk(false); }}>أكيد، رجّع النسخة المنشورة</Button><Button look="quiet" onClick={() => setAsk(false)}>لا</Button></> : <Button look="quiet" onClick={() => setAsk(true)}>تراجع عنها</Button>}
    </div>
  );
}

function PublishStatus({ value, onClose }: { value: Publishing; onClose: () => void }) {
  if (value.state === "idle" || value.state === "working") return null;
  const text = {
    building: "انحفظت النسخة، والموقع عم يتحدث. عادةً بياخد دقيقتين لثلاثة، وبتقدر تكمّل شغلك.",
    waiting: "انتشرت النسخة، والموقع بيتحدث لحاله، بس ممكن ياخد كم ساعة حسب جدول GitHub. بتقدر تسكّر اللوحة.",
    live: "التعديلات صارت على الموقع.",
    queued: "الموقع أخذ وقت أطول من العادة. النسخة محفوظة، وبيتحدث لحاله أول ما يقدر.",
    failed: value.state === "failed" ? value.message : "",
  }[value.state];
  return (
    <div className="mb-6">
      <Note tone={value.state === "live" ? "good" : value.state === "failed" ? "bad" : "info"}>
        <span className="flex flex-wrap items-center justify-between gap-3">{text}{value.state !== "building" && value.state !== "waiting" && <button type="button" onClick={onClose} className={`min-h-[44px] px-2 font-semibold underline underline-offset-4 ${ring}`}>تمام</button>}</span>
      </Note>
    </div>
  );
}

const VERB: Record<Change["kind"], string> = { added: "جديد", removed: "محذوف", edited: "معدّل", order: "ترتيب" };

function PublishForm({ changes, issues, busy, onGo, onPublish }: { changes: Change[]; issues: ReturnType<typeof allIssues>; busy: boolean; onGo: (s: SectionKey, id?: string) => void; onPublish: (note: string) => void }) {
  const [note, setNote] = useState("");
  if (issues.length) {
    return (
      <div>
        <p className="mb-4 text-body leading-relaxed">كمّل هالخانات قبل النشر:</p>
        <ul className="divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10">
          {issues.map((i, k) => (
            <li key={k}>
              <button type="button" onClick={() => onGo(i.section, i.itemId)} className={`block w-full px-4 py-3 text-start hover:bg-ink/5 ${ring}`}>
                <span className="block text-body font-semibold" dir="auto">{i.name}</span>
                <span className="block text-note text-[#F0958B]">{sectionOf(i.section).label}: {i.message}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (!changes.length) return <p className="text-body leading-relaxed text-nickel">ما في تعديلات جديدة. الموقع مطابق للوحة.</p>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); onPublish(note.trim()); }}>
      <p className="mb-3 text-body">راجع اللي رح يتغيّر على الموقع:</p>
      <ul className="max-h-[38vh] divide-y divide-ink/10 overflow-y-auto border border-ink/10">
        {changes.map((c, k) => (
          <li key={k} className="flex items-start gap-3 px-4 py-2.5">
            <span className={`mt-0.5 w-14 flex-none text-note font-semibold ${c.kind === "removed" ? "text-[#F0958B]" : c.kind === "added" ? "text-[#A9DDBB]" : "text-temper-text"}`}>{VERB[c.kind]}</span>
            <span className="min-w-0"><span className="block text-body leading-snug" dir="auto">{c.name}</span><span className="block text-note text-nickel">{sectionOf(c.section).label}</span></span>
          </li>
        ))}
      </ul>
      <label htmlFor="note" className="mb-2 mt-5 block text-body font-semibold">ملاحظة إلك <span className="text-note font-normal text-nickel">اختياري</span></label>
      <input id="note" type="text" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثلاً: أضفت بحث 2027" className={inputCls()} />
      <Button type="submit" look="main" disabled={busy} className="mt-6 w-full">{busy ? "عم ننشر…" : "انشر على الموقع"}</Button>
    </form>
  );
}

function History({ releases, live, pending, busy, onRestore }: { releases: Release[]; live: number | null; pending: number; busy: boolean; onRestore: (id: number) => void }) {
  const [ask, setAsk] = useState<number | null>(null);
  const when = (d: string) => new Intl.DateTimeFormat("ar-u-nu-latn", { dateStyle: "medium", timeStyle: "short" }).format(new Date(d));
  if (!releases.length) return <p className="text-body leading-relaxed text-nickel">لسّا ما نشرت من اللوحة. كل مرة بتنشر فيها بتنحفظ نسخة هون، وبتقدر ترجع لها.</p>;
  return (
    <ul className="divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10">
      {releases.map((r) => (
        <li key={r.id} className="px-4 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-body font-semibold">{r.note || (r.restored_from ? `رجوع للنسخة ${r.restored_from}` : `نسخة ${r.id}`)}</p>
              <p className="text-note text-nickel">{when(r.created_at)}</p>
            </div>
            {r.id === live ? <span className="text-note text-[#A9DDBB]">المنشورة حالياً</span> : ask !== r.id && <Button onClick={() => setAsk(r.id)}>ارجع لها</Button>}
          </div>
          {ask === r.id && (
            <div className="mt-3 space-y-3">
              <p className="text-body leading-relaxed">الموقع رح يرجع متل ما كان بهالنسخة.{pending > 0 && " والتعديلات اللي لسّا ما نشرتها رح تنمسح."}</p>
              <div className="flex gap-2"><Button look="danger" disabled={busy} onClick={() => onRestore(r.id)}>{busy ? "عم نرجّع…" : "أكيد، ارجع وانشر"}</Button><Button look="quiet" onClick={() => setAsk(null)}>لا</Button></div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Account({ email, beforeLeave }: { email: string; beforeLeave: () => Promise<boolean> }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const change = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const a = String(f.get("new")), b = String(f.get("again"));
    if (a.length < 10) return setMsg({ ok: false, text: "كلمة السر لازم تكون 10 أحرف على الأقل." });
    if (a !== b) return setMsg({ ok: false, text: "الكلمتين مش متطابقتين." });
    const { error } = await supabase.auth.updateUser({ password: a });
    if (!error) form.reset();
    setMsg(error ? { ok: false, text: error.code === "same_password" ? "هاي نفس كلمة السر الحالية." : "ما تغيّرت. سجّل خروج وادخل من جديد، وجرّب." } : { ok: true, text: "تغيّرت كلمة السر." });
  };
  return (
    <div className="space-y-6">
      {openedFromEmail === "ok" && !msg?.ok && <Note>أهلاً. دخلت من رابط الإيميل. حط كلمة سر هلق عشان تدخل فيها المرات الجاية.</Note>}
      <p className="text-body text-nickel">داخل باسم <bdi dir="ltr" className="text-ink">{email}</bdi></p>
      <form onSubmit={change} className="space-y-4 border-t border-ink/10 pt-5">
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        {([["new", "كلمة سر جديدة"], ["again", "اكتبها مرة ثانية"]] as const).map(([n, l]) => (
          <div key={n}><label htmlFor={n} className="mb-2 block text-body font-semibold">{l}</label><input id={n} name={n} type="password" dir="ltr" autoComplete="new-password" required className={inputCls()} /></div>
        ))}
        {msg && <Note tone={msg.ok ? "good" : "bad"}>{msg.text}</Note>}
        <Button type="submit">غيّر كلمة السر</Button>
      </form>
      <div className="border-t border-ink/10 pt-5"><Button look="danger" onClick={async () => { await beforeLeave(); await supabase.auth.signOut({ scope: "local" }); }}>سجّل خروج</Button></div>
    </div>
  );
}

function PreviewPane({ drafts, page, onClose }: { drafts: Drafts; page: string; onClose: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [locale, setLocale] = useState<"ar" | "en">("ar");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [shown, setShown] = useState(page);
  const [ready, setReady] = useState(false);
  const [area, setArea] = useState({ w: 600, h: 700 });

  useEffect(() => setShown(page), [page]);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "preview-ready") setReady(true);
      if (e.data?.type === "preview-go") { setShown(e.data.page); setLocale(e.data.locale); }
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      const msg: PreviewMessage = { type: "preview", drafts, page: shown, locale };
      frame.current?.contentWindow?.postMessage(msg, location.origin);
    }, 250);
    return () => clearTimeout(t);
  }, [ready, drafts, shown, locale]);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setArea({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  // The page is laid out at a real device width, then scaled to fit the pane.
  const width = device === "mobile" ? 390 : 1280;
  const k = Math.min(1, area.w / width);
  return (
    <aside aria-label="معاينة" className="fixed inset-0 z-40 flex flex-col bg-vellum lg:static lg:z-auto lg:border-s lg:border-ink/10">
      <div className="flex flex-wrap items-center gap-2 border-b border-ink/10 px-3 py-2">
        <Segments label="لغة المعاينة" value={locale} onChange={setLocale} options={[{ value: "ar", label: "عربي" }, { value: "en", label: "EN" }]} />
        <Segments label="حجم الشاشة" value={device} onChange={setDevice} options={[{ value: "desktop", label: "كمبيوتر" }, { value: "mobile", label: "موبايل" }]} />
        <Button look="quiet" className="ms-auto" onClick={onClose}>سكّر</Button>
      </div>
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden bg-black/30">
        <iframe ref={frame} title="معاينة الموقع بالتعديلات" src={assetPath("/admin/preview")} className="absolute top-0 origin-top-left border-0 bg-vellum" style={{ width, height: area.h / k, left: Math.max(0, (area.w - width * k) / 2), transform: `scale(${k})` }} />
      </div>
    </aside>
  );
}
