import { courseCategories } from "@/content/courses";
import { galleryCategories } from "@/content/gallery";
import type { Json, SectionKey } from "./store";
import { same as eq } from "./util";

export type Option = { value: string; label: string };
type Base = { key: string; label: string; help?: string; required?: boolean; show?: (item: Json) => boolean; half?: boolean };
export type Field = Base &
  (
    | { type: "text"; ltr?: boolean; placeholder?: string; pattern?: RegExp; patternHint?: string }
    | { type: "area"; ltr?: boolean; rows?: number }
    /** Arabic + English. `flat` stores the two sides in separate properties instead of {ar, en}. */
    | { type: "bi"; flat?: [ar: string, en: string]; long?: boolean }
    | { type: "select"; options: Option[]; toValue?: (v: string) => Json; fromValue?: (v: Json) => string }
    | { type: "bool"; note?: string }
    | { type: "year" }
    /** one entry per line */
    | { type: "lines"; ltr?: boolean }
    | { type: "biList" }
    /** start/end. period: one string; dates: startDate/endDate; months=false keeps years only */
    | { type: "period"; mode: "period" | "dates"; months: boolean; open: boolean }
    | { type: "image"; transparent?: boolean }
    | { type: "works" }
  );

export type Section = {
  key: SectionKey;
  label: string;
  about: string;
  group: "me" | "work" | "teach" | "look";
  page: string;
  /** a single form, a list of items, or the appearance screen */
  kind: "form" | "list" | "site";
  fields: Field[];
  one?: string;
  title?: (item: Json) => string;
  sub?: (item: Json) => string;
  badge?: (item: Json) => string | undefined;
  create?: () => Json;
  /** the order on the site follows this list */
  ordered?: boolean;
  /** the set of items is fixed by the design; only their text changes */
  fixed?: boolean;
};

const id = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const bi = () => ({ ar: "", en: "" });
const thisYear = new Date().getFullYear();
const TYPES: Option[] = [
  { value: "journal", label: "بحث في مجلة" },
  { value: "conference", label: "ورقة مؤتمر" },
  { value: "book-chapter", label: "فصل في كتاب" },
];
const typeLabel = (v: string) => TYPES.find((t) => t.value === v)?.label ?? v;
const KINDS: Option[] = [
  { value: "academic", label: "تعيين أكاديمي" },
  { value: "administrative", label: "منصب إداري" },
  { value: "research", label: "عمل بحثي" },
  { value: "industry", label: "عمل هندسي" },
];
const DOI = /^10\.\d{4,9}\/\S+$/;
const URL_RE = /^https:\/\/\S+$/;
const periodText = (p: string) => (p ?? "").replace(/Currently|Now/i, "حتى الآن");

export const GROUPS = { me: "الدكتور", work: "الأبحاث", teach: "التدريس والنشاط", look: "شكل الموقع" } as const;

