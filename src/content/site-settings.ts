import { published } from "./published";
import siteSnapshot from "./published/site.json";

// Appearance choices made in the admin panel. Sizes are three steps rather than free numbers, so
// the hierarchy (name > titles > text) always holds and nothing drops below 14px.
export type SizeStep = "small" | "normal" | "large";
export type HomeSection = "figures" | "areas" | "journey" | "photo" | "papers" | "contact";

export interface SiteSettings {
  sizes: { name: SizeStep; titles: SizeStep; text: SizeStep };
  /** home sections in display order; the introduction always comes first */
  homeSections: { id: HomeSection; visible: boolean }[];
  /** publication ids shown on the home page */
  featuredIds: string[];
  /** the approved gallery photo shown on the home page */
  homePhotoId?: string;
}

const siteSettingsDefault: SiteSettings = {
  sizes: { name: "normal", titles: "normal", text: "normal" },
  homeSections: [
    { id: "figures", visible: true },
    { id: "areas", visible: true },
    { id: "journey", visible: true },
    { id: "photo", visible: true },
    { id: "papers", visible: true },
    { id: "contact", visible: true },
  ],
  featuredIds: ["j-2025-iterative-learning", "j-2016-thermopneumatic-mixer", "j-2015-stewart-platform"],
  homePhotoId: "faculty-graduation-gowns",
};

export const siteSettings: SiteSettings = published(siteSnapshot, siteSettingsDefault);

/** Saved settings may predate a section; it then appears in its default place. */
export function allHomeSections(saved: SiteSettings["homeSections"]): SiteSettings["homeSections"] {
  const out = [...saved];
  siteSettingsDefault.homeSections.forEach((d, i) => {
    if (out.some((s) => s.id === d.id)) return;
    const before = siteSettingsDefault.homeSections[i - 1]?.id;
    out.splice(out.findIndex((s) => s.id === before) + 1, 0, { ...d });
  });
  return out;
}

const FACTOR = {
  name: { small: 0.85, normal: 1, large: 1.15 },
  titles: { small: 0.88, normal: 1, large: 1.12 },
  text: { small: 0.94, normal: 1, large: 1.12 },
} as const;

/** CSS variables read by the type scale in globals.css. */
export const sizeVars = (s: SiteSettings["sizes"]) => ({
  "--k-name": FACTOR.name[s.name],
  "--k-titles": FACTOR.titles[s.titles],
  "--k-text": FACTOR.text[s.text],
});
