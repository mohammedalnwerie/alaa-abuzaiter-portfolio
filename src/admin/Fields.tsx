"use client";

import React, { useId, useState } from "react";
import { assetPath } from "@/lib/asset";
import { supabase } from "./db";
import type { Json } from "./store";
import { biValue, get, PERIOD, set, type Field } from "./sections";
import { preparePhoto } from "./util";
import { Arrow, Button, inputCls, ring } from "./ui";

type Props = { field: Field; item: Json; onChange: (next: Json) => void; error?: string; works: { id: string; title: string; year: number }[] };

const MONTHS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];

export function FieldInput({ field: f, item, onChange, error, works }: Props) {
  const uid = useId();
  const value = get(item, f.key);
  const write = (v: Json) => onChange(set(item, f.key, v));
  const described = [error && `${uid}-e`, f.help && `${uid}-h`].filter(Boolean).join(" ") || undefined;
  const aria = { "aria-invalid": !!error || undefined, "aria-describedby": described };
  const optional = (v: string) => (v === "" && !f.required ? undefined : v);
  let control: React.ReactNode;
  let single = false;

  if (f.type === "text") {
    single = true;
    control = <input id={uid} {...aria} type="text" dir={f.ltr ? "ltr" : "rtl"} value={value ?? ""} placeholder={f.placeholder} onChange={(e) => write(optional(e.target.value))} onBlur={(e) => e.target.value !== e.target.value.trim() && write(optional(e.target.value.trim()))} className={inputCls(!!error)} />;
  } else if (f.type === "area") {
    single = true;
    control = <textarea id={uid} {...aria} dir={f.ltr ? "ltr" : "rtl"} rows={f.rows ?? 4} value={value ?? ""} onChange={(e) => write(optional(e.target.value))} className={`${inputCls(!!error)} resize-y leading-relaxed`} />;
  } else if (f.type === "year") {
    single = true;
    control = <input id={uid} {...aria} type="number" inputMode="numeric" dir="ltr" value={value ?? ""} onChange={(e) => write(e.target.value === "" ? null : Number(e.target.value))} className={`${inputCls(!!error)} max-w-[9rem]`} />;
  } else if (f.type === "lines") {
    single = true;
    control = <LinesInput id={uid} aria={aria} ltr={f.ltr} value={value ?? []} onChange={write} bad={!!error} />;
  } else if (f.type === "select") {
    single = true;
    const v = f.fromValue ? f.fromValue(value) : (value ?? "");
    control = (
      <select id={uid} {...aria} value={v} onChange={(e) => write(f.toValue ? f.toValue(e.target.value) : e.target.value)} className={`${inputCls(!!error)} min-h-[46px]`}>
        {!f.options.some((o) => o.value === v) && <option value={v}>اختر…</option>}
        {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  } else if (f.type === "bi") {
    const v = biValue(item, f);
    const put = (side: "ar" | "en", text: string) => {
      if (f.flat) return onChange(set(item, f.flat[side === "ar" ? 0 : 1], text));
      const next = { ...v, [side]: text };
      write(!f.required && !next.ar && !next.en ? undefined : next);
    };
    control = (
      <div className="grid gap-3 md:grid-cols-2">
        {(["ar", "en"] as const).map((side) => {
          const p = { ...aria, "aria-label": `${f.label} (${side === "ar" ? "بالعربي" : "بالإنجليزي"})`, dir: side === "ar" ? "rtl" : "ltr", lang: side, value: v[side], placeholder: side === "ar" ? "بالعربي" : "English", onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => put(side, e.target.value), className: `${inputCls(!!error && !v[side].trim())} ${f.long ? "resize-y leading-relaxed" : ""}` };
          return f.long ? <textarea key={side} {...p} rows={5} /> : <input key={side} {...p} type="text" />;
        })}
      </div>
    );
  } else if (f.type === "bool") {
    return (
      <div className="flex flex-col gap-1">
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-body font-medium text-ink">
          <input type="checkbox" checked={!!value} onChange={(e) => write(e.target.checked || undefined)} className={`h-5 w-5 flex-none accent-[#E0A852] ${ring}`} />
          {f.label}
        </label>
        {f.note && <p className="text-note text-nickel">{f.note}</p>}
      </div>
    );
  } else if (f.type === "biList") {
    control = <BiList value={value ?? []} onChange={write} bad={!!error} />;
  } else if (f.type === "period") {
    control = <PeriodInput f={f} item={item} onChange={onChange} bad={!!error} />;
  } else if (f.type === "image") {
    control = <ImageInput value={value} onChange={write} transparent={f.transparent} removable={!f.required} />;
  } else {
    control = <WorksPicker works={works} value={value ?? []} onChange={write} />;
  }

  const Label = single ? "label" : "p";
  return (
    <div>
      <Label {...(single ? { htmlFor: uid } : {})} className="mb-2 block text-body font-semibold text-ink">
        {f.label}
        {!f.required && f.type !== "works" && f.type !== "select" && <span className="ms-2 text-note font-normal text-nickel">اختياري</span>}
      </Label>
      {control}
      {error && <p id={`${uid}-e`} className="mt-1.5 text-note font-medium text-[#F0958B]">{error}</p>}
      {f.help && <p id={`${uid}-h`} className="mt-1.5 text-note leading-relaxed text-nickel">{f.help}</p>}
    </div>
  );
}

// Keeps the raw text while typing, so a new empty line is not swallowed.
function LinesInput({ id, aria, ltr, value, onChange, bad }: { id: string; aria: object; ltr?: boolean; value: string[]; onChange: (v: string[]) => void; bad: boolean }) {
  const [text, setText] = useState(value.join("\n"));
  const parse = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean);
  if (parse(text).join("\n") !== value.join("\n")) setText(value.join("\n"));
  return <textarea id={id} {...aria} dir={ltr ? "ltr" : "rtl"} rows={Math.min(12, Math.max(3, text.split("\n").length + 1))} value={text} onChange={(e) => { setText(e.target.value); onChange(parse(e.target.value)); }} className={`${inputCls(bad)} resize-y leading-relaxed`} />;
}

function BiList({ value, onChange, bad }: { value: { ar: string; en: string }[]; onChange: (v: Json) => void; bad: boolean }) {
  const move = (i: number, d: number) => { const n = [...value]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); onChange(n); };
  return (
    <div className="space-y-3">
      {value.map((row, i) => (
        <div key={i} className="flex items-start gap-2 rounded-2xl border border-ink/10 bg-ink/[0.02] p-3">
          <div className="grid flex-1 gap-2 md:grid-cols-2">
            {(["ar", "en"] as const).map((s) => <input key={s} type="text" dir={s === "ar" ? "rtl" : "ltr"} lang={s} aria-label={`البند ${i + 1} (${s === "ar" ? "بالعربي" : "بالإنجليزي"})`} value={row[s]} onChange={(e) => onChange(value.map((r, k) => (k === i ? { ...r, [s]: e.target.value } : r)))} className={inputCls(bad && !row[s].trim())} />)}
          </div>
          <div className="flex flex-none flex-col sm:flex-row">
            <Button look="quiet" aria-label="لفوق" disabled={i === 0} onClick={() => move(i, -1)}><Arrow up /></Button>
            <Button look="quiet" aria-label="لتحت" disabled={i === value.length - 1} onClick={() => move(i, 1)}><Arrow /></Button>
            <Button look="quiet" aria-label={`احذف ${row.ar || `البند ${i + 1}`}`} onClick={() => onChange(value.filter((_, k) => k !== i))}>حذف</Button>
          </div>
        </div>
      ))}
      <Button onClick={() => onChange([...value, { ar: "", en: "" }])}>+ أضف بنداً</Button>
    </div>
  );
}

