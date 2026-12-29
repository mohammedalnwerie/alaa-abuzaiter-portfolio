import { NOW } from "@/lib/now";

// Dates as the CV writes them: "MM/YYYY", "YYYY", or an open end ("Currently" / "Now").
const OPEN = /current|now/i;

/** Decimal year. An end date counts to the end of its month (or year). */
export function point(token: string, isEnd: boolean) {
  if (OPEN.test(token)) return NOW;
  const m = token.match(/(\d{1,2})\/(\d{4})/);
  if (m) return Number(m[2]) + (Number(m[1]) - (isEnd ? 0 : 1)) / 12;
  const y = Number(token.match(/\d{4}/)?.[0]);
  return isEnd ? y + 1 : y;
}

export function parsePeriod(period: string) {
  const [a, b = a] = period.split(/\s[–-]\s/).map((s) => s.trim());
  return { start: point(a, false), end: point(b, true) };
}

export function durationText(start: number, end: number, isAr: boolean) {
  const total = Math.max(1, Math.round((end - start) * 12));
  const y = Math.floor(total / 12);
  const m = total % 12;
  if (!isAr) return [y && `${y} ${y === 1 ? "year" : "years"}`, m && `${m} ${m === 1 ? "month" : "months"}`].filter(Boolean).join(", ");
  const yy = y === 0 ? "" : y === 1 ? "سنة" : y === 2 ? "سنتان" : y <= 10 ? `${y} سنوات` : `${y} سنة`;
  const mm = m === 0 ? "" : m === 1 ? "شهر" : m === 2 ? "شهران" : m <= 10 ? `${m} أشهر` : `${m} شهراً`;
  return [yy, mm].filter(Boolean).join(" و");
}
