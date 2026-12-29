import React from "react";
import Link from "next/link";
import { Locale, Publication } from "@/content/types";
import { profileData } from "@/content/profile";
import { publicationsData } from "@/content/publications";
import { coursesData } from "@/content/courses";
import { researchPillars } from "@/content/research-areas";
import { publishedPhotos } from "@/content/gallery";
import { allHomeSections, siteSettings, type HomeSection } from "@/content/site-settings";
import { RevealController } from "@/components/home/RevealController";
import { CountUp } from "@/components/home/Motion";
import { JourneyMap } from "@/components/home/JourneyMap";
import { countAr, countEn } from "@/lib/count";
import { assetPath } from "@/lib/asset";

// Home, V7 "Stage" (docs/DESIGN_DIRECTION.md): he stands beside his own name, then figures, his
// research areas, the Gaza–Johor map, a photograph, three papers and his address. Sections and order come from the admin panel.

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: HomePageProps) {
  const resolvedParams = await params;
  const locale = (resolvedParams.locale === "en" ? "en" : "ar") as Locale;
  const isAr = locale === "ar";
  const L = (en: string, ar: string) => (isAr ? ar : en);

  const arrow = isAr ? "←" : "→";
  const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-temper";
  const nudge = "transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1";

  const pubs = publicationsData;
  const count = {
    journal: pubs.filter((p) => p.type === "journal").length,
    conference: pubs.filter((p) => p.type === "conference").length,
    total: pubs.length,
  };
  const featured = siteSettings.featuredIds.map((id) => pubs.find((p) => p.id === id)).filter((p): p is Publication => Boolean(p));

  const metrics = [
    { n: count.total, k: L("Published works", "عملاً منشوراً"), href: "/publications" },
    { n: count.journal, k: L("Journal articles", "بحثاً في مجلات"), href: "/publications?type=journal" },
    { n: count.conference, k: L("Conference papers", "أوراق مؤتمرات"), href: "/publications?type=conference" },
    { n: coursesData.length, k: L("Courses taught", "مساقاً دراسياً"), href: "/teaching" },
  ];

  // "… (MEMS & SMA)" is clear without the bracket
  const areas = researchPillars.map((r) => ({ id: r.id, title: r.title[locale].replace(/\s*\([^()]*\)\s*$/, ""), papers: r.relatedPublicationIds.filter((id) => pubs.some((p) => p.id === id)).length }));
  const photos = publishedPhotos();
  const photo = photos.find((p) => p.id === siteSettings.homePhotoId) ?? photos[0];

  const more = `group inline-flex items-center gap-2 font-display text-body font-semibold text-temper-text transition-colors hover:text-temper-light ${focus}`;

  // Sections after the introduction. Order and visibility come from the admin panel (site-settings).
  const sections: Record<HomeSection, React.ReactNode> = {
    figures: (
      <section className="wrap py-14 sm:py-20">
        <ul className="grid grid-cols-2 gap-x-6 gap-y-10 lg:flex lg:justify-between" aria-label={L("Key figures", "أرقام أساسية")}>
          {metrics.map((m, i) => (
            <li key={m.k} data-reveal style={{ ["--rd" as string]: `${i * 80}ms` }}>
              <Link href={`/${locale}${m.href}`} className={`group flex items-end gap-3 sm:gap-4 ${focus}`}>
                <span className="figure font-display font-bold text-ink transition-colors group-hover:text-temper-text">
                  <CountUp to={m.n} />
                </span>
                <span className="max-w-[6.5rem] pb-1 text-body leading-snug text-nickel">{m.k}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ),
    areas: (
      <section className="wrap grid grid-cols-1 gap-x-12 gap-y-8 pb-20 pt-6 sm:pb-28 lg:grid-cols-12">
        <div className="lg:col-span-4" data-reveal>
          <h2 className="home-h2">{L("Research areas", "مجالات البحث")}</h2>
          <Link href={`/${locale}/research`} className={`mt-4 ${more}`}>
            {L("What each one covers", "تفاصيل كل مجال")} <span aria-hidden className={nudge}>{arrow}</span>
          </Link>
        </div>
        <ul className="grid grid-cols-1 gap-x-12 gap-y-5 sm:grid-cols-2 sm:gap-y-8 lg:col-span-8">
          {areas.map((a, i) => (
            <li key={a.id} data-reveal style={{ ["--rd" as string]: `${i * 60}ms` }}>
              <h3 className="font-display text-lead font-semibold leading-snug text-ink sm:text-title">{a.title}</h3>
              {a.papers > 0 && (
                <p className="mt-0.5 text-note text-nickel sm:mt-1.5 sm:text-body">
                  {isAr ? countAr(a.papers, { one: "بحث واحد", two: "بحثان", few: "أبحاث", many: "بحثاً" }) : countEn(a.papers, "paper")}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
    ),
    photo: photo ? (
      <section className="wrap pt-20 sm:pt-28">
        <figure data-reveal>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={assetPath(photo.src)} alt={photo.alt[locale]} loading="lazy" className="home-photo" />
          <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <span className="text-body text-ink-soft">{photo.caption?.[locale]}{photo.place ? `${L(", ", "، ")}${photo.place[locale]}` : ""}</span>
            <Link href={`/${locale}/gallery`} className={more}>
              {L("All photos", "كل الصور")} <span aria-hidden className={nudge}>{arrow}</span>
            </Link>
          </figcaption>
        </figure>
      </section>
    ) : null,
    journey: <JourneyMap locale={locale} wide more={{ href: `/${locale}/academic-journey`, label: L("The full journey", "المسيرة كاملة") }} />,
    papers: (
      <section className="wrap py-20 sm:py-28">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3" data-reveal>
          <h2 className="home-h2">{L("Selected papers", "أبحاث مختارة")}</h2>
          <Link href={`/${locale}/publications`} className={more}>
            {L(`All ${count.total} works`, `كل الأعمال (${count.total})`)} <span aria-hidden className={nudge}>{arrow}</span>
          </Link>
        </div>
        <ol className="mt-12 grid grid-cols-1 gap-x-14 gap-y-14 md:grid-cols-3">
          {featured.map((pub, i) => {
            const body = (
              <>
                <span className="paper-year block font-display font-semibold text-temper">{pub.year}</span>
                <span className="mt-4 block font-display text-title font-semibold leading-[1.3] text-ink transition-colors group-hover:text-temper-light">{pub.title}</span>
                <span className="mt-3 block text-body leading-snug text-nickel">
                  {pub.sourceName}
                  {pub.doi && <span aria-hidden> ↗</span>}
                </span>
              </>
            );
            return (
              <li key={pub.id} dir="ltr" lang="en" className="text-left" data-reveal style={{ ["--rd" as string]: `${i * 90}ms` }}>
                {pub.doi ? (
                  <a href={`https://doi.org/${pub.doi}`} target="_blank" rel="noopener noreferrer" className={`group block ${focus}`}>
                    {body}
                    <span className="sr-only"> (opens the publisher&apos;s page)</span>
                  </a>
                ) : (
                  <Link href={`/${locale}/publications`} className={`group block ${focus}`}>{body}</Link>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    ),
    contact: (
      <section className="bg-temper text-oncopper">
        <div className="wrap flex flex-col gap-6 py-14 sm:py-20 lg:flex-row lg:items-center lg:justify-between">
          <p className="max-w-[22rem] font-display text-title font-semibold leading-snug">
            {L("For research collaboration and academic correspondence", "للتعاون البحثي والمراسلات الأكاديمية")}
          </p>
          <a href={`mailto:${profileData.email}`} dir="ltr" className="mail break-all font-display font-bold underline decoration-transparent decoration-[4px] underline-offset-[10px] transition-colors hover:decoration-current focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">
            {profileData.email}
          </a>
        </div>
      </section>
    ),
  };

  return (
    <div className="home bg-paper text-ink">
      <RevealController />

      {/* ============================ STAGE ============================ */}
      <section className="stage">
        <h1 className="stage-name font-display" aria-label={profileData.fullNameFormal[locale]}>
          <span aria-hidden>{L("Alaa", "علاء")}</span>
          <span aria-hidden>{L("AbuZaiter", "أبو زعيتر")}</span>
        </h1>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetPath(profileData.photoCutout ?? profileData.photo ?? "/portrait/alaa-abuzaiter.jpg")}
          alt={profileData.photoAlt?.[locale] ?? L("Portrait of Dr. Eng. Alaa A. AbuZaiter", "صورة د.م. علاء أبو زعيتر")}
          width={1096}
          height={1340}
          fetchPriority="high"
          className={`stage-man ${profileData.photoCutout ? "" : "stage-man--framed"}`}
        />
        <div className="stage-text">
          <p className="stage-rank hero-in font-display font-bold text-temper" style={{ ["--d" as string]: "420ms" }}>{profileData.academicRank[locale]}</p>
          <p className="stage-office hero-in text-ink" style={{ ["--d" as string]: "500ms" }}>
            {profileData.administrativeRole[locale]}{L(", ", "، ")}{profileData.affiliationUniversity[locale]}
          </p>
          <p className="hero-in mt-5 max-w-[30rem] text-body leading-[1.8] text-ink-soft" style={{ ["--d" as string]: "580ms" }}>
            {L(
              "Engineer and researcher in micro-electro-mechanical systems, shape-memory-alloy microactuators and microrobotics.",
              "مهندس وباحث في الأنظمة الكهروميكانيكية الدقيقة ومشغلات سبائك الذاكرة الشكلية والروبوتات الدقيقة."
            )}
          </p>
          <div className="hero-in mt-7 flex flex-wrap items-center gap-3" style={{ ["--d" as string]: "660ms" }}>
            <Link href={`/${locale}/publications`} className={`inline-flex min-h-[52px] items-center rounded-xl bg-temper px-7 font-display text-body font-bold text-oncopper transition-colors hover:bg-temper-light active:translate-y-px ${focus}`}>
              {L("Browse the papers", "تصفّح الأبحاث")}
            </Link>
            <Link href={`/${locale}/cv`} className={`inline-flex min-h-[52px] items-center rounded-xl px-5 font-display text-body font-semibold text-ink transition-colors hover:bg-ink/10 ${focus}`}>
              {L("CV", "السيرة الذاتية")}
            </Link>
          </div>
        </div>
      </section>

      {allHomeSections(siteSettings.homeSections)
        .filter((x) => x.visible && sections[x.id])
        .map((x) => (
          <React.Fragment key={x.id}>{sections[x.id]}</React.Fragment>
        ))}
    </div>
  );
}
