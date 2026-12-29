import React from "react";
import Link from "next/link";
import { Locale } from "@/content/types";
import { getDictionary } from "@/content/translations";
import { profileData } from "@/content/profile";
import { publishedPhotos } from "@/content/gallery";
import { sitePages } from "@/lib/pages";

export function Footer({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const isAr = locale === "ar";
  const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-temper-light";

  return (
    <footer className="print:hidden mt-auto bg-[#041D21] text-ink">
      <div className="wrap py-12 sm:py-14">
        <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3">
          <p className="footer-name font-display font-bold">{isAr ? "د.م. علاء أبو زعيتر" : "Dr. Eng. Alaa A. AbuZaiter"}</p>
          <a href={`mailto:${profileData.email}`} dir="ltr" className={`${focus} break-all font-display text-lead font-semibold underline decoration-temper-light/60 decoration-2 underline-offset-[6px] hover:decoration-temper-light`}>
            {profileData.email}
          </a>
        </div>
        <nav aria-label={isAr ? "صفحات الموقع" : "Site pages"} className="mt-7">
          <ul className="flex flex-wrap gap-x-7">
            {sitePages(locale, publishedPhotos().length > 0).map((p) => (
              <li key={p.slug}>
                <Link href={p.href} className={`${focus} inline-flex min-h-[44px] items-center font-display text-body text-ink/80 transition-colors hover:text-ink`}>
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-6 space-y-1 border-t border-ink/15 pt-6 text-note leading-relaxed text-nickel">
          <p>{dict.footer.rights}</p>
          <p>{dict.footer.disclaimer} {dict.footer.privacyNote}</p>
        </div>
      </div>
    </footer>
  );
}
