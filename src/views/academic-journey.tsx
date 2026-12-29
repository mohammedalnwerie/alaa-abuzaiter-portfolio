import React from "react";
import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { JourneyMap } from "@/components/home/JourneyMap";
import { RevealController } from "@/components/home/RevealController";
import { Locale, LocalizedString } from "@/content/types";
import { educationData, careerData } from "@/content/academic-journey";
import { leadershipRoles } from "@/content/leadership";
import { getDictionary } from "@/content/translations";
import { countAr, countEn } from "@/lib/count";
import { durationText, parsePeriod, point } from "@/lib/period";

// Career and leadership (docs/DESIGN_DIRECTION.md): one timeline, newest first, grouped by place.
// It joins degrees, appointments and administrative offices, so each post is listed once.
// Dates are as written in the CV and overlaps are kept. Part-time posts whose continuation he has
// not confirmed say "ongoing according to the CV" and are never marked as current.

interface JourneyPageProps {
  params: Promise<{ locale: string }>;
}

type Kind = "degree" | "research" | "academic" | "administrative" | "part-time" | "industry";

const KIND_BY_ID: Record<string, Kind> = {
  "career-ra-utm": "research",
  "career-copymax-trainee": "industry",
  "career-copymax-engineer": "industry",
};

const KIND_LABEL: Record<Kind, LocalizedString> = {
  degree: { en: "Degree", ar: "درجة علمية" },
  research: { en: "Research", ar: "عمل بحثي" },
  academic: { en: "Academic appointment", ar: "تعيين أكاديمي" },
  administrative: { en: "Administrative office", ar: "منصب إداري" },
  "part-time": { en: "Part-time appointment", ar: "تعيين غير متفرغ" },
  industry: { en: "Engineering work", ar: "عمل هندسي" },
};

const GAZA = { en: "Gaza, Palestine", ar: "غزة، فلسطين" };
// Newest first. An entry belongs to the chapter its start date falls in.
const CHAPTERS: { id: string; place: LocalizedString; from: number; years: LocalizedString }[] = [
  { id: "gaza-2017", place: GAZA, from: 2017, years: { en: "2017 – present", ar: "2017 – حتى الآن" } },
  { id: "johor-2011", place: { en: "Johor, Malaysia", ar: "جوهور، ماليزيا" }, from: 2011, years: { en: "2011 – 2016", ar: "2011 – 2016" } },
  { id: "gaza-2005", place: GAZA, from: 0, years: { en: "2005 – 2011", ar: "2005 – 2011" } },
];
// Started in 2009, before Johor, and ran until August 2011.
const isGazaFirst = (start: number) => start < 2011;

type Entry = {
  id: string;
  title: string;
  place: string;
  period: string;
  grade?: string;
  kind: Kind;
  current: boolean;
  unconfirmed: boolean;
  start: number;
  end: number;
};

