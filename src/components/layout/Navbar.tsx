"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Locale } from "@/content/types";
import { getDictionary } from "@/content/translations";
import { sitePages } from "@/lib/pages";
import { profileData } from "@/content/profile";

// Menu: every page one click away, in the order of src/lib/pages.ts.

interface NavbarProps {
  locale: Locale;
  hasGallery: boolean;
}

const TEXT = {
  en: { menu: "Menu", close: "Close", mainNav: "Main navigation" },
  ar: { menu: "القائمة", close: "إغلاق", mainNav: "التنقل الرئيسي" },
} as const;

export function Navbar({ locale, hasGallery }: NavbarProps) {
  const pathname = usePathname();
  const dict = getDictionary(locale);
  const s = TEXT[locale];
  const isAr = locale === "ar";
  const display = "font-display";
  const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-temper";

  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const pages = sitePages(locale, hasGallery);
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const targetLocale: Locale = isAr ? "en" : "ar";
  const switchLocalePath = pathname.replace(`/${locale}`, `/${targetLocale}`) || `/${targetLocale}`;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu on route change and with Escape
  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Lock page scroll behind the mobile drawer
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const topLink = (active: boolean) =>
    `relative inline-flex items-center whitespace-nowrap px-2.5 py-2 text-body font-semibold transition-colors ${display} ${focus} ${
      active ? "text-ink" : "text-ink/70 hover:text-ink"
    }`;
  const activeBar = (active: boolean) =>
    active ? <span aria-hidden className="absolute inset-x-2.5 -bottom-[17px] h-[2px] bg-temper" /> : null;

  return (
    <header
      className={`print:hidden sticky top-0 z-50 transition-colors duration-200 ${
        scrolled || mobileOpen ? "bg-vellum/90 backdrop-blur-lg" : "bg-transparent"
      }`}
    >
      <div className="wrap">
        <div className="flex h-16 lg:h-[72px] items-center justify-between gap-6">
          {/* Wordmark */}
          <Link href={`/${locale}`} className={`group flex min-w-0 items-center gap-3 ${focus}`}>
            <span className="min-w-0">
              <span className={`${display} block truncate text-body font-bold leading-tight text-ink lg:text-lead`}>
                <span className="hidden sm:inline">{isAr ? "د.م. " : "Dr. Eng. "}</span>
                {isAr ? "علاء أبو زعيتر" : "Alaa AbuZaiter"}
              </span>
              <span className={`${"font-text text-note"} block truncate text-nickel`}>
                {profileData.academicRank[locale]}
                <span className="hidden sm:inline"> · {profileData.affiliationUniversity[locale]}</span>
              </span>
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav aria-label={s.mainNav} className="hidden xl:flex items-center">
            <ul className="flex items-center">
              {pages.map((it) => {
                const on = isActive(it.href);
                return (
                  <li key={it.slug}>
                    <Link href={it.href} aria-current={on ? "page" : undefined} className={topLink(on)}>
                      {it.label}
                      {activeBar(on)}
                    </Link>
                  </li>
                );
              })}
              <li className="ms-3">
                <Link
                  href={switchLocalePath}
                  hrefLang={targetLocale}
                  lang={targetLocale}
                  className={`font-display inline-flex min-h-[40px] items-center rounded-xl bg-ink px-4 text-note font-bold text-vellum transition-colors hover:bg-temper ${focus}`}
                >
                  {dict.nav.switchLanguage}
                </Link>
              </li>
            </ul>
          </nav>

          {/* Compact controls */}
          <div className="flex flex-none items-center gap-2 xl:hidden">
            <Link
              href={switchLocalePath}
              hrefLang={targetLocale}
              lang={targetLocale}
              className={`font-display inline-flex h-11 items-center rounded-xl bg-ink/10 px-3.5 text-note font-bold text-ink ${focus}`}
            >
              {isAr ? "EN" : "عربي"}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              className={`inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-note font-semibold text-vellum ${display} ${focus}`}
            >
              <span aria-hidden className="relative block h-3 w-4">
                <span className={`absolute inset-x-0 top-0 h-[2px] bg-current transition-transform ${mobileOpen ? "translate-y-[5px] rotate-45" : ""}`} />
                <span className={`absolute inset-x-0 bottom-0 h-[2px] bg-current transition-transform ${mobileOpen ? "-translate-y-[5px] -rotate-45" : ""}`} />
              </span>
              {mobileOpen ? s.close : s.menu}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile / tablet drawer */}
      <div
        id="mobile-nav"
        hidden={!mobileOpen}
        className="xl:hidden absolute inset-x-0 top-full h-[calc(100dvh-64px)] overflow-y-auto bg-vellum"
      >
        <nav aria-label={s.mainNav} className="wrap pt-4 pb-10">
          <ul className="sm:grid sm:grid-cols-2 sm:gap-x-10">
            {pages.map((it) => {
              const on = isActive(it.href);
              return (
                <li key={it.slug} className="border-b border-ink/10">
                  <Link href={it.href} aria-current={on ? "page" : undefined} className={`flex min-h-[56px] items-center text-lead ${display} ${focus} ${on ? "font-bold text-temper-text" : "font-semibold text-ink"}`}>
                    {it.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
