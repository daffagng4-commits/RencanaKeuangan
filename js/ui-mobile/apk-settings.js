/**
 * APK v2 Pengaturan Module (Fase 4):
 * - Pratinjau Laporan PDF Multi-Kartu (#m-report-preview) via repData() & downloadRepPdf()
 * - Cadangan & Ekspor Data v2 (6 opsi seragam) via js/core/backup-v2.js
 * - Bottom Sheet Konfirmasi Impor (#m-sheet-bk-confirm): Gabungkan vs Timpa Semua
 */
'use strict';

(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;

  var pendingImport = null;

  function isMobShell() {
    try {
      if (typeof getShellMode === 'function' && getShellMode() === 'mobile-app') return true;
    } catch (_) {}
    return !!(document.body && document.body.getAttribute('data-shell') === 'mobile-app');
  }

  function escS(s) {
    return typeof esc === 'function'
      ? esc(s)
      : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function triggerDownload(filename, content, mime) {
    try {
      var blob = new Blob([content], { type: mime || 'application/octet-stream' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (_) {}
  }

  function bkMsg(msg) {
    var el = document.querySelector('#mobile-app-shell #m-bk-msg');
    if (el) el.textContent = msg || '';
    if (msg && typeof showMobToast === 'function') showMobToast(msg);
  }

  function ensureImportConfirmSheet(inspected) {
    var ms = document.querySelector('#mobile-app-shell .mob-shell');
    if (!ms) return null;
    var sh = ms.querySelector('#m-sheet-bk-confirm');
    if (!sh) {
      sh = document.createElement('div');
      sh.id = 'm-sheet-bk-confirm';
      sh.className = 'modal-backdrop';
      sh.setAttribute('role', 'dialog');
      sh.setAttribute('aria-modal', 'true');
      sh.innerHTML = '<div class="modal-sheet"><div class="ms-handle"></div>' +
        '<div class="ms-head"><strong class="card-title">Konfirmasi Impor Data</strong>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="m-bkc-close">Batal</button></div>' +
        '<div class="ms-body" id="m-bkc-body" style="gap:10px"></div>' +
        '<div class="ms-foot" style="display:flex;gap:8px">' +
          '<button type="button" class="btn btn-secondary" id="m-bkc-replace" style="flex:1;color:var(--crimson)">Timpa Semua</button>' +
          '<button type="button" class="btn btn-primary" id="m-bkc-merge" style="flex:1">Gabungkan</button>' +
        '</div></div>';
      ms.appendChild(sh);
      sh.addEventListener('click', function (ev) {
        if (ev.target === sh || ev.target.closest('#m-bkc-close')) { sh.classList.remove('open'); pendingImport = null; }
      });
    }
    pendingImport = inspected;
    var body = sh.querySelector('#m-bkc-body');
    var sum = (inspected && inspected.summary) || inspected || {};
    if (body) {
      body.innerHTML =
        '<div style="font-size:0.82rem;line-height:1.45;color:var(--text-secondary)">' +
        'File cadangan valid (' + escS(sum.yearsCount || (inspected.years ? inspected.years.length : 1)) + ' tahun, ' +
        escS(sum.cardCount || 0) + ' kartu, ' + escS(sum.txCount || 0) + ' transaksi). Pilih cara impor:' +
        '</div>';
    }
    sh.querySelector('#m-bkc-merge').onclick = function () {
      if (!pendingImport) return;
      if (typeof rkApplyBackupImport === 'function') {
        var r = rkApplyBackupImport(pendingImport, 'merge');
        if (r && r.ok !== false && typeof renderAll === 'function') renderAll();
      }
      pendingImport = null;
      sh.classList.remove('open');
      bkMsg('Data berhasil digabungkan');
    };
    sh.querySelector('#m-bkc-replace').onclick = function () {
      if (!pendingImport) return;
      if (typeof rkApplyBackupImport === 'function') {
        var r = rkApplyBackupImport(pendingImport, 'replace');
        if (r && r.ok !== false && typeof renderAll === 'function') renderAll();
      }
      pendingImport = null;
      sh.classList.remove('open');
      bkMsg('Seluruh data diganti dengan cadangan');
    };
    sh.classList.add('open');
    return sh;
  }

  function handleApkExport(kind) {
    var yr = (typeof S !== 'undefined' && S.year) ? +S.year : 2026;
    if (kind === 'json') {
      if (typeof rkBuildBackupPayloadV2 === 'function') {
        var payload = rkBuildBackupPayloadV2();
        triggerDownload('rencana-keuangan-backup-v2.json', JSON.stringify(payload, null, 2), 'application/json');
        bkMsg('Cadangan .JSON v2 diunduh');
        return;
      }
    } else if (kind === 'ics') {
      if (typeof rkBuildExportIcs === 'function') {
        var icsRes = rkBuildExportIcs(yr);
        triggerDownload(icsRes.filename || ('pengingat-' + yr + '.ics'), icsRes.ics || '', 'text/calendar');
        bkMsg('Kalender .ICS diunduh');
        return;
      }
    } else if (kind === 'items' || kind === 'bulan' || kind === 'tx' || kind === 'hist') {
      if (typeof rkBuildExportCsv === 'function') {
        var csvRes = rkBuildExportCsv(kind, yr);
        triggerDownload(csvRes.filename || ('ekspor-' + kind + '-' + yr + '.csv'), csvRes.csv || '', 'text/csv;charset=utf-8');
        bkMsg('File ' + (csvRes.filename || '.CSV') + ' diunduh');
        return;
      }
    }
    if (typeof doExport === 'function') doExport(kind);
  }

  function upgradeApkBackupCard() {
    if (!isMobShell()) return;
    var card = document.querySelector('#mobile-app-shell #m-card-settings-backup');
    if (!card || card.dataset.rkBkV2 === '1') return;
    card.dataset.rkBkV2 = '1';
    card.innerHTML =
      '<div class="card-hd" style="margin-bottom:8px"><div><h2 class="card-title">Cadangan &amp; Ekspor Data</h2>' +
      '<div style="font-size:0.71rem;color:var(--text-muted)">Format v2 lengkap multi-kartu &amp; transaksi</div></div></div>' +
      '<div class="bento-2" style="gap:8px">' +
        '<button type="button" class="list-row m-bk-opt" style="justify-content:space-between;padding:9px 10px" data-mexp="json"><span>Cadangan Lengkap</span><span class="badge b-ac">.JSON</span></button>' +
        '<button type="button" class="list-row m-bk-opt" style="justify-content:space-between;padding:9px 10px" data-mexp="items"><span>Tagihan Aktif</span><span class="badge b-em">.CSV</span></button>' +
        '<button type="button" class="list-row m-bk-opt" style="justify-content:space-between;padding:9px 10px" data-mexp="bulan"><span>Ringkasan Bulan</span><span class="badge b-em">.CSV</span></button>' +
        '<button type="button" class="list-row m-bk-opt" style="justify-content:space-between;padding:9px 10px" data-mexp="tx"><span>Riwayat Transaksi</span><span class="badge b-em">.CSV</span></button>' +
        '<button type="button" class="list-row m-bk-opt" style="justify-content:space-between;padding:9px 10px" data-mexp="ics"><span>Kalender Alarm</span><span class="badge b-nt">.ICS</span></button>' +
        '<button type="button" class="list-row m-bk-opt" style="justify-content:space-between;padding:9px 10px" id="m-bk-btn-imp"><span>Impor / Pulihkan</span><span class="badge b-am">IMPOR</span></button>' +
      '</div>' +
      '<input type="file" id="m-bk-file-in" accept=".json,.csv,application/json,text/csv" hidden />' +
      '<div id="m-bk-msg" style="font-size:0.72rem;color:var(--text-muted);margin-top:8px"></div>';

    card.querySelectorAll('[data-mexp]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        handleApkExport(btn.getAttribute('data-mexp'));
      });
    });

    var fileIn = card.querySelector('#m-bk-file-in');
    var impBtn = card.querySelector('#m-bk-btn-imp');
    if (impBtn && fileIn) {
      impBtn.addEventListener('click', function () { fileIn.click(); });
      fileIn.addEventListener('change', function () {
        var f = fileIn.files && fileIn.files[0];
        if (!f) return;
        var rd = new FileReader();
        rd.onload = function () {
          var txt = String(rd.result || '');
          try {
            if (/\.json$/i.test(f.name) || txt.trim().charAt(0) === '{') {
              var obj = JSON.parse(txt);
              var insp = typeof rkInspectBackupJson === 'function' ? rkInspectBackupJson(obj) : null;
              if (!insp || insp.ok === false) {
                bkMsg((insp && insp.error) || 'Format cadangan JSON tidak valid');
                return;
              }
              ensureImportConfirmSheet(insp);
            } else if (typeof rkParseScheduleCsv === 'function') {
              var rows = txt.split(/\r?\n/).filter(Boolean).map(function (ln) { return ln.split(','); });
              var parsed = rkParseScheduleCsv(rows);
              if (parsed && Array.isArray(parsed.items) && parsed.items.length) {
                if (typeof S !== 'undefined' && Array.isArray(S.items)) {
                  parsed.items.forEach(function (it) { S.items.push(it); });
                  if (typeof save === 'function') save();
                  if (typeof renderAll === 'function') renderAll();
                  bkMsg(parsed.items.length + ' tagihan diimpor dari CSV');
                }
              } else {
                bkMsg('Tidak ada baris jadwal CSV yang valid');
              }
            }
          } catch (err) {
            bkMsg('Gagal membaca file: ' + ((err && err.message) || err));
          } finally {
            fileIn.value = '';
          }
        };
        rd.readAsText(f);
      });
    }
  }

  function repHeadLabel(h) {
    if (h === 'RINGKASAN KARTU & TUNAI') return 'Ringkasan Kartu & Tunai';
    if (h === 'MUTASI PINDAH SALDO') return 'Mutasi Pindah Saldo';
    if (h === 'TRANSAKSI KAS') return 'Transaksi Kas';
    if (h === 'TAGIHAN') return 'Tagihan & Cicilan';
    if (h === 'PER BULAN') return 'Ringkasan per Bulan';
    return h;
  }

  function repColLabel(t) {
    return String(t || '').toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); });
  }

  function renderApkReportPreviewV2(kind) {
    if (!isMobShell() || typeof repData !== 'function') return;
    if (typeof MOB_STATE !== 'undefined') MOB_STATE.repKind = kind || MOB_STATE.repKind || 'm';
    var curKind = (typeof MOB_STATE !== 'undefined' && MOB_STATE.repKind) || 'm';
    var D = repData(curKind);
    var box = document.getElementById('m-report-preview');
    var sub = document.getElementById('m-rep-sub');
    if (sub && D) sub.textContent = D.title + ' · ' + D.subtitle;
    document.querySelectorAll('#m-rep-period-slider [data-mrep]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-mrep') === curKind);
    });
    if (!box || !D) return;

    var expandedMap = (typeof MOB_STATE !== 'undefined' && MOB_STATE.repExpanded) || {};
    var summaryHtml = '<div class="bento-2">' + (D.summary || []).map(function (r) {
      return '<div class="m-tile"><div class="m-tile-k">' + escS(r[0]) + '</div><div class="m-tile-v pv" style="font-size:0.86rem">' + escS(r[1]) + '</div></div>';
    }).join('') + '</div>';

    var tables = (D.tables || []).slice();
    var hasCardTable = tables.some(function (t) { return /KARTU/i.test(t.head || ''); });
    if (!hasCardTable && typeof rkGetYearCards === 'function') {
      var yr = (typeof S !== 'undefined' && S.year) ? +S.year : 2026;
      var P = typeof kasLinked === 'function' ? kasLinked() : null;
      var cards = rkGetYearCards(yr);
      tables.unshift({
        head: 'RINGKASAN KARTU & TUNAI',
        cols: [{ t: 'Kartu' }, { t: 'Status' }, { t: 'Saldo', align: 'r' }],
        rows: cards.length
          ? cards.map(function (c) {
              var bal = typeof cardCurrentBal === 'function' ? cardCurrentBal(c, yr, P) : (c.bal || 0);
              return [c.alias || c.bank || 'Kartu', c.active === false ? 'Nonaktif' : 'Aktif', typeof rp === 'function' ? rp(bal) : String(bal)];
            })
          : [['Belum ada kartu', '—', 'Rp 0']],
        total: null
      });
    }

    var tablesHtml = tables.map(function (tbl) {
      var expKey = curKind + ':' + tbl.head;
      var expanded = !!expandedMap[expKey];
      var rows = Array.isArray(tbl.rows) ? tbl.rows : [];
      var visRows = rows.length > 5 && !expanded ? rows.slice(0, 5) : rows;
      var togBtn = rows.length > 5
        ? '<button type="button" class="btn btn-secondary btn-sm" style="width:100%;margin-top:6px" data-mrep-tog="' + escS(expKey) + '">' +
          (expanded ? 'Ringkas (tampilkan 5)' : 'Tampilkan semua (' + rows.length + ')') + '</button>'
        : '';
      return '<div><div style="font-size:0.75rem;font-weight:800;color:var(--text-primary);margin-bottom:5px;display:flex;justify-content:space-between;align-items:center"><span>' + escS(repHeadLabel(tbl.head)) + '</span>' +
        (tbl.total ? '<span class="mono pv" style="font-size:0.73rem;color:var(--accent-ink)">' + escS(tbl.total[1]) + '</span>' : '') + '</div>' +
        '<table class="rep-table"><thead><tr>' + (tbl.cols || []).map(function (c) { return '<th' + (c.align === 'r' ? ' class="r"' : '') + '>' + escS(repColLabel(c.t)) + '</th>'; }).join('') + '</tr></thead>' +
        '<tbody>' + (visRows.length
          ? visRows.map(function (row) {
              return '<tr>' + (tbl.cols || []).map(function (c, i) { return '<td' + (c.align === 'r' ? ' class="r pv"' : '') + '>' + escS(row[i]) + '</td>'; }).join('') + '</tr>';
            }).join('')
          : '<tr><td colspan="' + ((tbl.cols && tbl.cols.length) || 1) + '" style="text-align:center;color:var(--text-muted)">Tidak ada data</td></tr>') +
        '</tbody></table>' + togBtn + '</div>';
    }).join('');

    box.innerHTML = summaryHtml + tablesHtml;
  }

  function refreshSettingsV2() {
    if (!isMobShell()) return;
    upgradeApkBackupCard();
    renderApkReportPreviewV2((typeof MOB_STATE !== 'undefined' && MOB_STATE.repKind) || 'm');
  }

  function wrapHooks() {
    if (typeof window.renderMobReportPreview === 'function' && !window.renderMobReportPreview.__rkApkSetWrapped) {
      var origRep = window.renderMobReportPreview;
      var wRep = function (kind) {
        if (isMobShell()) { renderApkReportPreviewV2(kind); return; }
        return origRep.apply(this, arguments);
      };
      wRep.__rkApkSetWrapped = true;
      window.renderMobReportPreview = wRep;
    }
    if (typeof window.renderMobSettings === 'function' && !window.renderMobSettings.__rkApkSetWrapped) {
      var origSet = window.renderMobSettings;
      var wSet = function () {
        var r = origSet.apply(this, arguments);
        refreshSettingsV2();
        return r;
      };
      wSet.__rkApkSetWrapped = true;
      window.renderMobSettings = wSet;
    }
    if (typeof window.renderMobileApp === 'function' && !window.renderMobileApp.__rkApkSetWrapped) {
      var origMob = window.renderMobileApp;
      var wMob = function () {
        var r = origMob.apply(this, arguments);
        refreshSettingsV2();
        return r;
      };
      wMob.__rkApkSetWrapped = true;
      window.renderMobileApp = wMob;
    }
  }

  function init() {
    wrapHooks();
    if (isMobShell()) refreshSettingsV2();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', function () { wrapHooks(); if (isMobShell()) refreshSettingsV2(); });
})();