export const SECTIONS: Section[] = [
  {
    key: "profile", label: "البيانات الأساسية", group: "me", page: "home", kind: "form",
    about: "الرتبة والمنصب والصورة والنبذة. بتظهر بالرئيسية ونبذة والسيرة وأسفل كل صفحة.",
    fields: [
      { key: "photo", label: "الصورة الشخصية", type: "image", required: true },
      { key: "photoCutout", label: "صورة بدون خلفية (للرئيسية)", type: "image", transparent: true, help: "PNG أو WebP بخلفية شفافة. إذا غيّرت الصورة الشخصية غيّر هاي كمان. وإذا شلتها، الرئيسية بتعرض الصورة العادية." },
      { key: "academicRank", label: "الرتبة الأكاديمية", type: "bi", required: true, help: "إذا غيّرتها، راجع كمان نص النبذة تحت لأنه بيذكر الرتبة." },
      { key: "administrativeRole", label: "المنصب الإداري", type: "bi", required: true },
      { key: "fullNameFormal", label: "الاسم الكامل", type: "bi", required: true, help: "بصفحة نبذة والسيرة الذاتية." },
      { key: "affiliationFaculty", label: "الكلية", type: "bi", required: true },
      { key: "affiliationUniversity", label: "الجامعة", type: "bi", required: true },
      { key: "location", label: "المكان", type: "bi", required: true, help: "اكتب البلد مع المدينة: غزة، فلسطين." },
      { key: "email", label: "البريد الأكاديمي", type: "text", ltr: true, required: true, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, patternHint: "اكتب بريداً صحيحاً." },
      { key: "bioFull.0", label: "النبذة (صفحة نبذة)", type: "bi", long: true, required: true },
      { key: "bioShort", label: "النبذة القصيرة (السيرة الذاتية)", type: "bi", long: true, required: true },
    ],
  },
  {
    key: "leadership", label: "المناصب القيادية", group: "me", page: "academic-journey", kind: "list", one: "منصب",
    about: "بتظهر بصفحة المسيرة والمناصب، والمنصب الحالي أول وأكبر واحد. الموقع بيرتبها حسب التاريخ.",
    title: (i) => i.title?.ar, sub: (i) => `${i.startDate} – ${i.isCurrent ? "حتى الآن" : i.endDate}`, badge: (i) => (i.isCurrent ? "الحالي" : undefined),
    create: () => ({ id: id("role"), title: bi(), institution: bi(), startDate: "", endDate: "Currently", isCurrent: true, verifiedSource: bi(), responsibilitiesPlaceholder: bi(), achievementsPlaceholder: bi() }),
    fields: [
      { key: "title", label: "المنصب", type: "bi", required: true },
      { key: "institution", label: "المؤسسة", type: "bi", required: true },
      { key: "dates", label: "المدة", type: "period", mode: "dates", months: true, open: true, required: true },
      { key: "verifiedSource", label: "المصدر", type: "bi", help: "من وين المعلومة؟ للتوثيق عندك بس، ما بتظهر على الموقع." },
    ],
  },
  {
    key: "career", label: "الوظائف والتعيينات", group: "me", page: "academic-journey", kind: "list", one: "وظيفة", ordered: true,
    about: "صفحة المسيرة بترتبها حسب التاريخ، والسيرة الذاتية بترتيبك هون: من الأحدث للأقدم.",
    title: (i) => i.roleAr, sub: (i) => `${periodText(i.period)} · ${i.institution?.ar ?? ""}`, badge: (i) => (i.isPartTime && i.isCurrent && !i.confirmed ? "بانتظار التأكيد" : i.isCurrent ? "الحالي" : undefined),
    create: () => ({ id: id("career"), roleOriginal: "", roleAr: "", roleEn: "", institution: bi(), period: "", kind: "academic" }),
    fields: [
      { key: "role", label: "المسمى الوظيفي", type: "bi", flat: ["roleAr", "roleEn"], required: true, help: "اكتب الرتبة اللي كانت وقتها، حتى لو تغيّرت بعدين." },
      { key: "institution", label: "المؤسسة", type: "bi", required: true, help: "مع المدينة والبلد." },
      { key: "period", label: "المدة", type: "period", mode: "period", months: true, open: true, required: true },
      { key: "kind", label: "النوع", type: "select", options: KINDS, show: (i) => !i.isPartTime },
      { key: "isPartTime", label: "تعيين غير متفرغ", type: "bool" },
      { key: "confirmed", label: "الدكتور أكّد إنه التعيين مستمر", type: "bool", show: (i) => i.isPartTime && i.isCurrent, note: "بدونها بيظهر على الموقع «مستمر حسب السيرة الذاتية»." },
    ],
  },
  {
    key: "education", label: "الشهادات العلمية", group: "me", page: "academic-journey", kind: "list", one: "شهادة", ordered: true,
    about: "الدكتوراه والماجستير والبكالوريوس. رتّبها من الأحدث للأقدم.",
    title: (i) => i.degreeAr, sub: (i) => `${i.period} · ${i.institution?.ar ?? ""}`,
    create: () => ({ id: id("edu"), degreeOriginal: "", degreeAr: "", degreeEn: "", field: bi(), institution: bi(), location: bi(), period: "" }),
    fields: [
      { key: "degree", label: "الشهادة", type: "bi", flat: ["degreeAr", "degreeEn"], required: true },
      { key: "institution", label: "الجامعة", type: "bi", required: true },
      { key: "location", label: "المكان", type: "bi", required: true, help: "مع البلد: جوهور، ماليزيا." },
      { key: "period", label: "المدة", type: "period", mode: "period", months: false, open: false, required: true },
      { key: "gradeNote", label: "التقدير أو التميّز", type: "bi" },
    ],
  },
  {
    key: "publications", label: "الأبحاث المنشورة", group: "work", page: "publications", kind: "list", one: "بحث",
    about: "المجلات والمؤتمرات وفصول الكتب. الأعداد بكل الموقع بتتحدث لحالها، والترتيب حسب السنة.",
    title: (i) => i.title, sub: (i) => `${i.year} · ${typeLabel(i.type)} · ${i.sourceName}`,
    create: () => ({ id: id("pub"), title: "", authors: ["A. AbuZaiter"], year: thisYear, type: "journal", sourceName: "", verified: true }),
    fields: [
      { key: "type", label: "النوع", type: "select", options: TYPES, half: true },
      { key: "year", label: "سنة النشر", type: "year", required: true, half: true },
      { key: "title", label: "عنوان البحث", type: "area", rows: 2, ltr: true, required: true, help: "بلغة النشر." },
      { key: "authors", label: "المؤلفون", type: "lines", ltr: true, required: true, help: "كل مؤلف بسطر، بترتيب النشر: A. AbuZaiter" },
      { key: "sourceName", label: "اسم المجلة أو المؤتمر أو الكتاب", type: "text", ltr: true, required: true, help: "للمؤتمر زِد الاختصار والسنة بالآخر: … (ISMS 2014)" },
      { key: "publisher", label: "الناشر", type: "text", ltr: true, half: true },
      { key: "location", label: "مكان المؤتمر", type: "text", ltr: true, half: true, show: (i) => i.type === "conference", help: "City, Country" },
      { key: "volume", label: "المجلد", type: "text", ltr: true, half: true, show: (i) => i.type === "journal" },
      { key: "issue", label: "العدد", type: "text", ltr: true, half: true, show: (i) => i.type === "journal" },
      { key: "pages", label: "الصفحات", type: "text", ltr: true, half: true, placeholder: "12–24" },
      { key: "doi", label: "DOI", type: "text", ltr: true, half: true, placeholder: "10.1007/…", pattern: DOI, patternHint: "بيبدأ بـ 10. وبدون https." },
      { key: "publisherUrl", label: "رابط صفحة الناشر", type: "text", ltr: true, pattern: URL_RE, patternHint: "لازم يبدأ بـ https://" },
      { key: "abstract", label: "ملخص قصير", type: "bi", long: true },
      { key: "citationApa", label: "الاقتباس (APA)", type: "area", rows: 3, ltr: true, help: "بينكتب لحاله من البيانات فوق، وبتقدر تعدّله." },
      { key: "citationBibtex", label: "الاقتباس (BibTeX)", type: "area", rows: 6, ltr: true },
    ],
  },
  {
    key: "research", label: "مجالات البحث", group: "work", page: "research", kind: "list", one: "محور", fixed: true,
    about: "المحاور الستة: نصوصها والأبحاث المرتبطة بكل محور.",
    title: (i) => i.title?.ar, sub: (i) => (i.relatedPublicationIds.length ? `أبحاث مرتبطة: ${i.relatedPublicationIds.length}` : "بدون أبحاث مرتبطة"),
    fields: [
      { key: "title", label: "اسم المحور", type: "bi", required: true },
      { key: "summary", label: "الوصف", type: "bi", long: true, required: true },
      { key: "keywords", label: "كلمات مفتاحية", type: "lines", ltr: true, help: "كل كلمة بسطر. بيظهر أول أربعة." },
      { key: "relatedPublicationIds", label: "الأبحاث المرتبطة", type: "works" },
    ],
  },
  {
    key: "courses", label: "المساقات", group: "teach", page: "teaching", kind: "list", one: "مساق", ordered: true,
    about: "المساقات اللي درّسها، مجمّعة حسب المجال.",
    title: (i) => i.titleAr, sub: (i) => `${i.titleOriginal} · ${i.category?.name?.ar ?? ""}`,
    create: () => ({ id: id("course"), titleOriginal: "", titleAr: "", category: courseCategories[0] }),
    fields: [
      { key: "title", label: "اسم المساق", type: "bi", flat: ["titleAr", "titleOriginal"], required: true },
      { key: "category", label: "المجال", type: "select", options: courseCategories.map((c) => ({ value: c.id, label: c.name.ar })), fromValue: (v) => v?.id ?? "", toValue: (v) => courseCategories.find((c) => c.id === v) },
    ],
  },
  {
    key: "skills", label: "الأدوات والمهارات", group: "teach", page: "teaching", kind: "form",
    about: "البرامج والتخصصات التقنية بصفحة التدريس.",
    fields: [
      { key: "softwareTools", label: "البرامج", type: "lines", ltr: true, required: true, help: "كل برنامج بسطر. البرنامج الجديد بيظهر برمز نصي لحد ما ينضاف شعاره." },
      { key: "technicalSpecializations", label: "التخصصات التقنية", type: "biList", required: true },
    ],
  },
  {
    key: "awards", label: "الجوائز", group: "teach", page: "activities", kind: "list", one: "جائزة",
    about: "الجوائز والتكريمات. الموقع بيرتبها حسب السنة.",
    title: (i) => i.title?.ar, sub: (i) => `${i.year}${i.yearInferred ? "*" : ""} · ${i.organization?.ar ?? ""}`,
    create: () => ({ id: id("award"), title: bi(), organization: bi(), year: thisYear, location: bi(), status: "verified" }),
    fields: [
      { key: "title", label: "اسم الجائزة", type: "bi", required: true },
      { key: "organization", label: "الجهة المانحة", type: "bi", required: true },
      { key: "year", label: "السنة", type: "year", required: true, half: true },
      { key: "yearInferred", label: "السنة تقديرية", type: "bool", half: true, note: "بتظهر معها علامة *." },
      { key: "location", label: "المكان", type: "bi" },
    ],
  },
  {
    key: "workshops", label: "الدورات وورش العمل", group: "teach", page: "activities", kind: "list", one: "دورة", ordered: true,
    about: "بتظهر بصفحة الجوائز والتدريب، بالترتيب اللي بتختاره هون.",
    title: (i) => i.title?.ar, sub: (i) => [i.year, i.organizer?.ar].filter(Boolean).join(" · ") || "بدون سنة أو جهة",
    create: () => ({ id: id("ws"), title: bi() }),
    fields: [
      { key: "title", label: "اسم الدورة", type: "bi", required: true },
      { key: "organizer", label: "الجهة المنظمة", type: "bi" },
      { key: "year", label: "السنة", type: "text", ltr: true, half: true, pattern: /^\d{4}$/, patternHint: "أربع أرقام، أو اتركها فاضية." },
    ],
  },
  {
    key: "gallery", label: "معرض الصور", group: "teach", page: "gallery", kind: "list", one: "صورة",
    about: "صور حقيقية بس. الصورة ما بتظهر على الموقع إلا بعد تفعيل الموافقة.",
    title: (i) => i.caption?.ar || i.alt?.ar || "صورة بدون عنوان", sub: (i) => [i.date, i.place?.ar].filter(Boolean).join(" · ") || "بدون تاريخ أو مكان", badge: (i) => (i.approved ? undefined : "مخفية"),
    create: () => ({ id: id("photo"), src: "", alt: bi(), caption: bi(), category: "university", approved: false }),
    fields: [
      { key: "src", label: "الصورة", type: "image", required: true },
      { key: "caption", label: "العنوان", type: "bi", required: true },
      { key: "alt", label: "وصف الصورة", type: "bi", required: true, help: "شو ظاهر بالصورة؟ بيقرأه المكفوفين، وبيظهر إذا ما تحمّلت." },
      { key: "category", label: "التصنيف", type: "select", options: Object.entries(galleryCategories).map(([value, l]) => ({ value, label: l.ar })), half: true },
      { key: "date", label: "التاريخ", type: "text", ltr: true, half: true, placeholder: "2024-05", pattern: /^\d{4}(-(0[1-9]|1[0-2]))?$/, patternHint: "سنة، أو سنة وشهر: 2024-05" },
      { key: "place", label: "المكان", type: "bi" },
      { key: "approved", label: "الدكتور وافق على نشرها، وكل شخص واضح فيها موافق", type: "bool" },
    ],
  },
  { key: "site", label: "الأحجام والرئيسية", group: "look", page: "home", kind: "site", about: "كبّر أو صغّر الخط، ورتّب أقسام الصفحة الرئيسية أو أخفيها.", fields: [] },
];

