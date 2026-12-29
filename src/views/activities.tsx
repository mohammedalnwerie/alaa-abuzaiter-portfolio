import React from "react";
import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { RevealController } from "@/components/home/RevealController";
import { Locale } from "@/content/types";
import { awardsData, workshopsData, yearInferredNote } from "@/content/awards";
import { getDictionary } from "@/content/translations";
import { countAr, countEn } from "@/lib/count";

// Awards and training on one page (docs/DESIGN_DIRECTION.md). Awards first, newest first; then the
// courses in the panel's order. Only what the CV gives is shown: a missing year or organiser is
// left out, and an inferred award year keeps its mark.

interface ActivitiesPageProps {
  params: Promise<{ locale: string }>;
}

export default async function ActivitiesPage({ params }: ActivitiesPageProps) {
  const resolvedParams = await params;
  const locale = (resolvedParams.locale === "en" ? "en" : "ar") as Locale;
  const dict = getDictionary(locale);
  const isAr = locale === "ar";
  const L = (en: string, ar: string) => (isAr ? ar : en);

  const display = "font-display";
  const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-temper";
  const arrow = isAr ? "←" : "→";
  const awards = [...awardsData].sort((a, b) => b.year - a.year);
  const inferred = awards.some((a) => a.yearInferred);

  return (
    <div className="bg-paper text-ink">
      <RevealController />
      <PageHeader
        locale={locale}
        title={L("Awards and training", "الجوائز والتدريب")}
        lede={
          isAr
            ? `${countAr(awards.length, { one: "تكريم واحد", two: "تكريمان", few: "تكريمات", many: "تكريماً" })} و${countAr(workshopsData.length, { one: "دورة واحدة", two: "دورتان", few: "دورات وورش", many: "دورة وورشة" })}.`
            : `${countEn(awards.length, "honour")} and ${countEn(workshopsData.length, "training course")}.`
        }
      />

      <div className="wrap space-y-20 pb-24 pt-4 sm:space-y-28">
        <section id="awards" aria-label={L("Awards", "الجوائز")}>
          <ol className="grid grid-cols-1 gap-x-12 gap-y-12 md:grid-cols-3">
            {awards.map((a, i) => {
              const org = a.organization[locale];
              const place = a.location?.[locale];
              return (
                <li key={a.id} data-reveal style={{ ["--rd" as string]: `${i * 90}ms` }}>
                  <p className="paper-year font-display font-semibold text-temper">
                    {a.year}
                    {a.yearInferred && <span className="align-top text-[0.5em]" aria-hidden>*</span>}
                  </p>
                  <h2 className={`${display} mt-4 text-title font-bold leading-snug`}>{a.title[locale]}</h2>
                  <p className="mt-2 text-body leading-relaxed text-nickel">
                    {org}
                    {place && !org.includes(place) ? `${isAr ? "، " : ", "}${place}` : ""}
                  </p>
                </li>
              );
            })}
          </ol>
          {inferred && <p className="mt-10 text-note text-nickel">{yearInferredNote[locale]}</p>}
        </section>

        <section id="training" aria-labelledby="training-title">
          <h2 id="training-title" className="home-h2" data-reveal>{L("Professional development", "التطوير المهني")}</h2>
          <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {workshopsData.map((w, i) => (
              <li key={w.id} className="panel p-5 sm:p-7" data-reveal style={{ ["--rd" as string]: `${(i % 2) * 70}ms` }}>
                <h3 className={`${display} text-lead font-semibold leading-snug`}>{w.title[locale]}</h3>
                {(w.organizer || w.year) && (
                  <p className="mt-2 text-body text-nickel">{[w.organizer?.[locale], w.year].filter(Boolean).join(" · ")}</p>
                )}
              </li>
            ))}
          </ul>
        </section>

        <Link href={`/${locale}/cv`} className={`${display} ${focus} inline-block text-body font-semibold underline decoration-temper decoration-2 underline-offset-[6px]`}>
          {dict.nav.cv} <span aria-hidden>{arrow}</span>
        </Link>
      </div>
    </div>
  );
}
