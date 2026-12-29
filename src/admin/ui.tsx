"use client";

import React, { useEffect, useRef } from "react";

export const ring = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temper";
const base = `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-body font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${ring}`;
const looks = {
  main: "bg-temper text-oncopper hover:bg-temper-light",
  line: "border border-ink/25 text-ink hover:border-ink/60 hover:bg-ink/5",
  quiet: "px-3 text-nickel hover:bg-ink/5 hover:text-ink",
  danger: "border border-[#E5766B]/50 text-[#F0958B] hover:bg-[#E5766B]/10",
};

export function Button({ look = "line", className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof looks }) {
  return <button type="button" {...p} className={`${base} ${looks[look]} ${className}`} />;
}

export const inputCls = (bad?: boolean) =>
  `w-full rounded-xl border bg-vellum px-3.5 py-2.5 text-body text-ink placeholder:text-ink/35 transition-colors focus:border-temper focus:outline-none ${bad ? "border-[#E5766B]" : "border-ink/20 hover:border-ink/35"}`;

export function Segments<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex overflow-hidden rounded-xl border border-ink/20">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-[44px] border-e border-ink/15 px-4 text-body font-semibold transition-colors last:border-e-0 ${ring} ${value === o.value ? "bg-temper text-vellum" : "text-ink/80 hover:bg-ink/5"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-[22px] bg-vellum-deep p-0 text-ink backdrop:bg-black/70 ${wide ? "max-w-3xl" : "max-w-xl"}`}
    >
      <div className="p-5 sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="font-text text-title font-bold leading-snug">{title}</h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className={`-me-2 -mt-1 flex h-11 w-11 flex-none items-center justify-center text-nickel hover:text-ink ${ring}`}>
            <svg viewBox="0 0 14 14" className="h-4 w-4" aria-hidden><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Note({ tone = "info", children }: { tone?: "info" | "bad" | "good"; children: React.ReactNode }) {
  const c = { info: "border-temper/50 text-ink/85", bad: "border-[#E5766B]/60 text-[#F3B0A8]", good: "border-[#6FBF8B]/60 text-[#A9DDBB]" }[tone];
  return <div role={tone === "bad" ? "alert" : "status"} className={`border-s-2 ${c} bg-ink/[0.03] px-4 py-3 text-body leading-relaxed`}>{children}</div>;
}

export function Arrow({ up }: { up?: boolean }) {
  return <svg viewBox="0 0 12 12" className={`h-3.5 w-3.5 ${up ? "" : "rotate-180"}`} aria-hidden><path d="M6 10V2M2.5 5.5L6 2l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
