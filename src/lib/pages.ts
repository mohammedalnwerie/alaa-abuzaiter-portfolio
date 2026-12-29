import type { Locale } from "@/content/types";

// The site's pages in menu order. The menu and the footer read this one list.
const PAGES: { slug: string; ar: string; en: string }[] = [
  { slug: "about", ar: "نبذة", en: "About" },
  { slug: "academic-journey", ar: "المسيرة", en: "Career" },
  { slug: "research", ar: "مجالات البحث", en: "Research" },
  { slug: "publications", ar: "المنشورات", en: "Publications" },
  { slug: "teaching", ar: "التدريس", en: "Teaching" },
  { slug: "activities", ar: "الجوائز والتدريب", en: "Awards" },
  { slug: "gallery", ar: "الصور", en: "Gallery" },
  { slug: "cv", ar: "السيرة الذاتية", en: "CV" },
  { slug: "contact", ar: "التواصل", en: "Contact" },
];

/** The gallery is listed only once at least one photo is approved. */
export const sitePages = (locale: Locale, hasGallery: boolean) =>
  PAGES.filter((p) => p.slug !== "gallery" || hasGallery).map((p) => ({ slug: p.slug, href: `/${locale}/${p.slug}`, label: p[locale] }));
