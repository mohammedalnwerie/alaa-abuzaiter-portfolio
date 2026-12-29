// Postgres jsonb does not keep key order, so equality must not depend on it.
const canonical = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(canonical)
    : v && typeof v === "object"
      ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, canonical(x)]))
      : v;
export const same = (a: unknown, b: unknown) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Re-encodes a photo before upload: right size, and no EXIF or location data left in it. */
export async function preparePhoto(file: File, transparent = false, max = 1800): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("type");
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  const ctx = canvas.getContext("2d")!;
  if (!transparent) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  // A cut-out must really have a see-through background.
  if (transparent && ctx.getImageData(2, 2, 1, 1).data[3] > 20) throw new Error("opaque");
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), transparent ? "image/webp" : "image/jpeg", 0.88));
}
