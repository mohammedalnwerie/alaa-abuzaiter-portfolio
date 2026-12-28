import React from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { Locale } from "@/content/types";
import { publicationsData } from "@/content/publications";
import { getDictionary } from "@/content/translations";
import { PublicationsExplorer } from "@/components/publications/PublicationsExplorer";
import { countAr, countEn } from "@/lib/count";

// V6 "Dark Technical" — publications catalogue (docs/DESIGN_PROMPT_V6.md).

interface PublicationsPageProps {
  params: Promise<{ locale: string }>;
}

export default async function PublicationsPage({ params }: PublicationsPageProps) {
  const resolvedParams = await params;
  const locale = (resolvedParams.locale === "en" ? "en" : "ar") as Locale;
  const dict = getDictionary(locale);
  const isAr = locale === "ar";

  const display = isAr ? "font-kufi" : "font-archivo";
  const prose = isAr ? "font-plexarabic" : "font-plexsans";
  const label = isAr
    ? "font-kufi text-note font-medium"
    : "font-plexmono text-note font-medium tracking-[0.01em]";

  const years = publicationsData.map((p) => p.year);
  const first = Math.min(...years);
  const last = Math.max(...years);
  const leadAuthored = publicationsData.filter((p) => p.authors[0]?.includes("AbuZaiter")).length;

  const of = (t: string) => publicationsData.filter((p) => p.type === t).length;
  const n = { all: publicationsData.length, journal: of("journal"), conference: of("conference"), chapter: of("book-chapter") };
  const arParts = [
    n.journal && countAr(n.journal, { one: "بحث في مجلة محكمة", two: "بحثان في مجلات محكمة", few: "أبحاث في مجلات محكمة", many: "بحثاً في مجلات محكمة" }),
    n.conference && countAr(n.conference, { one: "ورقة في وقائع مؤتمر", two: "ورقتان في وقائع مؤتمرات", few: "أوراق في وقائع مؤتمرات", many: "ورقة في وقائع مؤتمرات" }),
    n.chapter && countAr(n.chapter, { one: "فصل في كتاب", two: "فصلان في كتب", few: "فصول في كتب", many: "فصلاً في كتب" }),
  ].filter(Boolean);
  const enParts = [
    n.journal && countEn(n.journal, "journal article"),
    n.conference && countEn(n.conference, "conference paper"),
    n.chapter && countEn(n.chapter, "book chapter"),
  ].filter(Boolean);

  return (
    <div className="bg-paper text-ink">
      {/* Header */}
      <PageHeader
        locale={locale}
        path="publications"
        title={dict.publications.pageTitle}
        lede={isAr ? `${countAr(n.all, { one: "عمل علمي واحد", two: "عملان علميان", few: "أعمال علمية", many: "عملاً علمياً" })}: ${arParts.join("، و")}.` : `${countEn(n.all, "work")}: ${enParts.join(", ")}.`}
        aside={
          <dl className="grid grid-cols-[1.7fr_1fr_1fr] border border-ink/10 bg-vellum-deep/80">
            {[
              { k: isAr ? "الفترة" : "Span", v: `${first}–${last}`, mono: true },
              { k: isAr ? "باسمه أولاً" : "First-authored", v: String(leadAuthored), mono: true },
              { k: isAr ? "مع معرّف DOI" : "With DOI", v: String(publicationsData.filter((p) => p.doi).length), mono: true },
            ].map((f) => (
              <div key={f.k} className="border-e border-ink/10 last:border-e-0 p-4">
                <dt className={`${label} text-nickel`}>{f.k}</dt>
                <dd className="mt-2 whitespace-nowrap font-archivo text-title font-bold leading-none" style={{ fontVariationSettings: '"wdth" 78' }}>
                  {f.v}
                </dd>
              </div>
            ))}
          </dl>
        }
      />

      {/* Catalogue */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-8 pt-10 sm:pt-14 pb-24">
        <PublicationsExplorer publications={publicationsData} locale={locale} />
        <p className={`mt-12 max-w-2xl text-note leading-relaxed text-nickel ${isAr ? "font-kufi" : ""}`}>
          {isAr
            ? "تتبع البيانات السيرة الذاتية 2026، وتفتح روابط DOI سجل الناشر حيثما وُجد. الملخصات المعروضة موجزة استرشادية وليست النص الأصلي المنشور."
            : "Entries follow the CV 2026; DOI links open the publisher's record where one exists. Summaries shown are short guides, not the original published abstracts."}
        </p>
      </section>
    </div>
  );
}
