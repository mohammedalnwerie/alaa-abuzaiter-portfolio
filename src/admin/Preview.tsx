"use client";

import React, { useEffect, useState } from "react";
import { sizeVars } from "@/content/site-settings";
import { applyToPages, type Drafts } from "./store";

// Runs inside the panel's iframe. It swaps the draft content into the modules the site's pages
// read, then renders those same pages, so the preview is the real page and not an imitation.
type PageFn = (p: { params: Promise<{ locale: string }> }) => Promise<React.ReactNode>;
const PAGES: Record<string, () => Promise<{ default: PageFn }>> = {
  home: () => import("@/views/home"),
  about: () => import("@/views/about"),
  "academic-journey": () => import("@/views/academic-journey"),
  leadership: () => import("@/views/leadership"),
  research: () => import("@/views/research"),
  publications: () => import("@/views/publications"),
  conferences: () => import("@/views/conferences"),
  teaching: () => import("@/views/teaching"),
  supervision: () => import("@/views/supervision"),
  activities: () => import("@/views/activities"),
  awards: () => import("@/views/awards"),
  gallery: () => import("@/views/gallery"),
  cv: () => import("@/views/cv"),
  contact: () => import("@/views/contact"),
};
export type PreviewMessage = { type: "preview"; drafts: Drafts; page: string; locale: "ar" | "en" };

class Boundary extends React.Component<{ children: React.ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() {
    return { bad: true };
  }
  render() {
    return this.state.bad ? <Incomplete /> : this.props.children;
  }
}
const Incomplete = () => (
  <p dir="rtl" className="p-8 font-kufi text-body text-ink">ما قدرنا نعرض المعاينة. كمّل الخانات الناقصة، وبترجع تظهر لحالها.</p>
);

export function Preview() {
  const [view, setView] = useState<{ node: React.ReactNode; key: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.preview = "1";
    let turn = 0;
    const onMessage = async (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== window.parent || e.data?.type !== "preview") return;
      const { drafts, page, locale } = e.data as PreviewMessage;
      const mine = ++turn;
      try {
        applyToPages(drafts);
        for (const [k, v] of Object.entries(sizeVars(drafts.site.sizes))) document.documentElement.style.setProperty(k, String(v));
        const params = () => Promise.resolve({ locale });
        const [{ default: Layout }, { default: Page }] = await Promise.all([import("@/app/[locale]/layout"), (PAGES[page] ?? PAGES.home)()]);
        const node = await Layout({ params: params(), children: await Page({ params: params() }) });
        if (mine !== turn) return;
        setFailed(false);
        // a new key per update remounts the page, so client parts pick up the new content too
        const top = window.scrollY;
        setView((v) => ({ node, key: `${page}-${locale}-${mine}-${v ? 1 : 0}` }));
        requestAnimationFrame(() => window.scrollTo({ top, behavior: "instant" }));
      } catch (err) {
        console.error(err);
        if (mine === turn) setFailed(true);
      }
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "preview-ready" }, location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Links inside the preview switch the previewed page instead of leaving the panel.
  const onClick = (e: React.MouseEvent) => {
    const a = (e.target as Element).closest?.("a");
    const href = a?.getAttribute("href");
    if (!href || href.startsWith("#")) return;
    e.preventDefault();
    e.stopPropagation();
    const m = href.match(/\/(ar|en)(?:\/([a-z-]+))?(?:#.*)?$/);
    if (m && (!m[2] || m[2] in PAGES)) window.parent.postMessage({ type: "preview-go", locale: m[1], page: m[2] ?? "home" }, location.origin);
  };

  if (failed) return <Incomplete />;
  if (!view) return <p dir="rtl" className="p-8 font-kufi text-body text-nickel">عم تتحضّر المعاينة…</p>;
  return (
    <Boundary key={view.key}>
      <div onClickCapture={onClick}>{view.node}</div>
    </Boundary>
  );
}
