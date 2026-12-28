// The section published from the admin panel, or the default written in this folder.
// One JSON file per section keeps each page (and the client menu) from carrying the others.
export function published<T>(snapshot: unknown, fallback: T): T {
  return snapshot === null || snapshot === undefined ? fallback : (snapshot as T);
}
