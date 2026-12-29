// Copies the snapshot published from the admin panel into src/content/published before a build.
// Usage: node scripts/pull_content.js   (the deploy workflow runs it; see docs/ADMIN_PANEL.md)
// - nothing published yet: leaves the defaults in src/content/*.ts in place
// - database unreachable: exits with an error, so the current site stays up instead of being
//   replaced by older default content
const fs = require('fs');
const path = require('path');
const { url, publishableKey } = require('../src/lib/supabase-config.json');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'src', 'content', 'published');
const MEDIA = path.join(ROOT, 'public', 'media');
const MEDIA_URL = `${url}/storage/v1/object/public/media/`;
const OBJECTS = ['profile', 'skills', 'site'];
const LISTS = ['publications', 'education', 'career', 'leadership', 'awards', 'workshops', 'courses', 'research', 'gallery'];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(address, headers) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(address, { headers, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (e) {
      if (i === 4) throw new Error(`${address.split('?')[0]}: ${e.message}`);
      await wait(i * 2000);
    }
  }
}

// Photos are copied into the site, so it never depends on the database to show them.
async function localImage(src) {
  if (typeof src !== 'string' || !src.startsWith(MEDIA_URL)) return src;
  const name = path.basename(decodeURIComponent(new URL(src).pathname));
  if (!/^[\w.-]+\.(jpe?g|png|webp)$/i.test(name)) throw new Error(`Unexpected image name: ${name}`);
  fs.mkdirSync(MEDIA, { recursive: true });
  fs.writeFileSync(path.join(MEDIA, name), Buffer.from(await (await get(src)).arrayBuffer()));
  return `/media/${name}`;
}

(async () => {
  const res = await get(`${url}/rest/v1/live?select=release_id,data,published_at&limit=1`, { apikey: publishableKey });
  const [live] = await res.json();
  if (!live) return console.log('Nothing published yet: building with the default content.');
  const { data } = live;
  for (const k of LISTS) if (k in data && !Array.isArray(data[k])) throw new Error(`"${k}" should be a list`);
  for (const k of OBJECTS) if (k in data && (typeof data[k] !== 'object' || !data[k] || Array.isArray(data[k]))) throw new Error(`"${k}" should be an object`);
  if (data.profile) {
    data.profile.photo = await localImage(data.profile.photo);
    if (data.profile.photoCutout) data.profile.photoCutout = await localImage(data.profile.photoCutout);
  }
  for (const p of data.gallery ?? []) p.src = await localImage(p.src);
  for (const k of [...LISTS, ...OBJECTS]) fs.writeFileSync(path.join(DIR, `${k}.json`), JSON.stringify(data[k] ?? null));
  fs.writeFileSync(path.join(DIR, 'release.json'), JSON.stringify({ id: live.release_id }));
  // The panel reads this file to tell when a release has reached the public site.
  fs.writeFileSync(path.join(ROOT, 'public', 'version.json'), JSON.stringify({ release: live.release_id }));
  console.log(`Release ${live.release_id} (${live.published_at}): ${Object.keys(data).join(', ') || 'no changed sections'}`);
})().catch((e) => {
  console.error('Could not load the published content.', e.message);
  process.exit(1);
});