export const sectionOf = (key: SectionKey) => SECTIONS.find((s) => s.key === key)!;

// ---------- reading, writing and checking values ----------
export const get = (item: Json, path: string): Json => path.split(".").reduce((o, k) => o?.[k], item);
export function set(item: Json, path: string, value: Json): Json {
  const [head, ...rest] = path.split(".");
  const next = Array.isArray(item) ? [...item] : { ...item };
  const v = rest.length ? set(item?.[head] ?? {}, rest.join("."), value) : value;
  if (v === undefined) delete next[head];
  else next[head] = v;
  return next;
}
export const biValue = (item: Json, f: Extract<Field, { type: "bi" }>) =>
  f.flat ? { ar: item[f.flat[0]] ?? "", en: item[f.flat[1]] ?? "" } : { ar: get(item, f.key)?.ar ?? "", en: get(item, f.key)?.en ?? "" };

export const PERIOD = /^\s*(?:(\d{1,2})\/)?(\d{4})\s*[–-]\s*(?:(?:(\d{1,2})\/)?(\d{4})|(Currently|Now))\s*$/i;

export function problems(section: Section, item: Json): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of section.fields) {
    if (f.show && !f.show(item)) continue;
    const v = get(item, f.key);
    if (f.type === "bi") {
      const { ar, en } = biValue(item, f);
      const some = ar.trim() || en.trim();
      if ((f.required || some) && !(ar.trim() && en.trim())) out[f.key] = some ? "اكتبها بالعربي والإنجليزي." : "هالخانة مطلوبة بالعربي والإنجليزي.";
    } else if (f.type === "period") {
      const text = f.mode === "period" ? (item.period ?? "") : `${item.startDate ?? ""} – ${item.isCurrent ? "Currently" : (item.endDate ?? "")}`;
      const m = text.match(PERIOD);
      if (!m) out[f.key] = "حدد البداية والنهاية.";
      else if (m[4] && Number(m[4]) * 12 + Number(m[3] ?? 12) < Number(m[2]) * 12 + Number(m[1] ?? 1)) out[f.key] = "النهاية قبل البداية.";
    } else if (f.type === "biList") {
      if (f.required && !v?.length) out[f.key] = "أضف بنداً واحداً على الأقل.";
      else if (v?.some((x: Json) => !x.ar?.trim() || !x.en?.trim())) out[f.key] = "كل بند لازم يكون بالعربي والإنجليزي.";
    } else if (f.type === "lines") {
      if (f.required && !v?.some((x: string) => x.trim())) out[f.key] = "اكتب سطراً واحداً على الأقل.";
    } else if (f.type === "year") {
      if (!(Number.isInteger(v) && v >= 1950 && v <= thisYear + 2)) out[f.key] = "اكتب سنة صحيحة.";
    } else if (f.type === "text" || f.type === "area" || f.type === "image") {
      if (f.required && !String(v ?? "").trim()) out[f.key] = "هالخانة مطلوبة.";
      else if (f.type === "text" && f.pattern && v && !f.pattern.test(v)) out[f.key] = f.patternHint ?? "الصيغة مش صحيحة.";
    }
  }
  return out;
}