export default async function JourneyPage({ params }: JourneyPageProps) {
  const resolvedParams = await params;
  const locale = (resolvedParams.locale === "en" ? "en" : "ar") as Locale;
  const dict = getDictionary(locale);
  const isAr = locale === "ar";
  const L = (en: string, ar: string) => (isAr ? ar : en);

  const display = "font-display";
  const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-temper";
  const arrow = isAr ? "←" : "→";
  const localPeriod = (p: string) => p.replace(/Currently|Now/i, isAr ? "حتى الآن" : "present");

  const degrees: Entry[] = educationData.map((e) => ({
    id: e.id,
    title: isAr ? e.degreeAr : e.degreeEn,
    place: e.institution[locale],
    period: e.period,
    grade: e.gradeNote?.[locale],
    kind: "degree",
    current: false,
    unconfirmed: false,
    ...parsePeriod(e.period),
  }));

  const offices: Entry[] = leadershipRoles.map((r) => ({
    id: r.id,
    title: r.title[locale],
    place: r.institution[locale],
    period: localPeriod(`${r.startDate} – ${r.isCurrent ? "Currently" : r.endDate}`),
    kind: "administrative",
    current: r.isCurrent,
    unconfirmed: false,
    start: point(r.startDate, false),
    end: r.isCurrent ? point("now", true) : point(r.endDate, true),
  }));

  // The CV lists each office among the appointments too; those rows are the same post.
  const posts: Entry[] = careerData
    .map((c): Entry => ({
      id: c.id,
      title: isAr ? c.roleAr : c.roleEn,
      place: c.institution[locale],
      period: localPeriod(c.period),
      kind: c.isPartTime ? "part-time" : c.kind ?? KIND_BY_ID[c.id] ?? "academic",
      current: !!c.isCurrent && (!c.isPartTime || !!c.confirmed),
      unconfirmed: !!c.isPartTime && !!c.isCurrent && !c.confirmed,
      ...parsePeriod(c.period),
    }))
    .filter((p) => !offices.some((o) => p.kind !== "part-time" && Math.abs(o.start - p.start) < 0.01));

  const entries = [...degrees, ...offices, ...posts].sort((a, b) => b.start - a.start || b.end - a.end);
  const chapters = CHAPTERS.map((c, i) => ({
    ...c,
    items: entries.filter((e) => (isGazaFirst(e.start) ? i === CHAPTERS.length - 1 : e.start >= c.from && (i === 0 || e.start < CHAPTERS[i - 1].from))),
  })).filter((c) => c.items.length > 0);

  const lead = offices.filter((o) => o.current).sort((a, b) => b.start - a.start)[0];
  const since = Math.floor(Math.min(...offices.map((o) => o.start)));

  const node = (e: Entry) =>
    e.current ? "bg-temper" : e.kind === "degree" ? "bg-vellum ring-2 ring-inset ring-anneal" : e.kind === "industry" || e.unconfirmed ? "bg-nickel" : "bg-anneal";

  const meta = (e: Entry) => (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-note text-nickel">
      <span>{e.period}</span>
      {e.kind === "administrative" && <span>{durationText(e.start, e.end, isAr)}</span>}
      <span className={`rounded-full px-2.5 py-0.5 ${e.current ? "bg-temper font-semibold text-oncopper" : "bg-ink/10 text-ink-soft"}`}>
        {e.current ? L("Current", "الحالي") : KIND_LABEL[e.kind][locale]}
      </span>
    </p>
  );

  return (
    <div className="bg-paper text-ink">
      <RevealController />
      <PageHeader
        locale={locale}
        title={L("Career and leadership", "المسيرة والمناصب")}
        lede={
          isAr
            ? `${countAr(offices.length, { one: "منصب إداري واحد", two: "منصبان إداريان", few: "مناصب إدارية", many: "منصباً إدارياً" })} منذ ${since}، و${countAr(degrees.length, { one: "درجة علمية واحدة", two: "درجتان علميتان", few: "درجات علمية", many: "درجة علمية" })} من غزة، فلسطين وجوهور، ماليزيا.`
            : `${countEn(offices.length, "administrative office")} since ${since}, and ${countEn(degrees.length, "degree")} from Gaza, Palestine and Johor, Malaysia.`
        }
        aside={<div className="lg:w-[26rem]"><JourneyMap locale={locale} /></div>}
      />

      <div className="wrap space-y-4 pb-20">
        {chapters.map((c) => (
          <section
            key={c.id}
            id={c.id}
            aria-labelledby={`${c.id}-title`}
            className="panel scroll-mt-24 grid grid-cols-1 gap-x-10 gap-y-7 p-5 sm:p-8 lg:grid-cols-[230px_minmax(0,1fr)]"
          >
            <div>
              <div className="lg:sticky lg:top-28">
                <h2 id={`${c.id}-title`} className={`${display} text-title font-bold leading-tight text-ink`}>{c.place[locale]}</h2>
                <p className="mt-1 text-body text-temper-text">{c.years[locale]}</p>
              </div>
            </div>

            <ol className="relative ms-[5px] border-s border-ink/15">
              {c.items.map((e) => {
                const isLead = e.id === lead?.id;
                const isOffice = e.kind === "administrative";
                return (
                  <li key={e.id} id={isLead ? "leadership" : undefined} className={`relative scroll-mt-28 ps-7 last:pb-1 ${isLead ? "pb-12" : "pb-8"}`} data-reveal>
                    <span aria-hidden className={`absolute -start-[6px] top-[5px] h-[11px] w-[11px] rounded-full ${node(e)}`} />
                    {meta(e)}
                    <h3 className={`${display} mt-2 text-ink ${isLead ? "max-w-[44rem] text-head font-bold leading-[1.25]" : isOffice ? "text-title font-bold leading-snug" : "text-lead font-semibold leading-snug"}`}>
                      {e.title}
                    </h3>
                    <p className={`mt-1 text-nickel ${isLead ? "text-lead" : "text-body"}`}>{e.place}</p>
                    {e.grade && <p className="mt-1 text-body text-temper-text">{e.grade}</p>}
                    {e.unconfirmed && <p className="mt-1 text-note text-nickel">{L("Ongoing according to the CV", "مستمر حسب السيرة الذاتية")}</p>}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}

        <div className="pt-8">
          <Link href={`/${locale}/cv`} className={`${display} ${focus} text-body font-semibold underline decoration-temper decoration-2 underline-offset-[6px]`}>
            {dict.nav.cv} <span aria-hidden>{arrow}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
