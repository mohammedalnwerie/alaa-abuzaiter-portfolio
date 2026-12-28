// Builds the public CV PDFs by printing the /en/cv and /ar/cv pages with headless Edge or Chrome.
// The PDFs therefore contain exactly what the CV page shows (verified content only,
// no date of birth, home address or personal phone).
// Usage: node scripts/build_public_cv.js   (npm start must be running on :3000)
// CV_BASE and CV_OUT override the site address and the output folder (used by the deploy workflow).
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const BROWSER = [
  process.env.CV_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && fs.existsSync(p));
if (!BROWSER) throw new Error('No Edge or Chrome found. Set CV_BROWSER to its path.');
const BASE = process.env.CV_BASE || 'http://localhost:3000';
const OUT = path.resolve(process.env.CV_OUT || path.join('public', 'documents'));
const targets = [
  { url: `${BASE}/en/cv`, file: 'Alaa_AbuZaiter_CV_Public.pdf' },
  { url: `${BASE}/ar/cv`, file: 'Alaa_AbuZaiter_CV_Public_AR.pdf' },
];

fs.mkdirSync(OUT, { recursive: true });
for (const t of targets) {
  const out = path.join(OUT, t.file);
  const profile = path.join(os.tmpdir(), `edge-cv-${Date.now()}`);
  execFileSync(BROWSER, [
    ...(process.platform === 'linux' ? ['--no-sandbox'] : []),
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    '--virtual-time-budget=8000',
    `--user-data-dir=${profile}`,
    `--print-to-pdf=${out}`,
    t.url,
  ], { stdio: 'ignore' });
  const size = fs.statSync(out).size;
  console.log(`${t.file}: ${(size / 1024).toFixed(1)} KB`);
}
