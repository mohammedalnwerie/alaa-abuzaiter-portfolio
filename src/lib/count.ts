type Forms = { one: string; two: string; few: string; many: string };

/** Arabic counting: 1 and 2 have their own word, 3–10 take the plural, 11+ the singular. */
export function countAr(n: number, f: Forms): string {
  if (n === 1) return f.one;
  if (n === 2) return f.two;
  return `${n} ${n >= 3 && n <= 10 ? f.few : f.many}`;
}

export const countEn = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

/** "2014–2021", or a single year when both ends match. */
export const yearRange = (years: number[]): string => {
  if (!years.length) return "";
  const a = Math.min(...years);
  const b = Math.max(...years);
  return a === b ? String(a) : `${a}–${b}`;
};