function PeriodInput({ f, item, onChange, bad }: { f: Extract<Field, { type: "period" }>; item: Json; onChange: (n: Json) => void; bad: boolean }) {
  const parse = () => {
    if (f.mode === "dates") {
      const [m1, y1] = String(item.startDate ?? "").split("/");
      const [m2, y2] = item.isCurrent ? [] : String(item.endDate ?? "").split("/");
      return { m1: m1 ?? "", y1: y1 ?? "", m2: m2 ?? "", y2: y2 ?? "", now: !!item.isCurrent };
    }
    const m = String(item.period ?? "").match(PERIOD);
    return { m1: m?.[1]?.padStart(2, "0") ?? "", y1: m?.[2] ?? "", m2: m?.[3]?.padStart(2, "0") ?? "", y2: m?.[4] ?? "", now: !!m?.[5] };
  };
  const [v, setV] = useState(parse);
  const put = (p: Partial<typeof v>) => {
    const n = { ...v, ...p };
    setV(n);
    const point = (m: string, y: string) => (f.months ? (m && y ? `${m}/${y}` : "") : y);
    const a = point(n.m1, n.y1), b = n.now ? "Currently" : point(n.m2, n.y2);
    if (f.mode === "dates") onChange({ ...item, startDate: a, endDate: b, isCurrent: n.now });
    else {
      const next = { ...item, period: a || b ? `${a} – ${b}` : "" };
      if (f.open) { if (n.now) next.isCurrent = true; else { delete next.isCurrent; delete next.confirmed; } }
      onChange(next);
    }
  };
  const point = (label: string, m: "m1" | "m2", y: "y1" | "y2") => (
    <fieldset className="min-w-0" disabled={y === "y2" && v.now}>
      <legend className="mb-1.5 text-note text-nickel">{label}</legend>
      <div className="flex gap-2" dir="ltr">
        {f.months && (
          <select aria-label={`${label}: الشهر`} value={v[m]} onChange={(e) => put({ [m]: e.target.value })} className={`${inputCls(bad && !v[m])} min-h-[46px] w-[5.5rem] disabled:opacity-40`}>
            <option value="">شهر</option>
            {MONTHS.map((x) => <option key={x}>{x}</option>)}
          </select>
        )}
        <input aria-label={`${label}: السنة`} type="text" inputMode="numeric" maxLength={4} placeholder="2025" value={v[y]} onChange={(e) => put({ [y]: e.target.value.replace(/\D/g, "") })} className={`${inputCls(bad && v[y].length !== 4)} w-[6rem] disabled:opacity-40`} />
      </div>
    </fieldset>
  );
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      {point("من", "m1", "y1")}
      {point("إلى", "m2", "y2")}
      {f.open && (
        <label className="flex min-h-[46px] cursor-pointer items-center gap-3 text-body">
          <input type="checkbox" checked={v.now} onChange={(e) => put({ now: e.target.checked })} className={`h-5 w-5 accent-[#E0A852] ${ring}`} /> حتى الآن
        </label>
      )}
    </div>
  );
}

