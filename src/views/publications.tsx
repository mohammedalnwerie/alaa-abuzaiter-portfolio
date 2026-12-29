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

  const display = "font-display";
  const prose = "font-text";
  const label = "font-text text-note font-medium";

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
        title={isAr ? "المنشورات العلمية" : "Publications"}
        lede={isAr ? `${countAr(n.all, { one: "عمل علمي واحد", two: "عملان علميان", few: "أعمال علمية", many: "عملاً علمياً" })}: ${arParts.join("، و")}.` : `${countEn(n.all, "work")}: ${enParts.join(", ")}.`}
        aside={
          <dl className="hidden flex-wrap gap-x-10 gap-y-5 lg:flex">
            {[
              { k: isAr ? "الفترة" : "Span", v: `${first}–${last}`, mono: true },
              { k: isAr ? "باسمه أولاً" : "First-authored", v: String(leadAuthored), mono: true },
              { k: isAr ? "مع معرّف DOI" : "With DOI", v: String(publicationsData.filter((p) => p.doi).length), mono: true },
            ].map((f) => (
              <div key={f.k} className="">
                <dt className={`${label} text-nickel`}>{f.k}</dt>
                <dd className="mt-2 whitespace-nowrap font-display text-title font-bold leading-none">
                  {f.v}
                </dd>
              </div>
            ))}
          </dl>
        }
      />

      {/* Catalogue */}
      <section className="wrap pb-24">
        <PublicationsExplorer publications={publicationsData} locale={locale} />
        <p className={`mt-12 max-w-2xl text-note leading-relaxed text-nickel`}>
          {isAr
            ? "تتبع البيانات السيرة الذاتية 2026، وتفتح روابط DOI سجل الناشر حيثما وُجد. الملخصات المعروضة موجزة استرشادية وليست النص الأصلي المنشور."
            : "Entries follow the CV 2026; DOI links open the publisher's record where one exists. Summaries shown are short guides, not the original published abstracts."}
        </p>
      </section>
    </div>
  );
}
