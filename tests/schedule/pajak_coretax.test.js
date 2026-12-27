const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

function makeVC() {
  const vc = new VirtualConsole();
  vc.sendTo(console, { omitJSDOMErrors: true });
  vc.on('jsdomError', (e) => {
    if (/Could not parse CSS stylesheet/i.test(String((e && e.message) || e))) return;
    console.error(e);
  });
  return vc;
}

const PajakParser = require('../../tools/pajak-coretax/parser.js');

const ROOT = path.join(__dirname, '..', '..');

function loadPajakCoretax() {
  const parserJs = fs.readFileSync(path.join(ROOT, 'tools', 'pajak-coretax', 'parser.js'), 'utf8');
  let html = fs.readFileSync(path.join(ROOT, 'tools', 'pajak-coretax', 'index.html'), 'utf8')
    .replace('<script src="../bridge.js"></script>', '')
    .replace('<script src="parser.js"></script>', '<script>' + parserJs + '</script>')
    .replace(/<script[^>]*src="https?:[^"]*"[^>]*><\/script>/g, '')
    .replace(/<link[^>]*href="https?:[^"]*"[^>]*>/g, '');
  const dom = new JSDOM(html, {
    url: 'http://localhost/tools/pajak-coretax/index.html',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: makeVC(),
  });
  const w = dom.window;
  const errs = [];
  w.addEventListener('error', (e) => errs.push(e.message));
  return {
    dom,
    w,
    $: (id) => w.document.getElementById(id),
    setCheck(id, val) {
      const el = w.document.getElementById(id);
      el.checked = val;
      el.dispatchEvent(new w.Event('change', { bubbles: true }));
    },
    setVal(id, val) {
      const el = w.document.getElementById(id);
      el.value = String(val);
      el.dispatchEvent(new w.Event('input', { bubbles: true }));
    },
    normTxt(el) {
      return el.textContent.replace(/\s+/g, ' ').trim();
    },
    errs,
  };
}