function ImageInput({ value, onChange, transparent, removable }: { value?: string; onChange: (v?: string) => void; transparent?: boolean; removable: boolean }) {
  const [state, setState] = useState<"" | "busy" | string>("");
  const pick = async (file?: File) => {
    if (!file) return;
    setState("busy");
    try {
      const blob = await preparePhoto(file, transparent);
      const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg"}`;
      const { error } = await supabase.storage.from("media").upload(name, blob, { contentType: blob.type, cacheControl: "31536000" });
      if (error) throw error;
      onChange(supabase.storage.from("media").getPublicUrl(name).data.publicUrl);
      setState("");
    } catch (e) {
      setState((e as Error).message === "opaque" ? "هالصورة خلفيتها مش شفافة." : (e as Error).message === "type" ? "اختر صورة JPG أو PNG أو WebP." : "ما انرفعت الصورة. تأكد من الإنترنت وجرّب مرة ثانية.");
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex h-36 w-32 items-center justify-center overflow-hidden rounded-2xl border border-ink/15 bg-vellum">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img src={assetPath(value)} alt="" className={`h-full w-full ${transparent ? "object-contain object-bottom" : "object-cover"}`} /> : <span className="text-note text-nickel">ما في صورة</span>}
      </div>
      <div className="min-w-0 flex-1">
        <label className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-ink/25 px-4 text-body font-semibold hover:border-ink/60 focus-within:outline focus-within:outline-2 focus-within:outline-temper ${state === "busy" ? "pointer-events-none opacity-50" : ""}`}>
          {state === "busy" ? "عم ترفع…" : value ? "غيّر الصورة" : "اختر صورة"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {removable && value && <Button look="quiet" onClick={() => onChange(undefined)}>شيلها</Button>}
        <p className="mt-2 text-note leading-relaxed text-nickel">بنصغّرها وبنشيل بيانات الموقع والجهاز منها قبل الرفع.</p>
        {state && state !== "busy" && <p role="alert" className="mt-1 text-note font-medium text-[#F0958B]">{state}</p>}
      </div>
    </div>
  );
}

export function WorksPicker({ works, value, onChange, max }: { works: Props["works"]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const [q, setQ] = useState("");
  const list = works.filter((w) => `${w.title} ${w.year}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="overflow-hidden rounded-2xl border border-ink/15">
      <input type="search" dir="auto" aria-label="ابحث بالأبحاث" placeholder="ابحث بالعنوان أو السنة" value={q} onChange={(e) => setQ(e.target.value)} className="w-full border-b border-ink/15 bg-transparent px-3.5 py-2.5 text-body placeholder:text-ink/35 focus:border-temper focus:outline-none" />
      <ul className="max-h-72 overflow-y-auto" dir="ltr">
        {list.map((w) => {
          const on = value.includes(w.id);
          return (
            <li key={w.id}>
              <label className={`flex min-h-[44px] cursor-pointer items-start gap-3 px-3.5 py-2.5 text-body leading-snug hover:bg-ink/[0.04] ${on ? "text-ink" : "text-ink/75"}`}>
                <input type="checkbox" checked={on} disabled={!on && !!max && value.length >= max} onChange={() => onChange(on ? value.filter((x) => x !== w.id) : [...value, w.id])} className={`mt-0.5 h-5 w-5 flex-none accent-[#E0A852] ${ring}`} />
                <span><span className="me-2 font-text text-note text-temper-text">{w.year}</span>{w.title}</span>
              </label>
            </li>
          );
        })}
        {!list.length && <li className="px-3.5 py-4 text-body text-nickel" dir="rtl">ما في نتيجة.</li>}
      </ul>
      <p className="border-t border-ink/15 px-3.5 py-2 text-note text-nickel">المختار: {value.length}{max ? ` من ${max}` : ""}</p>
    </div>
  );
}
