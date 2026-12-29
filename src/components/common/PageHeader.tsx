import React from "react";
import { Locale } from "@/content/types";

// Page opening: a large plain title in the light that falls behind him on the home stage.
// Optional `aside` (stats, actions) sits on the inline-end side on large screens.
export function PageHeader({ locale, title, lede, aside }: { locale: Locale; path?: string; title: React.ReactNode; lede?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <header className="lit nav-gap" style={{ ["--lit-x" as string]: locale === "ar" ? "78%" : "22%" }}>
      <div className="wrap flex flex-col gap-x-16 gap-y-9 pb-14 pt-12 sm:pb-20 sm:pt-20 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[46rem]">
          <h1 className="page-title hero-in font-bold">{title}</h1>
          {lede && <p className="hero-in mt-4 max-w-[40rem] text-lead font-normal leading-[1.65] text-ink-soft" style={{ ["--d" as string]: "110ms" }}>{lede}</p>}
        </div>
        {aside && <div className="hero-in w-full lg:w-auto lg:min-w-[26rem]" style={{ ["--d" as string]: "190ms" }}>{aside}</div>}
      </div>
    </header>
  );
}
