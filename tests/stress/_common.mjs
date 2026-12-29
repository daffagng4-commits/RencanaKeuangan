import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const require = createRequire(import.meta.url);

export const REPO_ROOT = 'c:/Users/daffa/Pictures/1checkpoint-untuk antigravity17nov-RencanaKeuangan-main';
export const DIST_DIR = path.join(REPO_ROOT, 'dist');
export const TODAY_STR = new Date().toISOString().slice(0, 10);
export const REPORT_DATE = '2026-12-29';
export const SCRATCH_DIR = 'C:/Users/daffa/.gemini/antigravity/brain/e2a8a3f5-f59c-423e-b876-048ae83d2a49/scratch/stress-test-2026-12-29';
export const SHOT_DIR = path.join(SCRATCH_DIR, 'shots');
export const PDF_OUT = `C:/Users/daffa/Downloads/LAPORAN-STRESS-TEST-RenKeu-${REPORT_DATE}.pdf`;
export const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

fs.mkdirSync(SHOT_DIR, { recursive: true });
fs.mkdirSync(path.dirname(PDF_OUT), { recursive: true });

export const AREA_META = {
  1: { name: 'Visual & Layout Multi-Layar', core: '#browser-shell, #mobile-app-shell, css/v2-ui.css', parity: 'Desktop & APK' },
  2: { name: 'Siklus Hidup Kartu', core: 'js/core/cards.js, p11CardCurrentBal, normCard', parity: 'Desktop, APK & PDF' },
  3: { name: 'Akurasi Rumus & Paritas 4 Jalur', core: 'calc(), repData(), bot/core.mjs, brProjectedYearEndBal', parity: 'Desktop = APK = PDF = Bot' },
  4: { name: 'Animasi, Z-Index & Tumpukan Overlay', core: '.m-fs-open, .entry-overlay, #modal-report, rkHandleAndroidBack', parity: 'Desktop & APK' },
  5: { name: 'Perubahan Waktu & Batas Tanggal', core: 'todayISO(), occ(), rkIsTxRealized(), seasonal.js', parity: 'Desktop & APK' },
  6: { name: 'Multi-Perangkat, Offline & Race Condition', core: 'js/sync.js, mergeAll(), ALL.rev, schedPush()', parity: 'Desktop, APK & Cloud' },
  7: { name: 'Memori & Kuota localStorage Penuh', core: 'save(), rkWriteCache(), snapRaw(), toolSaveLocal()', parity: 'Desktop & APK' },
  8: { name: 'Spam Klik, Back Android & Izin Ditolak', core: '#m-fs-catat, #m-fs-bill-form, #m-fs-transfer, getUserMedia', parity: 'Desktop & APK' },
  9: { name: 'Fuzzing & Input Ekstrem / XSS', core: 'parseRp(), rp(), esc(), rkParseQuickTxMulti(), rkParseIndoReceiptText()', parity: 'Core, UI, PDF & Bot' },
  10: { name: 'Tabrakan Tagihan & Status Lunas', core: 'applyPriceChange(), applyDateShift(), applyCycleChange(), occ()', parity: 'Desktop, APK & Bot' },
  11: { name: 'Cross-Feature Component Consistency', core: 'Kalender, Numpad, Badge Status, Modal/Sheet & Tombol Tutup', parity: 'Desktop & APK (Lapis 4)' },
  12: { name: 'Impor Cadangan Rusak & Migrasi sv3→sv4', core: 'js/core/backup-v2.js, restoreSnap(), migrate(), csv.js', parity: 'Core & Sync' },
  13: { name: 'Ketahanan Cloudflare Worker & AI Fallback', core: '/api/scan-receipt, /api/categorize-tx, /api/apk-latest', parity: 'APK & Worker' },
  14: { name: 'Memory & Event Listener Leak', core: 'DOM Nodes, JS Heap, listener dedup 30x loop', parity: 'Desktop & APK' },
  15: { name: 'Zona Waktu (UTC vs WIB vs WIT)', core: 'todayISO(), rkBillDueStatus(), rkIsTxRealized(), seasonal.js', parity: 'Desktop, APK & Bot' },
  16: { name: 'Tab Ganda, Auth Gate & Transisi Shell', core: 'syncAuthGateVisibility(), setShellMode(), sw.js', parity: 'Web & APK' },
  17: { name: 'Volume / Skala Besar (2.200+ tx)', core: 'calc(), repData("y"), repPdf(), search, backup/CSV', parity: 'Core, PDF & Bot' },
  18: { name: 'Fitur Simulasi (What-If)', core: 'rkScenarioRules(), renderSim(), #tab-sim, #m-tab-sim', parity: 'Desktop & APK' },
  19: { name: 'Fitur Perjalanan (Trip)', core: 'js/ui/trip.js, tripParseRateLocale(), tripBkHasLock()', parity: 'Desktop & APK' },
  20: { name: 'Ubah Harga / Jadwal (Desktop & APK)', core: 'js/core/schedule.js, js/ui/price-modal.js, #modal-scenario, #m-sheet-scenario', parity: 'Desktop = APK = PDF = Bot' },
};

