import React from "react";
import Link from "next/link";
import { Locale } from "@/content/types";
import { educationData, careerData } from "@/content/academic-journey";
import { MAP_W, MAP_DOTS, PIN_GAZA, PIN_JOHOR } from "@/content/journey-map-dots";

// Journey map: Gaza, Palestine → Johor, Malaysia → Gaza, Palestine.
// Server-rendered dot map (land from Natural Earth, see journey-map-dots.ts). Motion is CSS:
// the way out and the way back draw, each stop lights up as the line reaches it, and a dot
// travels the round trip (hidden under reduced motion).
// Every entry is taken from academic-journey.ts (CV 2026). The map is never mirrored in RTL.

const startKey = (p: string) => {
  const [m, y] = (p.match(/(\d{1,2})\/(\d{4})/)?.slice(1) ?? [1, p.match(/\d{4}/)?.[0]]).map(Number);
  return y * 12 + m;
};

const isOffice = (role?: string) => /^(Dean|Head|Vice|President|Director)/i.test(role ?? "");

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

const VB_Y = 2;
const VB_H = 42;
const [GX, GY] = PIN_GAZA;
const [JX, JY] = PIN_JOHOR;
// Out over Asia, back over the Indian Ocean
const OUT = `M ${GX} ${GY} Q 38 -8 ${JX} ${JY}`;
const BACK = `M ${JX} ${JY} Q 30 40 ${GX} ${GY}`;
const ROUND_TRIP = `${OUT} Q 30 40 ${GX} ${GY}`;

const quadLength = (cx: number, cy: number) => {
  let sum = 0;
  let [px, py] = [GX, GY];
  for (let i = 1; i <= 60; i++) {
    const t = i / 60;
    const x = (1 - t) ** 2 * GX + 2 * t * (1 - t) * cx + t * t * JX;
    const y = (1 - t) ** 2 * GY + 2 * t * (1 - t) * cy + t * t * JY;
    sum += Math.hypot(x - px, y - py);
    [px, py] = [x, y];
  }
  return sum;
};
/** Where Johor falls on the round trip, 0–1 */
const HALFWAY = (quadLength(38, -8) / (quadLength(38, -8) + quadLength(30, 40))).toFixed(3);

const at = (x: number, y: number) => ({ left: `${((x / MAP_W) * 100).toFixed(2)}%`, top: `${(((y - VB_Y) / VB_H) * 100).toFixed(2)}%` });

/** Dots that fade out at every edge, the way out, the way back, two pins and the traveller. Never mirrored in RTL. */
function MapDrawing({ label, names }: { label: string; names?: { gaza: string; johor: string } }) {
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < MAP_DOTS.length; i += 2) dots.push(<circle key={i} cx={MAP_DOTS[i]} cy={MAP_DOTS[i + 1]} r={0.2} />);
  const viewBox = `0 ${VB_Y} ${MAP_W} ${VB_H}`;
  return (
    <div className="jm-canvas" dir="ltr">
      <svg viewBox={viewBox} className="jm-dots" aria-hidden>{dots}</svg>
      <svg viewBox={viewBox} className="jm-lines" role="img" aria-label={label}>
        <path d={BACK} pathLength={1} fill="none" stroke="rgb(var(--c-temper))" strokeWidth={0.36} strokeLinecap="round" className="jm-arc jm-arc--back" />
        <path d={OUT} pathLength={1} fill="none" stroke="rgb(var(--c-temper))" strokeWidth={0.36} strokeLinecap="round" className="jm-arc" />
        {[{ x: GX, y: GY, d: "0.2s" }, { x: JX, y: JY, d: "1.4s" }].map((p) => (
          <g key={p.x} style={{ ["--d" as string]: p.d }}>
            <circle cx={p.x} cy={p.y} r={0.9} fill="rgb(var(--c-temper))" className="jm-ring" />
            <circle cx={p.x} cy={p.y} r={1.05} fill="rgb(var(--c-temper))" className="jm-pin" />
          </g>
        ))}
        <circle r={0.6} fill="rgb(var(--c-ink))" className="jm-traveller">
          <animateMotion dur="9s" repeatCount="indefinite" path={ROUND_TRIP} keyPoints={`0;${HALFWAY};${HALFWAY};1;1`} keyTimes="0;0.4;0.5;0.9;1" calcMode="linear" />
        </circle>
      </svg>
      {names && (
        <>
          <span className="jm-name jm-name--gaza" style={at(GX, GY)}>{names.gaza}</span>
          <span className="jm-name jm-name--johor" style={at(JX, JY)}>{names.johor}</span>
        </>
      )}
    </div>
  );
}

