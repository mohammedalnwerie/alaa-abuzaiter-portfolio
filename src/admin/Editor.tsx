"use client";

import React, { useEffect, useRef, useState } from "react";
import type { Publication } from "@/content/types";
import { allHomeSections, type HomeSection, type SiteSettings, type SizeStep } from "@/content/site-settings";
import { assetPath } from "@/lib/asset";
import { buildCitations, CITED_FIELDS } from "./citation";
import { FieldInput, WorksPicker } from "./Fields";
import { problems, type Section } from "./sections";
import type { Drafts, Json } from "./store";
import { same } from "./util";
import { Arrow, Button, ring, Segments } from "./ui";

type EditorProps = { section: Section; drafts: Drafts; onChange: (value: Json) => void; openId: string | null; setOpenId: (id: string | null) => void; showErrors: boolean };

const worksOf = (d: Drafts) => [...(d.publications as Publication[])].sort((a, b) => b.year - a.year).map((p) => ({ id: p.id, title: p.title || "بدون عنوان", year: p.year }));

export function SectionEditor(p: EditorProps) {
  if (p.section.kind === "site") return <Appearance value={p.drafts.site} works={worksOf(p.drafts)} photos={p.drafts.gallery} onChange={p.onChange} />;
  if (p.section.kind === "form") return <Form section={p.section} item={p.drafts[p.section.key]} drafts={p.drafts} onChange={p.onChange} showErrors />;
  return <List {...p} />;
}

function Form({ section, item, drafts, onChange, showErrors }: { section: Section; item: Json; drafts: Drafts; onChange: (v: Json) => void; showErrors: boolean }) {
  const errors = problems(section, item);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const update = (next: Json, key: string) => {
    setTouched((t) => (t[key] ? t : { ...t, [key]: true }));
    // Citation text follows the record unless it is the field being edited.
    if (section.key === "publications" && CITED_FIELDS.includes(key) && next.authors?.length && next.title) next = { ...next, ...buildCitations(next) };
    if (section.key === "career" && key === "role") next = { ...next, roleOriginal: next.roleEn };
    if (section.key === "education" && key === "degree") next = { ...next, degreeOriginal: next.degreeEn };
    onChange(next);
  };
  return (
    <div className="grid gap-x-6 gap-y-7 md:grid-cols-2">
      {section.fields.filter((f) => !f.show || f.show(item)).map((f) => (
        <div key={f.key} className={f.half ? "" : "md:col-span-2"}>
          <FieldInput field={f} item={item} works={worksOf(drafts)} onChange={(n) => update(n, f.key)} error={showErrors || touched[f.key] ? errors[f.key] : undefined} />
        </div>
      ))}
    </div>
  );
}