export function getGitCommit() {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

export function createRecorder(scriptName) {
  const results = [];
  const metrics = {};
  const seq = { n: 0 };

  function record(entry) {
    seq.n += 1;
    const areaNo = Number(entry.areaNo) || 0;
    const areaName = entry.areaName || (AREA_META[areaNo] && AREA_META[areaNo].name) || 'Umum';
    const item = {
      id: entry.id || `${scriptName.slice(0, 2)}-A${String(areaNo).padStart(2, '0')}-${String(seq.n).padStart(3, '0')}`,
      areaNo,
      areaName,
      layer: entry.layer || 'L1',
      platform: entry.platform || 'Core',
      title: String(entry.title || 'Unnamed scenario'),
      status: entry.status || 'PASS',
      severity: entry.severity || (entry.status === 'FAIL' ? 'P1' : entry.status === 'WARN' ? 'P2' : 'INFO'),
      expected: String(entry.expected || ''),
      actual: String(entry.actual || ''),
      evidence: String(entry.evidence || ''),
      reproSteps: String(entry.reproSteps || ''),
      screenshotPath: entry.screenshotPath || '',
    };
    results.push(item);
    return item;
  }

  function pass(opts) {
    return record({ ...opts, status: 'PASS', severity: opts.severity || 'INFO' });
  }
  function warn(opts) {
    return record({ ...opts, status: 'WARN', severity: opts.severity || 'P2' });
  }
  function fail(opts) {
    return record({ ...opts, status: 'FAIL', severity: opts.severity || 'P1' });
  }

  function setMetric(k, v) {
    metrics[k] = v;
  }

  function flush() {
    const outPath = path.join(SCRATCH_DIR, `${scriptName}.json`);
    const summary = {
      total: results.length,
      pass: results.filter((r) => r.status === 'PASS').length,
      fail: results.filter((r) => r.status === 'FAIL').length,
      warn: results.filter((r) => r.status === 'WARN').length,
      p0: results.filter((r) => r.status !== 'PASS' && r.severity === 'P0').length,
      p1: results.filter((r) => r.status !== 'PASS' && r.severity === 'P1').length,
      p2: results.filter((r) => r.status !== 'PASS' && r.severity === 'P2').length,
    };
    fs.writeFileSync(outPath, JSON.stringify({ scriptName, generatedAt: new Date().toISOString(), summary, metrics, results }, null, 2));
    console.log(`[${scriptName}] total=${summary.total} PASS=${summary.pass} FAIL=${summary.fail} WARN=${summary.warn} (P0=${summary.p0} P1=${summary.p1} P2=${summary.p2})`);
    return { outPath, summary, metrics, results };
  }

  return { record, pass, warn, fail, setMetric, flush, results, metrics };
}

export async function startDistServer() {
  const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
  };
  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, port, baseUrl: `http://127.0.0.1:${port}/index.html` };
}

export async function launchChrome(extraArgs = []) {
  const { chromium } = require(path.join(REPO_ROOT, 'node_modules/playwright-core'));
  return chromium.launch({
    headless: true,
    executablePath: CHROME_PATH,
    args: ['--no-sandbox', '--disable-dev-shm-usage', ...extraArgs],
  });
}

export async function installOfflineRoute(page, port, customHandler) {
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (customHandler) {
      const handled = await customHandler(route, url);
      if (handled) return;
    }
    if (url.startsWith(`http://127.0.0.1:${port}`) || url.startsWith('data:') || url.startsWith('blob:')) {
      return route.continue();
    }
    return route.abort();
  });
}

export function loadJsdomBoot() {
  return require(path.join(REPO_ROOT, 'tests/schedule/ui.js')).boot;
}

export function safeShotPath(name) {
  const clean = String(name).replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 80);
  return path.join(SHOT_DIR, clean.endsWith('.png') ? clean : `${clean}.png`);
}
