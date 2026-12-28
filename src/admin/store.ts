import { profileData } from "@/content/profile";
import { publicationsData } from "@/content/publications";
import { educationData, careerData } from "@/content/academic-journey";
import { leadershipRoles } from "@/content/leadership";
import { awardsData, workshopsData } from "@/content/awards";
import { coursesData, technicalSkillsAndTools } from "@/content/courses";
import { researchPillars } from "@/content/research-areas";
import { galleryPhotos } from "@/content/gallery";
import { siteSettings } from "@/content/site-settings";
import { clone } from "./util";

/** Every section the panel can edit, bound to the object the site's pages read. */
export const LIVE_OBJECTS = {
  profile: profileData,
  publications: publicationsData,
  education: educationData,
  career: careerData,
  leadership: leadershipRoles,
  awards: awardsData,
  workshops: workshopsData,
  courses: coursesData,
  skills: technicalSkillsAndTools,
  research: researchPillars,
  gallery: galleryPhotos,
  site: siteSettings,
} as const;

export type SectionKey = keyof typeof LIVE_OBJECTS;
export const SECTION_KEYS = Object.keys(LIVE_OBJECTS) as SectionKey[];
// Items are edited generically through the field definitions in sections.ts.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Json = any;
export type Drafts = Record<SectionKey, Json>;

/** Content this build of the site was made from; the starting point for sections never edited. */
export const builtContent = (): Drafts => clone(LIVE_OBJECTS) as unknown as Drafts;

/** Replaces the content the pages read, in place, so the preview renders drafts with the real pages. */
export function applyToPages(drafts: Partial<Drafts>) {
  for (const key of SECTION_KEYS) {
    const next = drafts[key];
    if (next === undefined) continue;
    const target = LIVE_OBJECTS[key] as unknown;
    if (Array.isArray(target)) target.splice(0, target.length, ...clone(next));
    else {
      const obj = target as Record<string, unknown>;
      Object.keys(obj).forEach((k) => delete obj[k]);
      Object.assign(obj, clone(next));
    }
  }
}