function List({ section, drafts, onChange, openId, setOpenId, showErrors }: EditorProps) {
  const items = drafts[section.key] as Json[];
  const [q, setQ] = useState("");
  const [confirm, setConfirm] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const open = items.find((i) => i.id === openId);

  useEffect(() => { setConfirm(false); if (openId) heading.current?.focus(); }, [openId]);

  if (open) {
    return (
      <div>
        <Button look="quiet" className="-ms-3" onClick={() => setOpenId(null)}><span aria-hidden>→</span> كل البنود</Button>
        <h2 ref={heading} tabIndex={-1} className="mb-6 mt-2 text-title font-bold leading-snug outline-none [overflow-wrap:anywhere]" dir="auto">{section.title!(open) || `${section.one} بدون اسم`}</h2>
        <Form key={open.id} section={section} item={open} drafts={drafts} showErrors={showErrors} onChange={(n) => onChange(items.map((i) => (i.id === open.id ? n : i)))} />
        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-ink/10 pt-6">
          <Button look="main" onClick={() => setOpenId(null)}>خلصت</Button>
          {!section.fixed && (confirm ? (
            <>
              <Button look="danger" onClick={() => { onChange(items.filter((i) => i.id !== open.id)); setOpenId(null); }}>أكيد، احذفه</Button>
              <Button look="quiet" onClick={() => setConfirm(false)}>لا، خليه</Button>
            </>
          ) : <Button look="danger" onClick={() => setConfirm(true)}>احذف</Button>)}
        </div>
      </div>
    );
  }

  const year = (i: Json) => i.year ?? 0;
  const rows = section.key === "publications" || section.key === "awards" ? [...items].sort((a, b) => year(b) - year(a)) : items;
  const seen = rows.filter((i) => JSON.stringify([section.title!(i), section.sub?.(i), i.title]).toLowerCase().includes(q.trim().toLowerCase()));
  const move = (i: number, d: number) => { const n = [...items]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); onChange(n); };
  const add = () => { const n = section.create!(); onChange([n, ...items]); setQ(""); setOpenId(n.id); };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {!section.fixed && <Button look="main" onClick={add}>+ أضف {section.one}</Button>}
        {items.length > 7 && <input type="search" aria-label="ابحث بالقائمة" placeholder="ابحث…" value={q} onChange={(e) => setQ(e.target.value)} className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-ink/20 bg-vellum px-3.5 text-body placeholder:text-ink/35 focus:border-temper focus:outline-none sm:max-w-xs" />}
        <span className="text-note text-nickel">{q ? `${seen.length} من ${items.length}` : `العدد: ${items.length}`}</span>
      </div>
      <ul className="divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-vellum-deep">
        {seen.map((i) => {
          const at = items.indexOf(i);
          const bad = Object.keys(problems(section, i)).length > 0;
          const badge = section.badge?.(i);
          return (
            <li key={i.id} className="flex items-stretch">
              <button type="button" onClick={() => setOpenId(i.id)} className={`flex min-w-0 flex-1 items-center gap-4 px-4 py-3.5 text-start transition-colors hover:bg-ink/[0.04] ${ring}`}>
                {section.key === "gallery" && (
                  <span className="h-14 w-16 flex-none overflow-hidden bg-vellum">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {i.src && <img src={assetPath(i.src)} alt="" loading="lazy" className="h-full w-full object-cover" />}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold leading-snug text-ink" dir="auto">{section.title!(i) || <span className="text-nickel">{section.one} بدون اسم</span>}</span>
                  {section.sub && <span className="mt-1 block truncate text-note text-nickel">{section.sub(i)}</span>}
                </span>
                {badge && <span className="flex-none rounded-full border border-temper/50 px-2 py-0.5 text-note text-temper-text">{badge}</span>}
                {bad && <span className="flex-none rounded-full border border-[#E5766B]/60 px-2 py-0.5 text-note text-[#F0958B]">ناقص</span>}
              </button>
              {section.ordered && !q && (
                <span className="flex flex-none items-center border-s border-ink/10">
                  <Button look="quiet" aria-label={`ارفع ${section.title!(i)}`} disabled={at === 0} onClick={() => move(at, -1)}><Arrow up /></Button>
                  <Button look="quiet" aria-label={`نزّل ${section.title!(i)}`} disabled={at === items.length - 1} onClick={() => move(at, 1)}><Arrow /></Button>
                </span>
              )}
            </li>
          );
        })}
        {!seen.length && <li className="px-4 py-8 text-body text-nickel">{q ? "ما في نتيجة. جرّب كلمة أقصر." : `ما في بنود لسّا. ابدأ بزر «أضف ${section.one}».`}</li>}
      </ul>
    </div>
  );
}

const STEPS: { value: SizeStep; label: string }[] = [{ value: "small", label: "صغير" }, { value: "normal", label: "عادي" }, { value: "large", label: "كبير" }];
const HOME: Record<HomeSection, { label: string; note: string }> = {
  figures: { label: "الأرقام", note: "عدد الأعمال والمساقات" },
  areas: { label: "مجالات البحث", note: "أسماء المحاور وعدد أبحاث كل واحد" },
  photo: { label: "الصورة العريضة", note: "بتختارها تحت من معرض الصور" },
  journey: { label: "الخريطة والمسيرة", note: "من فلسطين إلى ماليزيا، والعودة" },
  papers: { label: "الأبحاث المختارة", note: "البطاقات اللي بتختارها تحت" },
  contact: { label: "التواصل", note: "البريد الأكاديمي" },
};
const NORMAL: SiteSettings["sizes"] = { name: "normal", titles: "normal", text: "normal" };

function Appearance({ value, works, photos, onChange }: { value: SiteSettings; works: { id: string; title: string; year: number }[]; photos: Json[]; onChange: (v: Json) => void }) {
  const size = (key: keyof SiteSettings["sizes"], label: string, note: string) => (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 py-4 last:border-b-0">
      <div><p className="text-body font-semibold">{label}</p><p className="text-note text-nickel">{note}</p></div>
      <Segments label={label} value={value.sizes[key]} options={STEPS} onChange={(v) => onChange({ ...value, sizes: { ...value.sizes, [key]: v } })} />
    </div>
  );
  const rows = allHomeSections(value.homeSections);
  const move = (i: number, d: number) => { const n = [...rows]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); onChange({ ...value, homeSections: n }); };
  const missing = value.featuredIds.filter((id) => !works.some((w) => w.id === id));
  return (
    <div className="space-y-12">
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-title font-bold">أحجام الخط</h2>
          {!same(value.sizes, NORMAL) && <Button look="quiet" onClick={() => onChange({ ...value, sizes: NORMAL })}>رجّعها عادي</Button>}
        </div>
        <p className="mt-1 text-body text-nickel">بتتغيّر بكل الصفحات مع بعض، وبتضل متناسقة.</p>
        <div className="mt-4 rounded-2xl border border-ink/10 bg-vellum-deep px-5">
          {size("name", "اسم الدكتور", "بأول الصفحة الرئيسية")}
          {size("titles", "العناوين والأرقام", "عناوين الصفحات والأقسام والبنود")}
          {size("text", "النصوص", "الفقرات والتواريخ والتفاصيل")}
        </div>
      </section>
      <section>
        <h2 className="text-title font-bold">أقسام الرئيسية</h2>
        <p className="mt-1 text-body text-nickel">الصورة والاسم والمنصب دايماً بالأول.</p>
        <ul className="mt-4 divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-vellum-deep">
          {rows.map((r, i) => (
            <li key={r.id} className="flex items-center gap-2 ps-5">
              <label className="flex min-h-[64px] flex-1 cursor-pointer items-center gap-4">
                <input type="checkbox" checked={r.visible} onChange={(e) => onChange({ ...value, homeSections: rows.map((x) => (x.id === r.id ? { ...x, visible: e.target.checked } : x)) })} className={`h-5 w-5 accent-[#E0A852] ${ring}`} />
                <span className={r.visible ? "" : "opacity-50"}><span className="block text-body font-semibold">{HOME[r.id].label}</span><span className="block text-note text-nickel">{r.visible ? HOME[r.id].note : "مخفي"}</span></span>
              </label>
              <Button look="quiet" aria-label={`ارفع ${HOME[r.id].label}`} disabled={i === 0} onClick={() => move(i, -1)}><Arrow up /></Button>
              <Button look="quiet" aria-label={`نزّل ${HOME[r.id].label}`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}><Arrow /></Button>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-title font-bold">الصورة العريضة</h2>
        <p className="mb-4 mt-1 text-body text-nickel">من الصور الموافق على نشرها بالمعرض. الأنسب صورة عريضة.</p>
        <div role="radiogroup" aria-label="الصورة العريضة" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.filter((p) => p.approved && p.src).map((p, i) => {
            const on = value.homePhotoId ? p.id === value.homePhotoId : i === 0;
            return (
              <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => onChange({ ...value, homePhotoId: p.id })} className={`overflow-hidden rounded-2xl border-2 text-start ${ring} ${on ? "border-temper" : "border-transparent hover:border-ink/30"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={assetPath(p.src)} alt="" loading="lazy" className="aspect-[2/1] w-full object-cover" />
                <span className="block truncate bg-vellum-deep px-3 py-2 text-note">{p.caption?.ar}</span>
              </button>
            );
          })}
        </div>
      </section>
      <section>
        <h2 className="text-title font-bold">الأبحاث المختارة</h2>
        <p className="mb-4 mt-1 text-body text-nickel">ثلاثة أبحاث بتظهر بالرئيسية، بالترتيب اللي بتختارها فيه.</p>
        <WorksPicker works={works} max={3} value={value.featuredIds.filter((id) => !missing.includes(id))} onChange={(v) => onChange({ ...value, featuredIds: v })} />
      </section>
    </div>
  );
}
