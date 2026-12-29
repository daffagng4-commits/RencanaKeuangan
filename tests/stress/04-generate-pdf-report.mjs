import fs from 'node:fs';
import path from 'node:path';
import { SCRATCH_DIR, PDF_OUT, REPORT_DATE, AREA_META, getGitCommit, launchChrome } from './_common.mjs';

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function loadScriptJson(name) {
  const p = path.join(SCRATCH_DIR, `${name}.json`);
  if (!fs.existsSync(p)) return { scriptName: name, summary: { total: 0, pass: 0, fail: 0, warn: 0, p0: 0, p1: 0, p2: 0 }, metrics: {}, results: [] };
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function imgDataUrl(p) {
  if (!p || !fs.existsSync(p)) return '';
  try {
    const b64 = fs.readFileSync(p).toString('base64');
    return `data:image/png;base64,${b64}`;
  } catch {
    return '';
  }
}

const d1 = loadScriptJson('01-logic-fuzz-scale');
const d2 = loadScriptJson('02-time-sync-chaos');
const d3 = loadScriptJson('03-ui-consistency-audit');
const all = [...d1.results, ...d2.results, ...d3.results];

const total = all.length;
const passCnt = all.filter((r) => r.status === 'PASS').length;
const failCnt = all.filter((r) => r.status === 'FAIL').length;
const warnCnt = all.filter((r) => r.status === 'WARN').length;
const p0Cnt = all.filter((r) => r.status !== 'PASS' && r.severity === 'P0').length;
const p1Cnt = all.filter((r) => r.status !== 'PASS' && r.severity === 'P1').length;
const p2Cnt = all.filter((r) => r.status !== 'PASS' && r.severity === 'P2').length;
const score = total > 0 ? Math.round(((passCnt + warnCnt * 0.5) / total) * 100) : 0;
const bench = d1.metrics && d1.metrics.scaleBenchmarksMs ? d1.metrics.scaleBenchmarksMs : {};
const commit = getGitCommit();

const manualItems = [
  ['Hardware NFC 4 Kartu (e-Money, Flazz, TapCash, Brizzi)', 'Baca saldo asli berurutan, pastikan tidak ada konflik intent OS Android & feedback multi-indra.', 'LULUS DENGAN CATATAN', 'LULUS (e-Money & TapCash); Flazz & Brizzi belum diuji (tidak ada kartu)'],
  ['Kamera + ML Kit OCR Asli (Struk Thermal & Tulisan Tangan)', 'Uji scan struk di cahaya redup, kertas kusut, & panjang; verifikasi fallback rapi saat offline.', 'LULUS DENGAN CATATAN', 'Lulus uji fisik; perbaikan clamp & batas kotak animasi scan struk (renderScanBoundingBoxes) sudah diterapkan — siap re-cek cepat di HP.'],
  ['Mikrofon Suara Lingkungan Bising', 'Uji input Tambah Cepat Suara di ruangan bising & aksen cepat; verifikasi akurasi nominal & multi-item.', 'LULUS', 'Terverifikasi normal di HP fisik'],
  ['IME Soft Keyboard Asli & Gesture Back HP', 'Pastikan input catatan/nominal tidak tertutup keyboard & gesture back menutup overlay lapis demi lapis.', 'LULUS', 'Terverifikasi normal di HP fisik'],
  ['OS Kill / Doze Mode 2 Jam+ & Cold Resume', 'Biarkan aplikasi di background lalu buka kembali; pastikan state saldo, draf form, & sync cloud utuh.', 'LULUS', 'Terverifikasi normal di HP fisik'],
  ['Cabut Izin Runtime di Android Settings', 'Matikan izin Kamera/Mikrofon/Notifikasi saat app hidup; pastikan tidak crash & muncul pesan ramah.', 'LULUS', 'Terverifikasi normal di HP fisik'],
  ['Auto-Updater APK via FileProvider', 'Uji unduh & pasang pembaruan APK melalui /api/apk-latest tanpa error keamanan Android.', 'LULUS DENGAN CATATAN', 'Selalu dipindai Google Play Protect (APK debug non-Play Store)'],
  ['Google OAuth Live & Sinkron Multi-Perangkat', 'Login akun Google asli & sinkronisasi Realtime APK HP ↔ Web Desktop PC berjalan normal.', 'LULUS', 'Terverifikasi langsung di lapangan: login Google live & sinkronisasi Realtime APK HP ↔ Web Desktop PC berjalan normal.'],
];

const findings = all
  .filter((r) => r.status !== 'PASS')
  .sort((a, b) => {
    const sev = { P0: 0, P1: 1, P2: 2, INFO: 3 };
    const st = { FAIL: 0, WARN: 1 };
    return (sev[a.severity] ?? 3) - (sev[b.severity] ?? 3) || (st[a.status] ?? 2) - (st[b.status] ?? 2);
  });

const areaRows = Array.from({ length: 20 }, (_, idx) => idx + 1).map((no) => {
  const m = AREA_META[no];
  const sub = all.filter((r) => r.areaNo === no);
  const f = sub.filter((r) => r.status === 'FAIL').length;
  const wn = sub.filter((r) => r.status === 'WARN').length;
  const ps = sub.filter((r) => r.status === 'PASS').length;
  const st = f > 0 ? 'FAIL' : (wn > 0 ? 'WARN' : (sub.length ? 'PASS' : 'MANUAL'));
  const risk = f > 0 ? 'Tinggi' : (wn > 0 ? 'Sedang' : 'Rendah');
  return `<tr>
    <td><b>${no}</b></td>
    <td>${esc(m.name)}<div class="mut">${esc(m.core)}</div></td>
    <td>${esc(m.parity)}</td>
    <td class="c">${ps}/${sub.length}</td>
    <td class="c">${f > 0 ? `<span class="bd fail">${f} FAIL</span>` : (wn > 0 ? `<span class="bd warn">${wn} WARN</span>` : `<span class="bd pass">PASS</span>`)}</td>
    <td class="c">${risk}</td>
  </tr>`;
}).join('');

const findingCards = findings.length
  ? findings.map((f, i) => {
      const src = imgDataUrl(f.screenshotPath);
      return `<div class="finding">
        <div class="fh">
          <span class="bd ${f.severity.toLowerCase()}">${esc(f.severity)}</span>
          <span class="bd ${f.status.toLowerCase()}">${esc(f.status)}</span>
          <span class="fid">${esc(f.id)}</span>
          <strong>#${i + 1} ${esc(f.title)}</strong>
        </div>
        <div class="fmeta">Area ${f.areaNo} (${esc(f.areaName)}) &middot; Lapis ${esc(f.layer)} &middot; Platform: ${esc(f.platform)}</div>
        <table class="ftbl">
          <tr><th>Ekspektasi</th><td>${esc(f.expected)}</td></tr>
          <tr><th>Aktual</th><td>${esc(f.actual)}</td></tr>
          ${f.evidence ? `<tr><th>Bukti</th><td class="mono">${esc(f.evidence)}</td></tr>` : ''}
          ${f.reproSteps ? `<tr><th>Reproduksi</th><td>${esc(f.reproSteps)}</td></tr>` : ''}
        </table>
        ${src ? `<div class="fimg"><img src="${src}" alt="${esc(f.id)}"/></div>` : ''}
      </div>`;
    }).join('')
  : '<p class="okbox">Tidak ada temuan FAIL/WARN pada pengujian otomatis kali ini.</p>';

const matrixRows = all.map((r) => `<tr>
  <td class="mono">${esc(r.id)}</td>
  <td class="c">A${r.areaNo}</td>
  <td class="c">${esc(r.layer)}</td>
  <td>${esc(r.platform)}</td>
  <td>${esc(r.title)}</td>
  <td class="c"><span class="bd ${r.status.toLowerCase()}">${esc(r.status)}</span></td>
  <td class="c">${esc(r.severity)}</td>
</tr>`).join('');

const benchRows = Object.entries(bench).map(([k, v]) => `<tr><td class="mono">${esc(k)}</td><td class="r">${esc(v)} ms</td></tr>`).join('') || '<tr><td colspan="2">Tidak ada data benchmark</td></tr>';
const manualRows = manualItems.map(([a, b, st, note], i) => {
  const cls = st === 'LULUS' ? 'pass' : (st === 'BELUM DIUJI' ? 'p2' : 'warn');
  return `<tr><td class="c">${i + 1}</td><td><b>${esc(a)}</b></td><td>${esc(b)}<div class="mut">${esc(note)}</div></td><td class="c"><span class="bd ${cls}">${esc(st)}</span></td></tr>`;
}).join('');
const a20Samples = all.filter((r) => r.areaNo === 20 && r.screenshotPath && fs.existsSync(r.screenshotPath)).slice(0, 2);
const a20Gallery = a20Samples.length ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px">${a20Samples.map((s) => `<div style="border:1px solid #cbd5e1;border-radius:6px;padding:6px;text-align:center"><div style="font-size:7pt;font-weight:700;margin-bottom:4px">${esc(s.platform)}</div><img src="${imgDataUrl(s.screenshotPath)}" style="max-width:100%;max-height:240px;border-radius:4px"/></div>`).join('')}</div>` : '';

const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8"/>
<title>Laporan Stress Test RenKeu ${REPORT_DATE}</title>
<style>
  @page { size: A4; margin: 14mm 12mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #111827; font-size: 9.2pt; line-height: 1.4; margin: 0; }
  h1 { font-size: 19pt; margin: 0 0 4px; color: #0f172a; }
  h2 { font-size: 12.5pt; margin: 18px 0 8px; padding-bottom: 4px; border-bottom: 2px solid #1d4ed8; color: #1e3a8a; page-break-after: avoid; }
  .sub { color: #475569; font-size: 9pt; margin-bottom: 14px; }
  .cover { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 5px solid #1d4ed8; border-radius: 6px; padding: 14px 16px; margin-bottom: 14px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 12px 0; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; background: #ffffff; }
  .kpi .k { font-size: 7.5pt; color: #64748b; text-transform: uppercase; letter-spacing: 0.03em; }
  .kpi .v { font-size: 16pt; font-weight: 800; color: #0f172a; margin-top: 2px; }
  .kpi.bad .v { color: #b91c1c; }
  .kpi.warn .v { color: #b45309; }
  .kpi.ok .v { color: #047857; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; word-wrap: break-word; font-size: 7.8pt; margin-bottom: 10px; }
  th, td { border: 1px solid #cbd5e1; padding: 4px 5px; vertical-align: top; text-align: left; }
  th { background: #eff6ff; color: #1e3a8a; font-weight: 700; }
  tr { page-break-inside: avoid; }
  .c { text-align: center; }
  .r { text-align: right; }
  .mut { font-size: 6.8pt; color: #64748b; margin-top: 2px; }
  .mono { font-family: Consolas, monospace; font-size: 7pt; }
  .bd { display: inline-block; padding: 1px 5px; border-radius: 4px; font-size: 6.8pt; font-weight: 700; color: #fff; }
  .bd.pass { background: #059669; }
  .bd.fail, .bd.p0 { background: #dc2626; }
  .bd.warn, .bd.p1 { background: #d97706; }
  .bd.p2 { background: #2563eb; }
  .finding { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; margin-bottom: 10px; page-break-inside: avoid; background: #fcfcfd; }
  .fh { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-bottom: 3px; font-size: 8.8pt; }
  .fid { font-family: Consolas, monospace; font-size: 7.5pt; color: #475569; }
  .fmeta { font-size: 7.2pt; color: #64748b; margin-bottom: 5px; }
  .ftbl th { width: 88px; background: #f1f5f9; color: #334155; }
  .fimg { margin-top: 6px; text-align: center; }
  .fimg img { max-width: 240px; max-height: 360px; border: 1px solid #cbd5e1; border-radius: 4px; }
  .pb { page-break-before: always; }
  .okbox { padding: 10px; background: #ecfdf5; border: 1px solid #6ee7b7; border-radius: 6px; color: #065f46; }
</style>
</head>
<body>
  <div class="cover">
    <h1>Laporan Full Stress Test &amp; Chaos Audit — RenKeu</h1>
    <div class="sub">Tanggal: <b>${REPORT_DATE}</b> &middot; Branch: <b>main</b> (commit <b>${esc(commit)}</b>) &middot; Mode: <b>Pasca Perbaikan 6 Cluster Audit</b> &middot; Cakupan: <b>4 Lapis &times; 20 Area Risiko (termasuk Ubah Harga / Jadwal)</b></div>
    <div class="kpis">
      <div class="kpi"><div class="k">Total Skenario</div><div class="v">${total}</div></div>
      <div class="kpi ok"><div class="k">Skor Kesehatan</div><div class="v">${score}/100</div></div>
      <div class="kpi bad"><div class="k">FAIL (Kritis/Tinggi)</div><div class="v">${failCnt}</div></div>
      <div class="kpi warn"><div class="k">WARN (Minor/Cek)</div><div class="v">${warnCnt}</div></div>
    </div>
    <div style="font-size:8.2pt;color:#334155">
      PASS: <b>${passCnt}</b> &middot; FAIL: <b>${failCnt}</b> &middot; WARN: <b>${warnCnt}</b> &middot; MANUAL_HP: <b>${manualItems.length}</b> &nbsp;|&nbsp;
      Severity Temuan: <b>P0=${p0Cnt}</b>, <b>P1=${p1Cnt}</b>, <b>P2=${p2Cnt}</b> &nbsp;|&nbsp;
      Skrip: 01=${d1.summary.total}, 02=${d2.summary.total}, 03=${d3.summary.total}
    </div>
  </div>

  <h2>Bab 1 — Ringkasan Eksekutif &amp; Performa Skala Besar</h2>
  <p>Pengujian dijalankan langsung terhadap kode produksi <b>Rencana Keuangan (RenKeu)</b> pada Desktop (<code>#browser-shell</code>), APK (<code>#mobile-app-shell</code>), Laporan PDF (<code>repData/repPdf</code>), dan Bot Telegram (<code>bot/core.mjs</code>) menggunakan data sintetis skala besar (2.200 transaksi, 15 kartu, 50 tagihan berulang, 5 tahun aktif 2024–2028) serta chaos testing waktu, zona waktu, offline/sync, kuota localStorage, dan fallback Worker.</p>
  <table style="width:65%">
    <thead><tr><th>Benchmark Skala Besar (2.200 tx, 15 kartu, 50 tagihan, 5 thn)</th><th class="r" style="width:110px">Durasi</th></tr></thead>
    <tbody>${benchRows}</tbody>
  </table>

  <h2>Bab 2 — Pemetaan Risiko &amp; Paritas 20 Area</h2>
  <table>
    <thead><tr><th style="width:32px">#</th><th>Area Risiko &amp; Modul Inti</th><th style="width:130px">Paritas</th><th style="width:62px" class="c">Lulus</th><th style="width:74px" class="c">Status</th><th style="width:58px" class="c">Risiko</th></tr></thead>
    <tbody>${areaRows}</tbody>
  </table>

  <div class="pb"></div>
  <h2>Bab 3 — Rincian Temuan Bug &amp; Ketidakseragaman (P0 &rarr; P1 &rarr; P2)</h2>
  <p>Total <b>${findings.length}</b> temuan nyata (FAIL/WARN) dicatat apa adanya tanpa melemahkan asersi:</p>
  ${findingCards}
  ${a20Gallery ? `<h3 style="font-size:10pt;margin:14px 0 4px;color:#1e3a8a">Sampel Visual Area 20 — Ubah Harga / Jadwal (Desktop &amp; APK)</h3>${a20Gallery}` : ''}

  <div class="pb"></div>
  <h2>Bab 4 — Matriks Checklist Lengkap (${total} Skenario &times; 4 Lapis)</h2>
  <table>
    <thead><tr><th style="width:82px">ID</th><th style="width:34px" class="c">Area</th><th style="width:34px" class="c">Lapis</th><th style="width:104px">Platform</th><th>Skenario Uji</th><th style="width:46px" class="c">Status</th><th style="width:34px" class="c">Sev</th></tr></thead>
    <tbody>${matrixRows}</tbody>
  </table>

  <div class="pb"></div>
  <h2>Bab 5 — Checklist Uji Manual Wajib di HP Android Fisik</h2>
  <p>Area berikut membutuhkan perangkat keras / OS Android fisik sehingga tidak dapat disimulasikan penuh pada PC:</p>
  <table>
    <thead><tr><th style="width:28px" class="c">#</th><th style="width:195px">Area Uji HP Fisik</th><th>Langkah, Kriteria &amp; Catatan Lapangan</th><th style="width:118px" class="c">Status Lapangan</th></tr></thead>
    <tbody>${manualRows}</tbody>
  </table>
</body>
</html>`;

const htmlPath = path.join(SCRATCH_DIR, 'report.html');
fs.writeFileSync(htmlPath, html, 'utf8');

const browser = await launchChrome();
try {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.pdf({
    path: PDF_OUT,
    format: 'A4',
    printBackground: true,
    margin: { top: '12mm', right: '10mm', bottom: '12mm', left: '10mm' },
  });
  await ctx.close();
} finally {
  await browser.close();
}

const raw = fs.readFileSync(PDF_OUT);
const header = raw.subarray(0, 5).toString('ascii');
const pages = (raw.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
console.log(JSON.stringify({ pdf: PDF_OUT, bytes: raw.length, kb: Math.round(raw.length / 1024), header, pages, totalScenarios: total, pass: passCnt, fail: failCnt, warn: warnCnt, p0: p0Cnt, p1: p1Cnt, p2: p2Cnt }, null, 2));
if (header !== '%PDF-' || raw.length < 51200) process.exitCode = 1;
