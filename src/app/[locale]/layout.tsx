import React from "react";
import { Locale } from "@/content/types";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { DocumentLang } from "@/components/layout/DocumentLang";
import { publishedPhotos } from "@/content/gallery";

export async function generateStaticParams() {
  return [{ locale: "ar" }, { locale: "en" }];
}

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const resolvedParams = await params;
  const locale = (resolvedParams.locale === "en" ? "en" : "ar") as Locale;
  const isRtl = locale === "ar";

  return (
    <div
      lang={locale}
      dir={isRtl ? "rtl" : "ltr"}
      className={`bg-paper text-ink min-h-screen flex flex-col font-text`}
    >
      <DocumentLang locale={locale} />
      <a
        href="#main"
        className={`sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[60] focus:bg-ink focus:px-4 focus:py-2 focus:text-vellum font-display`}
      >
        {isRtl ? "تخطَّ إلى المحتوى" : "Skip to content"}
      </a>
      <Navbar locale={locale} hasGallery={publishedPhotos().length > 0} />
      <main id="main" className="flex-1">{children}</main>
      <Footer locale={locale} />
    </div>
  );
}
