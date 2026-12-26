/**
 * Automated Migration Gates (Fase 0–6).
 *
 *   1. Production Cleanliness Check (Gate M5): 0 artefak proto di index.html & dist/index.html.
 *   2. Card Assets Integrity Check: seluruh .webp di assets/cards/ tersalin utuh ke dist/assets/cards/.
 *   3. CSS Token Audit (Gate #1 — Mode Report di Fase 0): hitung warna hex mentah di luar tokens.css.
 *   4. Bundle Size Budget Report (Gate #12): ukuran index.html, dist/index.html, dan dist/assets/cards/.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
let failed = 0;

function pass(label, detail) {
  console.log('OK     ' + label + (detail ? ' — ' + detail : ''));
}
function fail(label, detail) {
  failed++;
  console.error('GAGAL  ' + label + (detail ? ' — ' + detail : ''));
}

// 1. Gate M5 — Production Cleanliness Check
const FORBIDDEN_PROTO_TOKENS = [
  'rk-p1-bar',
  'PROTO TAHAP 2',
  'proto-google-user',
  'SIMULASI TAP NFC (MODE PROTO BROWSER)',
  'rk-proto-cards-v2',
  'rk-proto-tx-meta-v1',
  'rk_proto_brand_online_cache_v1',
  'rk-proto-qpay-times-v1',
];

const prodTargets = ['index.html', 'dist/index.html'];
const androidIdxRel = 'android/app/src/main/assets/public/index.html';
if (fs.existsSync(path.join(ROOT, androidIdxRel))) {
  prodTargets.push(androidIdxRel);
}
for (const rel of prodTargets) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    fail('Gate M5 (' + rel + ')', 'File belum ada. Jalankan npm run build.');
    continue;
  }
  const content = fs.readFileSync(full, 'utf8');
  const hits = FORBIDDEN_PROTO_TOKENS.filter((tok) => content.includes(tok));
  if (hits.length) {
    fail('Gate M5 (' + rel + ')', 'Artefak proto bocor: ' + hits.join(', '));
  } else {
    pass('Gate M5 (' + rel + ')', '0 artefak proto ditemukan');
  }
}

// 2. Card Assets Integrity & Size Budget Check (Fase 6: 152 file, RIFF/WEBP valid, total <= 15 MB)
const EXPECTED_CARD_COUNT = 152;
const MAX_CARDS_TOTAL_BYTES = 15 * 1024 * 1024;
const srcCardsDir = path.join(ROOT, 'assets', 'cards');
const dstCardsDir = path.join(ROOT, 'dist', 'assets', 'cards');
let dstCardCount = 0;
let dstCardBytes = 0;

function isValidWebpFile(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const hdr = Buffer.alloc(12);
    const n = fs.readSync(fd, hdr, 0, 12, 0);
    fs.closeSync(fd);
    return n === 12 &&
      hdr.toString('ascii', 0, 4) === 'RIFF' &&
      hdr.toString('ascii', 8, 12) === 'WEBP';
  } catch (_) {
    return false;
  }
}

if (!fs.existsSync(srcCardsDir)) {
  fail('Card Assets Integrity', 'Folder assets/cards/ tidak ditemukan.');
} else {
  const srcFiles = fs.readdirSync(srcCardsDir).filter((f) => f.toLowerCase().endsWith('.webp')).sort();
  if (!srcFiles.length) {
    fail('Card Assets Integrity', 'assets/cards/ kosong.');
  } else if (!fs.existsSync(dstCardsDir)) {
    fail('Card Assets Integrity', 'dist/assets/cards/ tidak ditemukan.');
  } else {
    const missing = [];
    const corrupt = [];
    const mismatch = [];
    for (const f of srcFiles) {
      const sp = path.join(srcCardsDir, f);
      const dp = path.join(dstCardsDir, f);
      const sst = fs.statSync(sp);
      if (sst.size <= 0 || !isValidWebpFile(sp)) corrupt.push('src:' + f);
      if (!fs.existsSync(dp)) {
        missing.push(f);
        continue;
      }
      const dst = fs.statSync(dp);
      if (dst.size <= 0 || !isValidWebpFile(dp)) corrupt.push('dist:' + f);
      if (dst.size !== sst.size) mismatch.push(f);
      dstCardCount++;
      dstCardBytes += dst.size;
    }
    const mbTxt = (dstCardBytes / (1024 * 1024)).toFixed(2) + ' MB';
    if (missing.length || corrupt.length || mismatch.length) {
      fail(
        'Card Assets Integrity',
        'missing=' + missing.length + ' corrupt=' + corrupt.length + ' mismatch=' + mismatch.length,
      );
    } else if (srcFiles.length !== EXPECTED_CARD_COUNT) {
      fail('Card Assets Integrity', 'Jumlah file berubah: ' + srcFiles.length + ' (wajib ' + EXPECTED_CARD_COUNT + ')');
    } else if (dstCardBytes > MAX_CARDS_TOTAL_BYTES) {
      fail('Card Assets Budget', 'Total ukuran ' + mbTxt + ' melebihi batas 15.00 MB');
    } else {
      pass(
        'Card Assets Integrity',
        srcFiles.length + ' file .webp RIFF/WEBP valid tersalin utuh (' + mbTxt + ', <= 15.00 MB)',
      );
    }
  }
}

// 3. Gate #1 — CSS Token Audit (Ceiling <= 900 warna hex di luar tokens.css)
const MAX_HEX_OUTSIDE_TOKENS = 900;
const hexRe = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
const cssFiles = ['css/tokens.css', 'css/desktop.css', 'css/mobile.css'];
const hexReport = {};
let hexOutsideTokens = 0;

for (const rel of cssFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    hexReport[rel] = 'missing';
    continue;
  }
  const css = fs.readFileSync(full, 'utf8');
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const matches = noComments.match(hexRe) || [];
  hexReport[rel] = matches.length;
  if (rel !== 'css/tokens.css') hexOutsideTokens += matches.length;
}
const hexDetail = cssFiles.map((f) => f + '=' + hexReport[f]).join(', ') +
  ' | total_di_luar_tokens=' + hexOutsideTokens + ' (ceiling <= ' + MAX_HEX_OUTSIDE_TOKENS + ')';
if (hexOutsideTokens <= MAX_HEX_OUTSIDE_TOKENS) {
  pass('Gate #1 CSS Hex Ceiling', hexDetail);
} else {
  fail('Gate #1 CSS Hex Ceiling', hexDetail);
}

// 4. Gate #12 — Bundle Size Budget Report
const idxSize = fs.existsSync(path.join(ROOT, 'index.html')) ? fs.statSync(path.join(ROOT, 'index.html')).size : 0;
const distIdxSize = fs.existsSync(path.join(ROOT, 'dist', 'index.html')) ? fs.statSync(path.join(ROOT, 'dist', 'index.html')).size : 0;
console.log('INFO   Gate #12 Bundle Size Baseline — ' +
  'index.html=' + (idxSize / 1024).toFixed(1) + ' KB, ' +
  'dist/index.html=' + (distIdxSize / 1024).toFixed(1) + ' KB, ' +
  'dist/assets/cards=' + dstCardCount + ' file (' + (dstCardBytes / (1024 * 1024)).toFixed(2) + ' MB)');

console.log(failed ? '\n' + failed + ' gate migrasi GAGAL.' : '\nSemua gate migrasi Fase 0–7 LULUS.');
process.exit(failed ? 1 : 0);
