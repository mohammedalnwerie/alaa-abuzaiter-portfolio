import React from "react";
import Link from "next/link";
import { Locale } from "@/content/types";
import { educationData, careerData } from "@/content/academic-journey";
import { MAP_W, MAP_DOTS, PIN_GAZA, PIN_JOHOR } from "@/content/journey-map-dots";

// Journey map: Gaza, Palestine → Johor, Malaysia → Gaza, Palestine.
// Server-rendered dot map (land from Natural Earth, see journey-map-dots.ts). Motion is CSS:
// the arc draws, pins drop in and pulse, a dot travels the route (hidden under reduced motion).
// Every entry is taken from academic-journey.ts (CV 2026). The map is never mirrored in RTL.

const startKey = (p: string) => {
  const [m, y] = (p.match(/(\d{1,2})\/(\d{4})/)?.slice(1) ?? [1, p.match(/\d{4}/)?.[0]]).map(Number);
  return y * 12 + m;
};

const journeySteps = () => [
  {
    id: "gaza-1",
    place: { en: "Gaza, Palestine", ar: "غزة، فلسطين" },
    years: "2005 – 2011",
    edu: ["edu-bsc"],
    career: ["career-copymax-engineer"],
  },
  {
    id: "johor",
    place: { en: "Johor, Malaysia", ar: "جوهور، ماليزيا" },
    years: "2011 – 2016",
    edu: ["edu-msc", "edu-phd"],
    career: ["career-ra-utm"],
  },
  {
    id: "gaza-2",
    place: { en: "Gaza, Palestine", ar: "غزة، فلسطين" },
    years: "2017 –",
    edu: [],
    // every full-time post since 2017, oldest first, so new posts appear by themselves
    career: careerData
      .filter((c) => !c.isPartTime && Number(c.period.match(/\d{4}/)?.[0]) >= 2017)
      .sort((a, b) => startKey(a.period) - startKey(b.period))
      .map((c) => c.id),
  },
];

const VB_Y = 3;
const VB_H = 42;

/** The dots, the drawn arc, the two pins and the traveller. Never mirrored in RTL. */
function MapDrawing({ label, className }: { label: string; className: string }) {
  const [gx, gy] = PIN_GAZA;
  const [jx, jy] = PIN_JOHOR;
  const route = `M ${gx} ${gy} Q 38 -8 ${jx} ${jy}`;
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < MAP_DOTS.length; i += 2) dots.push(<circle key={i} cx={MAP_DOTS[i]} cy={MAP_DOTS[i + 1]} r={0.2} />);
  return (
    <svg viewBox={`0 ${VB_Y} ${MAP_W} ${VB_H}`} preserveAspectRatio="xMidYMid meet" className={className} role="img" aria-label={label}>
      <g className="jm-dot">{dots}</g>
      <path d={route} pathLength={1} fill="none" stroke="rgb(var(--c-temper))" strokeWidth={0.4} strokeLinecap="round" className="jm-arc" />
      {[{ x: gx, y: gy, d: "0.2s" }, { x: jx, y: jy, d: "1.9s" }].map((p) => (
        <g key={p.x} style={{ ["--d" as string]: p.d }}>
          <circle cx={p.x} cy={p.y} r={0.9} fill="rgb(var(--c-temper))" className="jm-ring" />
          <circle cx={p.x} cy={p.y} r={1.05} fill="rgb(var(--c-temper))" className="jm-pin" />
        </g>
      ))}
      <circle r={0.6} fill="rgb(var(--c-ink))" className="jm-traveller">
        <animateMotion dur="7s" repeatCount="indefinite" path={route} keyPoints="0;1;1;0;0" keyTimes="0;0.42;0.5;0.92;1" calcMode="linear" />
      </circle>
    </svg>
  );
}

// `wide` (home): the map fills the screen and each stop is written where it happened.
// Otherwise (journey page): the map alone, since the full timeline follows it.
export function JourneyMap({ locale, wide = false, more }: { locale: Locale; wide?: boolean; more?: { href: string; label: string } }) {
  const isAr = locale === "ar";
  const label = isAr ? "خريطة: غزة، فلسطين وجوهور، ماليزيا" : "Map: Gaza, Palestine and Johor, Malaysia";

  if (!wide) {
    return (
      <div className="jm panel overflow-hidden" data-reveal>
        <MapDrawing label={label} className="block h-auto w-full" />
      </div>
    );
  }

  const stops = journeySteps().map((s) => {
    const degrees = s.edu.map((id) => educationData.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => Boolean(e));
    const office = s.career.map((id) => careerData.find((c) => c.id === id)).filter((c) => c?.isCurrent).at(-1);
    const lines = degrees.length ? degrees.map((e) => (isAr ? e.degreeAr : e.degreeEn)) : office ? [isAr ? office.roleAr : office.roleEn] : [];
    return { ...s, lines, years: s.years.endsWith("–") ? `${s.years} ${isAr ? "حتى الآن" : "present"}` : s.years };
  });

  return (
    <section className="jm jm-wide" data-reveal>
      <MapDrawing label={label} className="jm-map" />
      <div className="wrap jm-head">
        <h2 className="home-h2">{isAr ? "غزة، جوهور، غزة" : "Gaza, Johor, Gaza"}</h2>
        {more && (
          <Link href={more.href} className="group mt-3 inline-flex items-center gap-2 font-display text-body font-semibold text-temper-text hover:text-temper-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-temper">
            {more.label} <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1">{isAr ? "←" : "→"}</span>
          </Link>
        )}
      </div>
      <ol className="wrap jm-stops">
        {stops.map((s, i) => (
          <li key={s.id} className={`jm-stop jm-stop--${s.id} jm-card`} style={{ ["--d" as string]: `${[0.5, 2, 2.5][i]}s` }}>
            <p className="font-display text-body font-semibold text-temper-text">{s.years}</p>
            <h3 className="font-display text-title font-bold leading-snug">{s.place[locale]}</h3>
            {s.lines.map((l) => <p key={l} className="mt-1 text-body leading-snug text-ink-soft">{l}</p>)}
          </li>
        ))}
      </ol>
    </section>
  );
}