(async () => {
  const ctx = loadPajakCoretax();
  const { dom, w, $, setCheck, setVal, normTxt, errs } = ctx;
  const doc = w.document;

  // =========================================================================
  // 1. STOCKBIT: Beli-only, Jual 0,1%, Dividen (Reinvest 100% / Sebagian / Bayar 10%)
  // =========================================================================
  setCheck('bk-ibkr', false);
  setCheck('bk-toko', false);
  setCheck('bk-stockbit', true);
  setCheck('sb-buy', true);
  setCheck('sb-sell', false);
  setCheck('sb-div', false);

  assert.strictEqual(normTxt($('out-total-pay')), 'Rp 0', 'Stockbit beli-only tidak bayar pajak');
  assert.strictEqual($('pay-clear-note').hidden, false, 'Stockbit beli-only menampilkan banner bebas setor');
  assert($('cheat-harta-body').textContent.includes('031 / 032'), 'Daftar Harta menampilkan kode 031 / 032 untuk Stockbit');
  assert($('cheat-harta-body').textContent.includes('Kas/Setara Kas'), 'Daftar Harta menampilkan saldo RDN Stockbit');
  assert($('cheat-income-body').textContent.includes('Hanya beli/simpan'), 'Beli-only tidak perlu isi L-2 penghasilan');

  // Jual saham 0,1%
  setCheck('sb-sell', true);
  assert.strictEqual(normTxt($('out-sb-sell-tax')), 'Rp 15.000', 'Jual Stockbit 15 jt -> PPh Final 0,1% = Rp 15.000');
  assert.strictEqual(normTxt($('out-total-auto')), 'Rp 15.000', 'PPh Final 0,1% masuk kolom dipotong otomatis');
  assert.strictEqual(normTxt($('out-total-pay')), 'Rp 0', 'Jual Stockbit tetap tanpa setor sendiri');

  // Dividen lokal: Reinvest 100%, Sebagian, Bayar 10%
  setCheck('sb-div', true);
  doc.querySelector('[data-sb-div-mode="reinvest"]').click();
  assert.strictEqual(normTxt($('out-total-pay')), 'Rp 0', 'Dividen reinvest 100%: bayar Rp 0');
  assert.strictEqual($('step-as39').hidden, false, 'Dividen reinvest memunculkan kotak AS.39');
  assert.strictEqual(normTxt($('as39-total-idr')), 'Rp 4.000.000', 'Nilai AS.39 = Rp 4.000.000');

  doc.querySelector('[data-sb-div-mode="partial"]').click();
  assert.strictEqual($('sb-div-reinv-wrap').hidden, false, 'Mode Sebagian membuka input nominal reinvestasi');
  assert.strictEqual(normTxt($('out-total-pay')), 'Rp 150.000', 'Dividen 4 jt - reinvest 2,5 jt = 1,5 jt -> PPh 10% = Rp 150.000');
  assert($('billing-cards').textContent.includes('411128-419'), 'Mode Sebagian memunculkan kode billing 411128-419');
  assert.strictEqual(normTxt($('as39-total-idr')), 'Rp 2.500.000', 'AS.39 proporsional Rp 2.500.000');

  doc.querySelector('[data-sb-div-mode="pay10"]').click();
  assert.strictEqual(normTxt($('out-total-pay')), 'Rp 400.000', 'Mode Bayar 10% atas 4 jt -> Rp 400.000');
  assert.strictEqual($('step-as39').hidden, true, 'Mode Bayar 10% penuh menyembunyikan AS.39');

  // =========================================================================
  // 2. IBKR: Beli-only, Jual Gain vs Loss, Dividen Keep (Ps. 24) vs Reinvest ke RI
  // =========================================================================
  setCheck('bk-stockbit', false);
  setCheck('bk-ibkr', true);
  setCheck('ib-buy', true);
  setCheck('ib-sell', false);
  setCheck('ib-div', false);

  assert.strictEqual(normTxt($('out-total-pay')), 'Rp 0', 'IBKR beli-only bayar Rp 0');
  assert($('cheat-harta-body').textContent.includes('Amerika Serikat'), 'Daftar Harta mencatat lokasi Amerika Serikat untuk IBKR');

  // Jual Untung ($1000) + Dividen Keep ($500) @ Kurs 16.000, PKP DN 180jt, WHT 15% -> Ps.24 Rp 1.2jt, Ps.29 Rp 2.4jt
  setCheck('ib-sell', true);
  setCheck('ib-div', true);
  doc.querySelector('[data-ib-div-mode="keep"]').click();
  assert.strictEqual(normTxt($('out-total-auto')), 'Rp 1.200.000', 'Withholding AS 15% atas $500 = Rp 1.200.000');
  assert.strictEqual(normTxt($('out-total-pay')), 'Rp 2.400.000', 'Kurang Bayar SPT IBKR Ps. 29 = Rp 2.400.000');
  assert($('billing-cards').textContent.includes('411618-100'), 'Billing IBKR menampilkan Deposit Pajak 411618-100');
  assert($('cheat-income-body').textContent.includes('Kredit PPh 24: Rp 1.200.000'), 'Contekan L-2 mencantumkan kredit PPh Ps. 24');

  // Rugi (Capital Loss -$500) -> floored Rp 0 per PMK 192/2018
  setVal('in-ib-pnl', '-500');
  assert($('billing-cards').textContent.includes('PMK 192/2018'), 'Rugi saham US menampilkan catatan PMK 192/2018 dan tidak mengurangi dividen/PKP RI');

  // Dividen IBKR Reinvestasi ke NKRI ($500 penuh) -> Bebas PPh RI, wajib AS.39, pajak 15% AS tdk dpt dikreditkan
  setVal('in-ib-pnl', '0');
  setCheck('ib-sell', false);
  doc.querySelector('[data-ib-div-mode="reinvest"]').click();
  assert.strictEqual(normTxt($('out-total-pay')), 'Rp 0', 'Dividen IBKR direpatriasi 100% bebas PPh RI');
  assert.strictEqual(normTxt($('as39-total-idr')), 'Rp 8.000.000', 'Dividen IBKR direinvest $500 x 16.000 masuk AS.39 Rp 8.000.000');
  assert($('cheat-income-body').textContent.includes('tdk dpt dikreditkan'), 'Contekan L-2 menegaskan pajak AS atas dividen bebas tdk dapat dikreditkan');

  // =========================================================================
  // 3. TOKOCRYPTO: Beli-only, Jual 0,21%, Cold Wallet + Exchange LN 1%
  // =========================================================================
  setCheck('bk-ibkr', false);
  setCheck('bk-toko', true);
  setCheck('tk-buy', true);
  setCheck('tk-sell', false);
  setCheck('tk-extra', false);

  assert.strictEqual(normTxt($('out-total-pay')), 'Rp 0', 'Tokocrypto beli-only bayar Rp 0');
  assert($('cheat-harta-body').textContent.includes('039 (Investasi Lainnya)'), 'Daftar Harta Tokocrypto memakai kode 039');

  setCheck('tk-sell', true);
  assert.strictEqual(normTxt($('out-tk-sell-tax')), 'Rp 10.500', 'Jual 5 jt di Tokocrypto -> PPh 22 0,21% = Rp 10.500');
  assert.strictEqual(normTxt($('out-total-auto')), 'Rp 10.500', 'PPh 0,21% masuk dipotong otomatis');
  assert.strictEqual(normTxt($('out-total-pay')), 'Rp 0', 'Jual Tokocrypto lokal tetap tanpa setor sendiri');

  setCheck('tk-extra', true);
  setVal('in-tk-cold-mv', '8.000.000');
  setVal('in-tk-foreign-sell', '10.000.000');
  assert.strictEqual(normTxt($('out-total-pay')), 'Rp 100.000', 'Jual Exchange LN 10 jt -> setor sendiri 1% = Rp 100.000');
  assert($('billing-cards').textContent.includes('411122-100'), 'Billing Kripto LN menampilkan 411122-100');
  assert($('cheat-harta-body').textContent.includes('Cold Wallet'), 'Saldo Cold Wallet masuk Daftar Harta 039');

  // =========================================================================
  // 4. Checklist Dinamis, Transisi 2025, rkGetState/rkSetState & Menu Tools
  // =========================================================================
  $('tax-year').value = '2025';
  $('tax-year').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.strictEqual($('year-2025-banner').hidden, false, 'Tahun 2025 memunculkan catatan transisi PMK 68/2022 -> PMK 50/2025');

  setCheck('bk-stockbit', true);
  setCheck('bk-ibkr', false);
  setCheck('bk-toko', true);
  assert.strictEqual(normTxt($('doc-progress-txt')), '0/2 selesai', 'Checklist hanya menghitung dokumen broker yang dicentang (2 dokumen aktif)');
  setCheck('doc-stockbit', true);
  assert.strictEqual(normTxt($('doc-progress-txt')), '1/2 selesai', 'Checklist naik ke 1/2 selesai');

  const snap = JSON.parse(JSON.stringify(w.rkGetState()));
  $('btn-reset-tax').click();
  assert.strictEqual($('tax-year').value, '2026', 'Reset mengembalikan tahun ke 2026');
  assert.strictEqual($('bk-ibkr').checked, true, 'Reset mengembalikan ceklis default broker');
  w.rkSetState(snap);
  assert.strictEqual($('tax-year').value, '2025', 'rkSetState memulihkan tahun pajak');
  assert.strictEqual($('bk-ibkr').checked, false, 'rkSetState memulihkan status ceklis broker');
  assert.strictEqual(normTxt($('doc-progress-txt')), '1/2 selesai', 'rkSetState memulihkan checklist dokumen');

  const devHtml = fs.readFileSync(path.join(ROOT, 'index.dev.html'), 'utf8');
  assert(devHtml.includes('href="tools/pajak-coretax/index.html"'), 'Tautan Panduan Pajak Coretax terdaftar di index.dev.html');

  // =========================================================================
  // 5. Auto-Detect Parser & Ekstraktor PDF Biner + Auto-Fill UI
  // =========================================================================
  // 5A. Deteksi & parsing langsung per tipe dokumen
  const sbParsed = PajakParser.parseDocument(
    'PT STOCKBIT SEKURITAS DIGITAL\nTahun Pajak: 2026\nPenjualan Saham di Bursa Efek Rp 18.000.000 PPh Final Rp 18.000\nDividen Tunai Rp 3.000.000\nHarga Perolehan 31 Des Rp 20.000.000\nSaldo Cash RDN Rp 250.000',
    'tax-report-2026.pdf'
  );
  assert.strictEqual(sbParsed.broker, 'stockbit', 'Deteksi broker Stockbit akurat');
  assert.strictEqual(sbParsed.data.sellGross, 18000000, 'Ekstrak bruto penjualan Stockbit 18 jt');
  assert.strictEqual(sbParsed.data.divGross, 3000000, 'Ekstrak dividen Stockbit 3 jt');
  assert.strictEqual(sbParsed.data.rdn, 250000, 'Ekstrak RDN Stockbit 250 rb');

  const f1042 = PajakParser.parseDocument(
    'Form 1042-S Foreign Person US Source Income\nInteractive Brokers\nBox 2 Gross income: $400.00\nTax rate: 15.00%\nBox 7a Federal tax withheld: $60.00',
    '1042s.pdf'
  );
  assert.strictEqual(f1042.broker, 'ibkr-1042s', 'Deteksi IBKR 1042-S akurat');
  assert.strictEqual(f1042.data.divGrossUsd, 400, 'Ekstrak Box 2 $400');
  assert.strictEqual(f1042.data.whtUsd, 60, 'Ekstrak Box 7a $60');
  assert.strictEqual(f1042.data.whtRate, 15, 'Deteksi rate 15%');

  const ibLossCsv = PajakParser.parseDocument(
    'Statement,Data,Broker,Interactive Brokers LLC\nRealized & Unrealized Performance Summary,Total,,0,0,0,0,0,0,-420.50,0,0,0,0',
    'ibkr_activity_2026.csv'
  );
  assert.strictEqual(ibLossCsv.broker, 'ibkr-activity', 'Deteksi IBKR Activity CSV akurat');
  assert.strictEqual(ibLossCsv.data.realizedPnlUsd, -420.5, 'Ekstrak rugi realized negatif -420.5 USD');

  const tokoCsv2025 = PajakParser.parseDocument(
    'Date,Type,Asset,Total (IDR),PPh Pasal 22 (IDR),PPN (IDR)\n2025-03-10,SELL,BTC,10.000.000,10.000,11.000\n2025-10-12,SELL,BTC,10.000.000,21.000,0',
    'tokocrypto_2025.csv'
  );
  assert.strictEqual(tokoCsv2025.broker, 'tokocrypto', 'Deteksi CSV Tokocrypto akurat');
  assert.strictEqual(tokoCsv2025.data.sellGross, 20000000, 'Jumlah penjualan CSV Tokocrypto 20 jt');
  assert(tokoCsv2025.warnings.some((x) => /transisi PMK 68\/2022/i.test(x)), 'CSV 2025 lintas Agustus memunculkan peringatan transisi');

  const unk = PajakParser.parseDocument('Struk belanja supermarket tanpa broker', 'struk.txt');
  assert.strictEqual(unk.broker, 'unknown', 'Dokumen tak dikenal ditandai unknown');
  assert.strictEqual(unk.audit.status, 'error', 'Audit status dokumen unknown = error');

  const fakeFn = PajakParser.parseDocument('Dokumen acak tanpa informasi pajak atau broker', 'stockbit_fake.pdf');
  assert.strictEqual(fakeFn.broker, 'unknown', 'Nama file stockbit tanpa konten broker ditolak (unknown)');
  assert.strictEqual(fakeFn.audit.status, 'error', 'Audit status dokumen nama-file-palsu = error');

  // 5A-2. Rekonstruksi baris Y/X dari PDF.js items + multi-line lookahead
  const scrambledPdfItems = [
    { str: 'Rp 14.000.000', transform: [1, 0, 0, 1, 320, 680] },
    { str: 'Total Penjualan Saham', transform: [1, 0, 0, 1, 72, 680] },
    { str: 'PT STOCKBIT SEKURITAS DIGITAL', transform: [1, 0, 0, 1, 72, 740] },
    { str: 'Rp 14.000', transform: [1, 0, 0, 1, 320, 660] },
    { str: 'PPh Final 0,1%', transform: [1, 0, 0, 1, 72, 660] }
  ];
  const reconstructedText = PajakParser.reconstructPdfLines(scrambledPdfItems);
  const reconstructedLines = reconstructedText.split('\n');
  assert.strictEqual(reconstructedLines.length, 3, 'reconstructPdfLines menyusun 3 baris Y terpisah secara berurutan dari atas ke bawah');
  assert(reconstructedLines[0].includes('PT STOCKBIT'), 'Baris atas Y=740 muncul pertama');
  assert(reconstructedLines[1].indexOf('Total Penjualan Saham') < reconstructedLines[1].indexOf('14.000.000'), 'Item pada baris Y=680 diurutkan kiri-ke-kanan menurut X');
  const sbFromPdfItems = PajakParser.parseDocument(reconstructedText, 'laporan.pdf');
  assert.strictEqual(sbFromPdfItems.broker, 'stockbit', 'Teks hasil rekonstruksi Y/X terdeteksi Stockbit');
  assert.strictEqual(sbFromPdfItems.data.sellGross, 14000000, 'Bruto jual terbaca akurat dari hasil rekonstruksi Y/X');
  assert.strictEqual(sbFromPdfItems.audit.status, 'verified', 'Audit Stockbit konsisten 0,1% berstatus verified');

  const sbLookahead = PajakParser.parseDocument(
    'PT STOCKBIT SEKURITAS DIGITAL\nTotal Penjualan Saham\nRp 15.000.000\nPPh Final 0,1%\nRp 15.000',
    'stockbit.pdf'
  );
  assert.strictEqual(sbLookahead.data.sellGross, 15000000, 'Lookahead baris berikutnya mengekstrak Bruto Jual Stockbit');
  assert.strictEqual(sbLookahead.evidence.sellGross.found, true, 'Evidence sellGross menandai found=true');
  assert(sbLookahead.evidence.sellGross.source.includes('Total Penjualan Saham'), 'Evidence mencatat potongan label sumber');

  const f1042Lookahead = PajakParser.parseDocument(
    'Form 1042-S Foreign Person US Source Income\nInteractive Brokers LLC\nBox 2 Gross income\n$500.00\nBox 7a Federal tax withheld\n$75.00',
    '1042s.pdf'
  );
  assert.strictEqual(f1042Lookahead.data.divGrossUsd, 500, 'Lookahead 1042-S mengekstrak Box 2 multi-baris $500');
  assert.strictEqual(f1042Lookahead.data.whtUsd, 75, 'Lookahead 1042-S mengekstrak Box 7a multi-baris $75');
  assert.strictEqual(f1042Lookahead.audit.status, 'verified', 'Audit 1042-S 15% tepat berstatus verified');

  // 5A-3. Formula audit mismatch & PDF metadata warning
  const sbBadTax = PajakParser.parseDocument(
    'PT STOCKBIT SEKURITAS DIGITAL\nPenjualan Saham di Bursa Efek Rp 18.000.000\nPPh Final 0,1% Rp 500.000',
    'tax.pdf'
  );
  assert.strictEqual(sbBadTax.audit.status, 'review', 'Rasio PPh 0,1% Stockbit yang meleset memicu audit review');
  assert(sbBadTax.audit.checks.some((c) => !c.ok && /0,1%/.test(c.text)), 'Checks mencatat penyimpangan tarif 0,1% Stockbit');

  const f1042Bad = PajakParser.parseDocument(
    'Form 1042-S\nInteractive Brokers\nBox 2 Gross income: $400.00\nBox 7a Federal tax withheld: $10.00',
    '1042s_bad.pdf'
  );
  assert.strictEqual(f1042Bad.audit.status, 'review', 'Rasio Box 7a/Box 2 tidak wajar memicu audit review');

  const canvaMeta = PajakParser.parseDocument(
    'Form 1042-S\nInteractive Brokers\nBox 2 Gross income: $400.00\nBox 7a Federal tax withheld: $60.00',
    '1042s_canva.pdf',
    { creator: 'Canva', producer: 'Canva' }
  );
  assert.strictEqual(canvaMeta.audit.status, 'review', 'Metadata editor manual Canva menurunkan status menjadi review');
  assert(canvaMeta.audit.checks.some((c) => !c.ok && /Canva/i.test(c.text)), 'Audit mencatat peringatan metadata Canva');

  // 5B. Fallback PDF binary parser (uncompressed stream)
  const pdfRaw =
    '%PDF-1.4\n1 0 obj\n<< /Length 130 >>\nstream\nBT /F1 12 Tf 72 720 Td (PT STOCKBIT SEKURITAS DIGITAL) Tj T* (Penjualan Saham di Bursa Efek Rp 12.000.000) Tj ET\nendstream\nendobj\n%%EOF';
  const pdfText = await PajakParser.extractPdfTextFallback(Buffer.from(pdfRaw, 'latin1'));
  assert(pdfText.includes('PT STOCKBIT SEKURITAS DIGITAL') && pdfText.includes('12.000.000'), 'Fallback PDF binary extractor membaca stream Tj dengan akurat');

  // 5C. End-to-end Staging -> Review -> Edit -> Apply & Non-Destructive Merge
  $('btn-reset-tax').click();
  $('btn-demo-import').click();
  assert.strictEqual($('import-results').hidden, false, 'Klik Data Contoh memunculkan #import-results');
  assert.strictEqual(doc.querySelectorAll('#import-cards .imp-card').length, 4, 'Data Contoh menyiapkan 4 kartu pratinjau broker');
  assert.strictEqual($('in-sb-sell-gross').value, '15.000.000', 'Staging tidak menimpa kalkulator sebelum klik Terapkan');
  assert.strictEqual($('btn-apply-all-imports').hidden, false, 'Tombol Terapkan Semua tampil saat ada dokumen menunggu konfirmasi');
  assert(doc.querySelectorAll('#import-cards .imp-src').length > 0, 'Kartu review menampilkan cuplikan baris sumber (.imp-src)');
  assert(doc.querySelectorAll('#import-cards .audit-pill').length === 4, 'Setiap kartu menampilkan badge status audit');

  // Edit nilai Pasar 31 Des Stockbit dari estimasi 25.000.000 menjadi 29.500.000 sebelum Apply
  const sbMvDraft = doc.querySelector('#import-cards .imp-edit-inp[data-doc-idx="0"][data-field-key="mv"]');
  assert(sbMvDraft, 'Input edit Nilai Pasar 31 Des Stockbit tersedia di kartu pratinjau');
  sbMvDraft.value = '29.500.000';
  sbMvDraft.dispatchEvent(new w.Event('input', { bubbles: true }));

  $('btn-apply-all-imports').click();
  assert.strictEqual($('in-sb-sell-gross').value, '20.000.000', 'Setelah Apply: penjualan Stockbit terisi Rp 20.000.000');
  assert.strictEqual($('in-sb-mv').value, '29.500.000', 'Hasil suntingan user pada kartu review ikut diterapkan (Rp 29.500.000)');
  assert.strictEqual($('sb-sell').checked, true, 'Apply mengaktifkan ceklis jual Stockbit');
  assert.strictEqual($('in-ib-mv').value, '3600', 'Setelah Apply: posisi ETF IBKR terisi $3600');
  assert.strictEqual($('in-ib-pnl').value, '1200', 'Setelah Apply: Realized P/L IBKR terisi $1200');
  assert.strictEqual($('in-tk-sell-gross').value, '8.000.000', 'Setelah Apply: penjualan Tokocrypto terisi Rp 8.000.000');
  assert.strictEqual($('doc-stockbit').checked && $('doc-ibkr-1042s').checked && $('doc-ibkr-stmt').checked && $('doc-tokocrypto').checked, true, 'Apply menandai seluruh checklist dokumen selesai');
  assert.strictEqual($('btn-apply-all-imports').hidden, true, 'Tombol Terapkan Semua tersembunyi setelah semua dokumen diterapkan');

  // Non-destructive apply: terapkan dokumen 1042-S saja tidak boleh menghapus Realized P/L IBKR yang sudah ada
  w.rkImportText(
    'Form 1042-S\nInteractive Brokers\nBox 2 Gross income: $700.00\nBox 7a Federal tax withheld: $105.00',
    'IBKR_1042S_Supplement.pdf',
    { autoApply: true }
  );
  assert.strictEqual($('in-ib-div-gross').value, '700', 'Dokumen suplemen 1042-S memperbarui dividen menjadi $700');
  assert.strictEqual($('in-ib-pnl').value, '1200', 'Non-destructive apply menjaga Realized P/L IBKR ($1200) tetap utuh');

  assert.strictEqual(errs.length, 0, 'Halaman Pajak Coretax bebas error JS: ' + errs.join('; '));
  dom.window.close();
  console.log('OK pajak_coretax: seluruh skenario broker, auto-detect PDF/CSV, kalkulator, contekan L-1/L-2/AS.39, dan menu Tools lulus.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
