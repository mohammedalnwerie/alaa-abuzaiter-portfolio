import React from "react";
import Link from "next/link";
import { Locale } from "@/content/types";
import { profileData } from "@/content/profile";
import { getDictionary } from "@/content/translations";

// V6 "Dark Technical" — contact (docs/DESIGN_DIRECTION.md).
// Institutional email only (no form, no tracking). Topics are limited to what the CV supports.
// The email's public use is marked "needs confirmation" in CONTENT_AUDIT.md, and the page says so.

interface ContactPageProps {
  params: Promise<{ locale: string }>;
}

export default async function ContactPage({ params }: ContactPageProps) {
  const resolvedParams = await params;
  const locale = (resolvedParams.locale === "en" ? "en" : "ar") as Locale;
  const dict = getDictionary(locale);
  const isAr = locale === "ar";
  const L = (en: string, ar: string) => (isAr ? ar : en);

  const display = "font-display";
  const prose = "font-text";
  const label = "font-text text-note font-medium";
  const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-temper";
  const arrow = isAr ? "←" : "→";
  const email = profileData.email;
  const mailto = (subject: string) => `mailto:${email}?subject=${encodeURIComponent(subject)}`;

  const topics = [
    {
      k: L("Research collaboration", "التعاون البحثي"),
      d: L(
        "MEMS, shape-memory-alloy microactuators, micro-positioning, mechatronics and control.",
        "الأنظمة الكهروميكانيكية الدقيقة، ومشغلات سبائك الذاكرة الشكلية، وتحديد المواقع الدقيق، والميكاترونكس والتحكم."
      ),
      subject: L("Research collaboration", "تعاون بحثي"),
      href: `/${locale}/research`,
      more: L("Research areas", "مجالات البحث"),
    },
    {
      k: L("Student projects", "مشاريع الطلبة"),
      d: L(
        "Graduation projects and student research in engineering.",
        "مشاريع التخرج والبحث العلمي للطلبة في الهندسة."
      ),
      subject: L("Student project", "مشروع طلابي"),
      href: `/${locale}/teaching`,
      more: dict.nav.courses,
    },
    {
      k: L("Faculty matters", "شؤون الكلية"),
      d: L(
        "The Faculty of Software Engineering and Artificial Intelligence at the University of Palestine, where he is dean.",
        "كلية هندسة البرمجيات والذكاء الاصطناعي في جامعة فلسطين، التي يشغل منصب عميدها."
      ),
      subject: L("Faculty of Software Engineering and AI", "كلية هندسة البرمجيات والذكاء الاصطناعي"),
      href: `/${locale}/academic-journey#leadership`,
      more: dict.nav.leadership,
    },
  ];

  return (
    <div className="bg-paper text-ink">
      {/* ================= Header: the address is the headline ================= */}
      <header className="lit nav-gap" style={{ ["--lit-x" as string]: isAr ? "78%" : "22%" }}>
        <div className="wrap pt-12 sm:pt-20 pb-14 sm:pb-20">
          <h1 className={`${display} mt-6 max-w-3xl text-title font-semibold leading-snug text-ink/80`}>
            {L("Write to Dr. AbuZaiter at his institutional address.", "راسل الدكتور أبو زعيتر على بريده المؤسسي.")}
          </h1>
          <a
            href={`mailto:${email}`}
            dir="ltr"
            className={`${focus} mail mt-4 inline-block break-all font-display font-bold text-ink underline decoration-temper decoration-[4px] underline-offset-[14px] hover:text-temper-text`}
          >
            {email}
          </a>
          <p className={`mt-8 text-body leading-relaxed text-nickel`}>
            {L(
              "His official academic email at the University of Palestine.",
              "البريد الأكاديمي الرسمي للدكتور في جامعة فلسطين."
            )}
          </p>
        </div>
      </header>

      {/* ================= Topics + details ================= */}
      <div className="wrap py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-x-12 gap-y-14">
        <section className="lg:col-span-8" aria-labelledby="topics-title">
          <h2 id="topics-title" className={`${label} text-nickel`}>{L("Start an email about", "ابدأ رسالة بخصوص")}</h2>
          <ol className="mt-5 space-y-3">
            {topics.map((t) => (
              <li key={t.k} className="panel grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-x-8 gap-y-3 p-5 sm:p-6">
                <div>
                  <h3 className={`${display} text-title font-bold leading-snug`}>{t.k}</h3>
                  <p className={`${prose} mt-2 text-body leading-[1.65] text-ink/80`}>{t.d}</p>
                  <Link href={t.href} className={`${display} ${focus} mt-3 inline-flex items-center gap-1.5 text-note font-semibold text-nickel underline decoration-ink/20 underline-offset-4 hover:text-ink`}>
                    {t.more} <span aria-hidden>{arrow}</span>
                  </Link>
                </div>
                <a
                  href={mailto(t.subject)}
                  className={`${display} ${focus} inline-flex h-fit min-h-[48px] items-center gap-3 self-center rounded-xl bg-ink px-5 text-body font-semibold text-vellum transition-colors hover:bg-ink-soft`}
                >
                  {L("Write", "اكتب")}
                  <span aria-hidden>{arrow}</span>
                  <span className="sr-only">{L(` an email with the subject “${t.subject}”`, ` رسالة بعنوان «${t.subject}»`)}</span>
                </a>
              </li>
            ))}
          </ol>
          <p className={`mt-5 text-note text-nickel`}>
            {L("Each button opens your email app with the subject filled in.", "يفتح كل زر تطبيق البريد لديك مع تعبئة عنوان الرسالة.")}
          </p>
        </section>

        <aside className="panel lg:col-span-4 space-y-8 self-start p-5 sm:p-6">
          <div>
            <h2 className={`${label} text-nickel`}>{L("Institution", "المؤسسة")}</h2>
            <address className="mt-4 not-italic">
              <p className={`${display} text-body font-semibold leading-snug`}>{profileData.affiliationFaculty[locale]}</p>
              <p className={`${display} mt-1 text-body text-ink/80`}>{profileData.affiliationUniversity[locale]}</p>
              <p className={`${display} text-body text-ink/80`}>{profileData.location[locale]}</p>
            </address>
          </div>
          <div>
            <h2 className={`${label} text-nickel`}>{L("Languages", "اللغات")}</h2>
            <p className={`mt-4 text-body leading-relaxed text-ink/85`}>
              {L("You can write in Arabic or English.", "يمكنك المراسلة بالعربية أو الإنجليزية.")}
            </p>
          </div>
          <div>
            <h2 className={`${label} text-nickel`}>{L("Scholarly profiles", "الحسابات الأكاديمية")}</h2>
            <p className={`mt-4 text-body leading-relaxed text-ink/70`}>
              <span className="border-b border-dashed border-temper/70">
                {isAr ? (
                  <>
                    تُضاف روابط <bdi dir="ltr">Google Scholar</bdi> و<bdi dir="ltr">ORCID</bdi> و<bdi dir="ltr">ResearchGate</bdi> بعد تأكيدها.
                  </>
                ) : (
                  "Google Scholar, ORCID and ResearchGate links will be added once confirmed."
                )}
              </span>
            </p>
          </div>
          <div>
            <h2 className={`${label} text-nickel`}>{L("Privacy", "الخصوصية")}</h2>
            <p className={`mt-4 text-body leading-relaxed text-nickel`}>
              {L(
                "This site has no contact form and does not collect or track visitor data.",
                "لا يحتوي هذا الموقع على نموذج تواصل، ولا يجمع بيانات الزوار أو يتتبعها."
              )}
            </p>
          </div>
          <Link href={`/${locale}/cv`} className={`${display} ${focus} inline-flex items-center gap-2 text-body font-semibold underline decoration-temper decoration-2 underline-offset-[6px]`}>
            {dict.nav.cv} <span aria-hidden>{arrow}</span>
          </Link>
        </aside>
      </div>
    </div>
  );
}