// `wide` (home): heading beside the map, then the three stops in order under it.
// Otherwise (career page): the map alone, since the full timeline follows it.
export function JourneyMap({ locale, wide = false, more }: { locale: Locale; wide?: boolean; more?: { href: string; label: string } }) {
  const isAr = locale === "ar";
  const label = isAr ? "خريطة: من غزة، فلسطين إلى جوهور، ماليزيا والعودة" : "Map: from Gaza, Palestine to Johor, Malaysia and back";

  if (!wide) {
    return (
      <div className="jm panel overflow-hidden" data-reveal>
        <MapDrawing label={label} />
      </div>
    );
  }

  const stops = journeySteps().map((s) => {
    const degrees = s.edu.map((id) => educationData.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => Boolean(e));
    // the post he holds now: his current office, else his latest current appointment
    const post = s.career.map((id) => careerData.find((c) => c.id === id)).filter((c) => c?.isCurrent).sort((a, b) => Number(isOffice(b?.roleEn)) - Number(isOffice(a?.roleEn))).at(0);
    const now = degrees.length === 0 && Boolean(post);
    const lines = degrees.length ? degrees.map((e) => (isAr ? e.degreeAr : e.degreeEn)) : post ? [isAr ? post.roleAr : post.roleEn] : [];
    const since = now ? post?.period.match(/\d{4}/)?.[0] : undefined;
    return { ...s, lines, now, since, years: s.years.endsWith("–") ? `${s.years} ${isAr ? "حتى الآن" : "present"}` : s.years };
  });

  return (
    <section className="jm wrap pt-10 sm:pt-14" data-reveal>
      <div className="grid grid-cols-1 items-center gap-x-10 gap-y-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="home-h2">{isAr ? "من فلسطين إلى ماليزيا، والعودة" : "Palestine to Malaysia, and back"}</h2>
          {more && (
            <Link href={more.href} className="group mt-4 inline-flex items-center gap-2 font-display text-body font-semibold text-temper-text hover:text-temper-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-temper">
              {more.label} <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1">{isAr ? "←" : "→"}</span>
            </Link>
          )}
        </div>
        <div className="lg:col-span-8">
          <MapDrawing label={label} names={{ gaza: isAr ? "غزة، فلسطين" : "Gaza, Palestine", johor: isAr ? "جوهور، ماليزيا" : "Johor, Malaysia" }} />
        </div>
      </div>
      <ol className="jm-stops">
        {stops.map((s, i) => (
          <li key={s.id} className={`jm-stop ${s.now ? "jm-stop--now" : ""}`} style={{ ["--d" as string]: `${[0.3, 1.5, 2.7][i]}s` }}>
            <p className="font-display text-body font-semibold text-temper-text">{s.years}</p>
            {s.lines.map((l) => (
              <h3 key={l} className={`mt-1.5 font-display font-bold leading-snug text-ink ${s.now ? "text-title" : "text-lead"}`}>{l}</h3>
            ))}
            <p className="mt-2 text-body text-nickel">
              {s.place[locale]}
              {s.since && !s.years.startsWith(s.since) && (isAr ? `، في المنصب منذ ${s.since}` : `, in office since ${s.since}`)}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
