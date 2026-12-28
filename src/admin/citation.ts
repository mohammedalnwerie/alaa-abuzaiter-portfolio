import type { Publication } from "@/content/types";

// "M. S. Mohamed Ali" -> { last: "Mohamed Ali", initials: "M. S." }
function split(author: string) {
  const parts = author.trim().split(/\s+/);
  const initials: string[] = [];
  while (parts.length > 1 && /^\p{Lu}\.$/u.test(parts[0])) initials.push(parts.shift()!);
  return { last: parts.join(" "), initials: initials.join(" ") };
}
const inverted = (a: string) => {
  const { last, initials } = split(a);
  return initials ? `${last}, ${initials}` : last;
};
const dash = (pages: string, sep: string) => pages.replace(/\s*[–—-]+\s*/g, sep);

/** APA and BibTeX text built from the record's own fields. */
export function buildCitations(p: Publication): Pick<Publication, "citationApa" | "citationBibtex"> {
  const authors = p.authors.filter((a) => a.trim()).map(inverted);
  const list = authors.length < 2 ? authors.join("") : `${authors.slice(0, -1).join(", ")}, & ${authors.at(-1)}`;
  const vol = p.volume ? `, ${p.volume}${p.issue ? `(${p.issue})` : ""}` : "";
  const pages = p.pages ? dash(p.pages, "–") : "";
  const place = p.publisher ? `${p.location ? `${p.location}: ` : ""}${p.publisher}.` : p.location ? `${p.location}.` : "";
  const apa =
    p.type === "journal"
      ? `${list} (${p.year}). ${p.title}. ${p.sourceName}${vol}${pages ? `, ${pages}` : ""}.`
      : `${list} (${p.year}). ${p.title}. In ${p.sourceName}${pages ? ` (pp. ${pages})` : ""}. ${place}`.trim();

  const kind = { journal: "article", conference: "inproceedings", "book-chapter": "incollection" }[p.type];
  const venue = p.type === "journal" ? "journal" : "booktitle";
  const word = p.title.match(/[A-Za-z]{4,}/)?.[0] ?? "Work";
  const key = `${(split(p.authors[0] ?? "Author").last.match(/[A-Za-z]+/g) ?? ["Author"]).join("")}${p.year}${word}`;
  const rows: [string, string | undefined][] = [
    ["author", authors.join(" and ")],
    ["title", p.title],
    [venue, p.sourceName],
    ["volume", p.volume],
    ["number", p.issue],
    ["pages", p.pages ? dash(p.pages, "--") : undefined],
    ["year", String(p.year)],
    ["publisher", p.publisher],
    ["address", p.location],
    ["doi", p.doi],
  ];
  const bibtex = `@${kind}{${key},\n${rows.filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(",\n")}\n}`;
  return { citationApa: apa, citationBibtex: bibtex };
}

/** Fields that feed the citation text; editing one refreshes it. */
export const CITED_FIELDS = ["title", "authors", "year", "type", "sourceName", "publisher", "volume", "issue", "pages", "doi", "location"];