export type Issue = { section: SectionKey; itemId?: string; name: string; message: string };
export function allIssues(drafts: Record<SectionKey, Json>): Issue[] {
  const out: Issue[] = [];
  for (const s of SECTIONS) {
    if (s.kind === "form") for (const [k, message] of Object.entries(problems(s, drafts[s.key]))) out.push({ section: s.key, name: s.fields.find((f) => f.key === k)!.label, message });
    if (s.kind === "list") for (const item of drafts[s.key]) {
      const first = Object.entries(problems(s, item))[0];
      if (first) out.push({ section: s.key, itemId: item.id, name: s.title!(item) || `${s.one} بدون اسم`, message: `${s.fields.find((f) => f.key === first[0])!.label}: ${first[1]}` });
    }
  }
  return out;
}

export type Change = { section: SectionKey; kind: "added" | "removed" | "edited" | "order"; name: string };
/** What publishing would change, in words the owner can check. */
export function changesBetween(before: Record<SectionKey, Json>, after: Record<SectionKey, Json>): Change[] {
  const out: Change[] = [];
  for (const s of SECTIONS) {
    const a = before[s.key], b = after[s.key];
    if (eq(a, b)) continue;
    if (s.kind === "form") {
      for (const f of s.fields) if (!eq(get(a, f.key), get(b, f.key))) out.push({ section: s.key, kind: "edited", name: f.label });
    } else if (s.kind === "site") {
      if (!eq(a.sizes, b.sizes)) out.push({ section: s.key, kind: "edited", name: "أحجام الخط" });
      if (!eq(a.homeSections, b.homeSections)) out.push({ section: s.key, kind: "edited", name: "أقسام الرئيسية" });
      if (!eq(a.homePhotoId, b.homePhotoId)) out.push({ section: s.key, kind: "edited", name: "صورة الرئيسية" });
      if (!eq(a.featuredIds, b.featuredIds)) out.push({ section: s.key, kind: "edited", name: "الأبحاث المختارة" });
    } else {
      const was = new Map(a.map((x: Json) => [x.id, x]));
      const now = new Set(b.map((x: Json) => x.id));
      const n = out.length;
      for (const x of b) {
        if (!was.has(x.id)) out.push({ section: s.key, kind: "added", name: s.title!(x) || `${s.one} بدون اسم` });
        else if (!eq(was.get(x.id), x)) out.push({ section: s.key, kind: "edited", name: s.title!(x) || `${s.one} بدون اسم` });
      }
      for (const x of a) if (!now.has(x.id)) out.push({ section: s.key, kind: "removed", name: s.title!(x) });
      if (out.length === n) out.push({ section: s.key, kind: "order", name: "الترتيب" });
    }
  }
  return out;
}
