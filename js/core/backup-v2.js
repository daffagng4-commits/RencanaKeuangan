/**
 * Engine Cadangan .JSON v2, Ekspor .CSV (aman dari formula injection), .ICS (2 VALARM), & Impor Aman.
 * Mendukung impor .JSON v2 produksi (sv:4), .JSON v2 prototipe (cardsByYear + txMeta), dan v1 lama (sv<=3).
 * Zero artefak side-store prototipe; seluruh data dilebur ke state kanonik ALL.data[year].cards & P.tx[].
 */

var RK_BACKUP_TX_EXTRAS = [
  'cardId', 'apkCardSource', 'isTransfer', 'isTransferFee',
  'transferGroupId', 'transferRole', 'transferFromCardId', 'transferToCardId',
  'transferAdminFee', 'time', 'apkRecordedAt',
  'billItemId', 'billDateKey', 'scheduleKey', 'protoPayKey', 'batchGroupId',
  'brandMode', 'brandOnlineDomain', 'pay', 'realized'
];

function rkCsvSafeCell(val) {
  if (typeof val === 'number' && isFinite(val)) return String(val);
  var s = String(val == null ? '' : val);
  if (/^\s*[=+\-@]/.test(s) || /^[\t\r]/.test(s)) s = "'" + s;
  if (/[";\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function rkToSafeCsv(rows) {
  return '\uFEFF' + (Array.isArray(rows) ? rows : []).map(function (r) {
    return (Array.isArray(r) ? r : []).map(rkCsvSafeCell).join(';');
  }).join('\r\n');
}

function rkBackupCleanName(val) {
  if (val == null) return '';
  if (typeof rkCleanBrandDisplayName === 'function') {
    try {
      var c = rkCleanBrandDisplayName(val);
      if (c) return String(c).trim();
    } catch (_) {}
  }
  if (val && typeof val === 'object') return String(val.name || val.note || val.debtName || '').trim();
  return String(val).trim();
}

function rkBackupCardLabel(cardMap, cardId) {
  if (!cardId || !cardMap[cardId]) return 'Tanpa kartu';
  var c = cardMap[cardId];
  if (typeof isCashCard === 'function' && isCashCard(c)) return String(c.alias || c.bank || 'Dompet Tunai');
  return String(c.alias || c.bank || 'Kartu Debit') + (c.last4 ? ' (.... ' + String(c.last4) + ')' : '');
}

function rkBackupReadBrandCache() {
  var key = typeof BRAND_CACHE_KEY === 'string' ? BRAND_CACHE_KEY : 'rk_brand_online_cache_v1';
  if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
    try {
      var raw = localStorage.getItem(key);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
  }
  return {};
}

function rkBackupWriteBrandCache(obj) {
  var key = typeof BRAND_CACHE_KEY === 'string' ? BRAND_CACHE_KEY : 'rk_brand_online_cache_v1';
  var safeObj = (obj && typeof obj === 'object') ? obj : {};
  if (typeof rkClearBrandOnlineCache === 'function') rkClearBrandOnlineCache();
  if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
    try { localStorage.setItem(key, JSON.stringify(safeObj)); } catch (_) {}
  }
}

function rkBackupFindLinkedKas(allObj) {
  var src = allObj || (typeof ALL !== 'undefined' ? ALL : null);
  if (!src || !src.kas || !src.kas.pr) return null;
  var ids = Object.keys(src.kas.pr);
  for (var i = 0; i < ids.length; i++) {
    if (src.kas.pr[ids[i]] && src.kas.pr[ids[i]].link) return src.kas.pr[ids[i]];
  }
  return null;
}

function rkBuildBackupPayloadV2() {
  if (typeof ALL !== 'undefined' && ALL && ALL.data && typeof S !== 'undefined' && S) {
    ALL.data[S.year] = S;
    ALL.year = S.year;
    if (typeof RK_SCHEMA_VER === 'number') ALL.sv = RK_SCHEMA_VER;
  }
  var allClone = JSON.parse(JSON.stringify(typeof ALL !== 'undefined' && ALL ? ALL : {}));
  var cacheCopy = {};
  var curCache = rkBackupReadBrandCache();
  Object.keys(curCache).forEach(function (k) {
    if (curCache[k]) cacheCopy[k] = String(curCache[k]);
  });
  return {
    rkBackupVersion: 2,
    schemaVersion: typeof RK_SCHEMA_VER === 'number' ? RK_SCHEMA_VER : 4,
    app: 'RenKeu',
    exportedAt: new Date().toISOString(),
    ALL: allClone,
    brandOnlineCache: cacheCopy
  };
}

function rkBuildExportCsv(kind, year) {
  var y = +(year != null ? year : (typeof S !== 'undefined' && S ? S.year : 2026));
  var Y = (typeof ALL !== 'undefined' && ALL && ALL.data && ALL.data[y]) || (typeof S !== 'undefined' ? S : null);
  if (!Y) return { filename: 'export-' + y + '.csv', csv: rkToSafeCsv([]), rows: [] };
  var prevS = typeof S !== 'undefined' ? S : null;
  var prevY = (typeof ALL !== 'undefined' && ALL) ? ALL.year : y;
  var c;
  try {
    if (typeof S !== 'undefined') S = Y;
    if (typeof ALL !== 'undefined' && ALL) ALL.year = y;
    c = typeof calc === 'function' ? calc() : { rows: [], occs: {} };
  } finally {
    if (typeof S !== 'undefined') S = prevS;
    if (typeof ALL !== 'undefined' && ALL) ALL.year = prevY;
  }

  var P = typeof kasLinked === 'function' ? kasLinked() : rkBackupFindLinkedKas();

  if (kind === 'tx') {
    var cards = typeof rkGetYearCards === 'function' ? rkGetYearCards(y) : (Array.isArray(Y.cards) ? Y.cards : []);
    var cardMap = {};
    cards.forEach(function (cd) { if (cd && cd.id != null) cardMap[cd.id] = cd; });
    var rows = [['Tanggal', 'Nama Transaksi', 'Jenis', 'Kategori', 'Kartu / Dompet', 'Nominal']];
    var entries = [];
    var seenTrfGrp = {};
    if (P && Array.isArray(P.tx)) {
      P.tx.forEach(function (x) {
        if (!x || +String(x.d || '').slice(0, 4) !== y) return;
        var info = typeof rkResolveTransferInfo === 'function'
          ? rkResolveTransferInfo(x, y)
          : { isTrf: (typeof isTransferTx === 'function' && isTransferTx(x)), isFee: !!x.isTransferFee };
        if (info.isTrf) {
          var gid = info.groupId || x.id;
          if (seenTrfGrp[gid]) return;
          seenTrfGrp[gid] = true;
          var fName = rkBackupCleanName(info.fromName || 'Kartu Asal');
          var tName = rkBackupCleanName(info.toName || 'Kartu Tujuan');
          entries.push({
            d: x.d,
            rec: Number(x.apkRecordedAt) || 0,
            row: [
              x.d,
              rkBackupCleanName(x.note || '') || ('Pindah saldo ' + fName + ' -> ' + tName),
              'Pindah Saldo',
              'Pindah Saldo',
              fName + ' -> ' + tName,
              Math.round(Number(x.amt) || 0)
            ]
          });
          return;
        }
        var jenis;
        if (info.isFee || x.isTransferFee) jenis = 'Biaya Admin';
        else if (x.debt) jenis = (x.debtKind === 'piutang' || x.debtKind === 'bayar-piutang') ? 'Piutang' : 'Utang';
        else jenis = x.t === '+' ? 'Masuk' : 'Keluar';
        entries.push({
          d: x.d,
          rec: Number(x.apkRecordedAt) || 0,
          row: [
            x.d,
            rkBackupCleanName(x) || (x.cat || 'Transaksi'),
            jenis,
            x.cat || 'Lainnya',
            rkBackupCardLabel(cardMap, x.cardId),
            Math.round(Number(x.amt) || 0)
          ]
        });
      });
    }
    if (P && P.link && typeof kasDerived === 'function') {
      var prevSD = typeof S !== 'undefined' ? S : null;
      var derived = [];
      try {
        if (typeof S !== 'undefined') S = Y;
        derived = kasDerived() || [];
      } finally {
        if (typeof S !== 'undefined') S = prevSD;
      }
      derived.forEach(function (dv) {
        if (!dv || +String(dv.d || '').slice(0, 4) !== y) return;
        entries.push({
          d: dv.d,
          rec: 0,
          row: [
            dv.d,
            rkBackupCleanName(dv) || (dv.cat || 'Tagihan'),
            'Keluar',
            dv.cat || 'Tagihan rutin',
            'Jadwal Otomatis',
            Math.round(Number(dv.amt) || 0)
          ]
        });
      });
    }
    entries.sort(function (a, b) {
      return a.d < b.d ? -1 : a.d > b.d ? 1 : (a.rec - b.rec);
    });
    entries.forEach(function (e) { rows.push(e.row); });
    return { filename: 'riwayat-transaksi-' + y + '.csv', csv: rkToSafeCsv(rows), rows: rows };
  }

  if (kind === 'items') {
    var rowsIt = [['Nama', 'Harga', 'Tiap', 'Satuan', 'Mulai', 'Sampai', 'Jumlah kali', 'Kategori']];
    (Y.items || []).forEach(function (it) {
      rowsIt.push([
        rkBackupCleanName(it),
        Math.round(+it.price || 0),
        it.n,
        it.unit,
        it.start || '',
        it.end || '',
        it.cnt || '',
        it.cat || ''
      ]);
    });
    return { filename: 'daftar-tagihan-jadwal-' + y + '.csv', csv: rkToSafeCsv(rowsIt), rows: rowsIt };
  }

  if (kind === 'hist') {
    var rowsH = [['Tanggal', 'Item', 'Jumlah', 'Status']];
    var ev = [];
    (Y.items || []).forEach(function (it) {
      var occList = (c.occs && c.occs[it.id]) ? c.occs[it.id] : occ(it, y);
      occList.forEach(function (t) { ev.push({ t: t, it: it }); });
    });
    ev.sort(function (a, b) { return a.t - b.t; });
    ev.forEach(function (e) {
      var kk = e.it.id + '|' + isoD(e.t);
      var sx = Y.skip && Y.skip[kk];
      var rtx = typeof realTx === 'function' ? realTx(kk) : null;
      rowsH.push([
        isoD(e.t),
        rkBackupCleanName(e.it),
        sx ? 0 : (rtx ? Math.round(+rtx.amt || 0) : Math.round(priceAt(e.it, e.t))),
        sx ? 'Dilewati' : (Y.paid && Y.paid[kk]) ? 'Lunas' : 'Belum'
      ]);
    });
    return { filename: 'daftar-tagihan-jadwal-' + y + '.csv', csv: rkToSafeCsv(rowsH), rows: rowsH };
  }

  if (kind === 'bulan') {
    var nonTrf = (P && Array.isArray(P.tx))
      ? P.tx.filter(function (x) {
          if (!x || +String(x.d || '').slice(0, 4) !== y) return false;
          if (typeof isTransferTx === 'function' && isTransferTx(x)) return false;
          return true;
        })
      : [];
    var rowsB = [['Bulan', 'Masuk', 'Keluar', 'Penyesuaian', 'Tagihan', 'Selisih Bersih', 'Saldo Akhir']];
    (c.rows || []).forEach(function (r) {
      var mk = y + '-' + pad2(r.m + 1);
      var si = 0, so = 0;
      nonTrf.forEach(function (x) {
        if (String(x.d || '').slice(0, 7) === mk) {
          if (x.t === '+') si += Number(x.amt) || 0;
          else so += Number(x.amt) || 0;
        }
      });
      si = Math.round(si);
      so = Math.round(so);
      rowsB.push([MON[r.m] + ' ' + y, si, so, Math.round(Number(r.ad) || 0), Math.round(Number(r.sp) || 0), si - so, Math.round(Number(r.ak) || 0)]);
    });
    return { filename: 'ringkasan-bulanan-' + y + '.csv', csv: rkToSafeCsv(rowsB), rows: rowsB };
  }

  return { filename: 'export-' + y + '.csv', csv: rkToSafeCsv([]), rows: [] };
}

function rkBuildExportIcs(year) {
  var y = +(year != null ? year : (typeof S !== 'undefined' && S ? S.year : 2026));
  var Y = (typeof ALL !== 'undefined' && ALL && ALL.data && ALL.data[y]) || (typeof S !== 'undefined' ? S : null);
  if (!Y) return { filename: 'tagihan-' + y + '.ics', ics: '' };
  var prevS = typeof S !== 'undefined' ? S : null;
  var prevY = (typeof ALL !== 'undefined' && ALL) ? ALL.year : y;
  var c;
  try {
    if (typeof S !== 'undefined') S = Y;
    if (typeof ALL !== 'undefined' && ALL) ALL.year = y;
    c = typeof calc === 'function' ? calc() : { occs: {} };
  } finally {
    if (typeof S !== 'undefined') S = prevS;
    if (typeof ALL !== 'undefined' && ALL) ALL.year = prevY;
  }
  var icsT = function (s) {
    return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  };
  var dtstamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  var events = [];
  (Y.items || []).forEach(function (it) {
    var cleanNm = rkBackupCleanName(it);
    ((c.occs && c.occs[it.id]) || occ(it, y)).forEach(function (t) {
      var d = isoD(t);
      var kk = it.id + '|' + d;
      if (Y.skip && Y.skip[kk]) return;
      var rtx = typeof realTx === 'function' ? realTx(kk) : null;
      var p = rtx ? (+rtx.amt || 0) : priceAt(it, t);
      var dt = d.replace(/-/g, '');
      var isPaid = !!(Y.paid && Y.paid[kk]);
      var ev = [
        'BEGIN:VEVENT',
        'UID:rk-' + kk + '@rencanakeuangan',
        'DTSTAMP:' + dtstamp,
        'DTSTART;VALUE=DATE:' + dt,
        'SUMMARY:Bayar ' + icsT(cleanNm) + ' (' + rp(p) + ')',
        'DESCRIPTION:Tagihan: ' + icsT(cleanNm) + ' sebesar ' + rp(p) + (isPaid ? ' [Lunas]' : ' [Belum Lunas]'),
        'STATUS:' + (isPaid ? 'CONFIRMED' : 'TENTATIVE')
      ];
      if (!isPaid) {
        ev.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Besok jatuh tempo: ' + icsT(cleanNm), 'TRIGGER:-PT15H', 'END:VALARM');
        ev.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hari ini jatuh tempo: ' + icsT(cleanNm), 'TRIGGER:PT9H', 'END:VALARM');
      }
      ev.push('END:VEVENT');
      events.push(ev.join('\r\n'));
    });
  });
  var ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rencana Keuangan//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    events.join('\r\n'),
    'END:VCALENDAR'
  ].join('\r\n');
  return { filename: 'tagihan-' + y + '.ics', ics: ics };
}

function rkInspectBackupJson(d) {
  if (!d || typeof d !== 'object') return null;
  var isV2 = !!(d.rkBackupVersion >= 2 || (d.ALL && typeof d.ALL === 'object'));
  var rawAll = isV2 ? d.ALL : d;
  if (!rawAll || !(rawAll.data || Array.isArray(rawAll.items))) return null;
  if (rawAll.data !== undefined && (!rawAll.data || typeof rawAll.data !== 'object' || Array.isArray(rawAll.data))) return null;
  var yearsObj = rawAll.data || {};
  var yearKeys = rawAll.data ? Object.keys(yearsObj) : [String(+rawAll.year || 2026)];
  var itemCount = 0;
  if (rawAll.data) {
    for (var yi = 0; yi < yearKeys.length; yi++) {
      var yrObj = yearsObj[yearKeys[yi]];
      if (!yrObj || typeof yrObj !== 'object' || Array.isArray(yrObj)) return null;
      if (yrObj.items !== undefined && !Array.isArray(yrObj.items)) return null;
      itemCount += Array.isArray(yrObj.items) ? yrObj.items.length : 0;
    }
  } else {
    itemCount = rawAll.items.length;
  }
  var cardsByYear = (isV2 && d.cardsByYear && typeof d.cardsByYear === 'object') ? d.cardsByYear : null;
  var cardIdSet = {};
  var cardFallbackCnt = 0;
  var countCards = function (arr) {
    (Array.isArray(arr) ? arr : []).forEach(function (cd) {
      if (cd && cd.id != null && cd.id !== '') cardIdSet[String(cd.id)] = true;
      else if (cd) cardFallbackCnt++;
    });
  };
  if (cardsByYear) {
    Object.keys(cardsByYear).forEach(function (yk) { countCards(cardsByYear[yk]); });
  } else if (rawAll.data) {
    yearKeys.forEach(function (yk) { countCards(yearsObj[yk] && yearsObj[yk].cards); });
  }
  var txCount = 0;
  if (rawAll.kas && rawAll.kas.pr && typeof rawAll.kas.pr === 'object') {
    Object.keys(rawAll.kas.pr).forEach(function (pid) {
      var pr = rawAll.kas.pr[pid];
      if (pr && Array.isArray(pr.tx)) txCount += pr.tx.length;
    });
  }
  return {
    version: isV2 ? (Number(d.rkBackupVersion) || 2) : 1,
    exportedAt: d.exportedAt || '',
    rawAll: rawAll,
    cardsByYear: cardsByYear,
    txMeta: (isV2 && d.txMeta && typeof d.txMeta === 'object') ? d.txMeta : {},
    brandOnlineCache: (isV2 && d.brandOnlineCache && typeof d.brandOnlineCache === 'object') ? d.brandOnlineCache : {},
    yearCount: yearKeys.length,
    cardCount: Object.keys(cardIdSet).length + cardFallbackCnt,
    itemCount: itemCount,
    txCount: txCount
  };
}

function rkMergeProtoExtrasIntoRawAll(rawClone, cardsByYear, txMeta) {
  if (!rawClone || typeof rawClone !== 'object') return;
  if (cardsByYear && typeof cardsByYear === 'object' && rawClone.data) {
    Object.keys(cardsByYear).forEach(function (yk) {
      if (!rawClone.data[yk]) return;
      var srcCards = Array.isArray(cardsByYear[yk]) ? cardsByYear[yk] : [];
      var existing = Array.isArray(rawClone.data[yk].cards) ? rawClone.data[yk].cards.slice() : [];
      var seen = {};
      existing.forEach(function (c) { if (c && c.id != null) seen[String(c.id)] = true; });
      srcCards.forEach(function (c) {
        if (c && (c.id == null || !seen[String(c.id)])) {
          if (c.id != null) seen[String(c.id)] = true;
          existing.push(c);
        }
      });
      rawClone.data[yk].cards = existing;
    });
  }
  if (txMeta && typeof txMeta === 'object' && rawClone.kas && rawClone.kas.pr) {
    Object.keys(rawClone.kas.pr).forEach(function (pid) {
      var pr = rawClone.kas.pr[pid];
      if (!pr || !Array.isArray(pr.tx)) return;
      pr.tx.forEach(function (tx) {
        if (!tx || tx.id == null) return;
        var m = txMeta[tx.id];
        if (!m || typeof m !== 'object') return;
        RK_BACKUP_TX_EXTRAS.forEach(function (k) {
          if (k === 'realized') {
            if (m[k] === true) tx[k] = true;
            return;
          }
          if (tx[k] === undefined && m[k] !== undefined && m[k] !== null && m[k] !== '') {
            tx[k] = m[k];
          }
        });
      });
    });
  }
}

function rkMergeAllV2(incAll) {
  var n = norm(incAll);
  var itemCnt = 0;
  var yrCnt = 0;
  var txCnt = 0;
  var keyRemapByYear = {};
  Object.keys(n.data).forEach(function (k) {
    var src = n.data[k];
    var dst = ALL.data[k];
    if (!dst) {
      ALL.data[k] = src;
      yrCnt++;
      itemCnt += (src.items || []).length;
      return;
    }
    var map = {};
    var usedIds = {};
    (dst.items || []).forEach(function (ex) { usedIds[String(ex.id)] = ex; });
    (src.items || []).forEach(function (it, i) {
      var exSame = (dst.items || []).filter(function (x) { return sameItem(x, it); })[0];
      if (exSame) {
        map[it.id] = exSame.id;
        if (it.brandMode === 'category' && exSame.brandMode !== 'category') exSame.brandMode = it.brandMode;
        if (it.brandOnlineDomain && !exSame.brandOnlineDomain) exSame.brandOnlineDomain = it.brandOnlineDomain;
        return;
      }
      var newId = usedIds[String(it.id)] ? (Date.now() + i + Math.floor(Math.random() * 1e4)) : it.id;
      map[it.id] = newId;
      var cloned = cloneItem(it, newId);
      usedIds[String(newId)] = cloned;
      dst.items.push(cloned);
      itemCnt++;
    });
    keyRemapByYear[k] = map;
    dst.cards = Array.isArray(dst.cards) ? dst.cards : [];
    var hadNoCards = dst.cards.length === 0;
    var addedActiveCards = 0;
    (src.cards || []).forEach(function (sc) {
      if (sc && !dst.cards.some(function (c) { return c.id === sc.id; })) {
        dst.cards.push(sc);
        if (typeof isCardActive === 'function' ? isCardActive(sc) : sc.active !== false) addedActiveCards++;
      }
    });
    if (hadNoCards && addedActiveCards > 0 && !(dst.saldo > 0) && typeof totalCardsInitialBal === 'function') {
      dst.saldo = totalCardsInitialBal(dst.cards, true);
    }
    dst.paid = dst.paid && typeof dst.paid === 'object' ? dst.paid : {};
    dst.skip = dst.skip && typeof dst.skip === 'object' ? dst.skip : {};
    dst.real = dst.real && typeof dst.real === 'object' ? dst.real : {};
    dst.adj = Array.isArray(dst.adj) ? dst.adj : [];
    Object.keys(src.paid || {}).forEach(function (pk) {
      var p = pk.split('|'), m = map[p[0]];
      if (m != null) dst.paid[m + '|' + p[1]] = 1;
    });
    Object.keys(src.skip || {}).forEach(function (pk) {
      var p = pk.split('|'), m = map[p[0]];
      if (m != null) dst.skip[m + '|' + p[1]] = 1;
    });
    Object.keys(src.real || {}).forEach(function (pk) {
      var p = pk.split('|'), m = map[p[0]];
      if (m != null && src.real[pk] && src.real[pk].tx) dst.real[m + '|' + p[1]] = { tx: src.real[pk].tx };
    });
    (src.adj || []).forEach(function (a) {
      if (!dst.adj.some(function (x) { return x.t === a.t && x.amt === a.amt && x.m === a.m && x.note === a.note; })) {
        dst.adj.push(a);
      }
    });
  });
  Object.keys(n.kas.pr).forEach(function (id) {
    var sp = n.kas.pr[id];
    var dp = ALL.kas.pr[id];
    if (!dp) {
      sp.link = false;
      ALL.kas.pr[id] = sp;
      txCnt += (sp.tx || []).length;
      return;
    }
    Object.keys(sp.dt || {}).forEach(function (k) {
      if (!dp.dt[k]) dp.dt[k] = sp.dt[k];
    });
    ['it', 'ck', 'bk', 'lk'].forEach(function (k) {
      (sp[k] || []).forEach(function (x) {
        if (!dp[k].some(function (y) { return y.id === x.id; })) dp[k].push(x);
      });
    });
    (sp.tx || []).forEach(function (x) {
      if (!dp.tx.some(function (y) { return y.id === x.id; })) {
        var txYr = String(x.d || '').slice(0, 4);
        var yMap = keyRemapByYear[txYr];
        if (yMap && x.billItemId != null && yMap[x.billItemId] != null && String(yMap[x.billItemId]) !== String(x.billItemId)) {
          x.billItemId = yMap[x.billItemId];
          if (x.billDateKey) x.scheduleKey = String(x.billItemId) + '|' + x.billDateKey;
        }
        dp.tx.push(x);
        txCnt++;
      }
    });
  });
  return { items: itemCnt, years: yrCnt, txs: txCnt };
}

function rkApplyBackupImport(inspected, mode) {
  if (!inspected || !inspected.rawAll) return { ok: false, error: 'Data cadangan tidak valid.' };
  var actMode = mode === 'replace' ? 'replace' : 'merge';
  var sn = (typeof snap === 'function' && typeof ALL !== 'undefined' && ALL && ALL.data && typeof S !== 'undefined' && S)
    ? snap('Sebelum impor cadangan')
    : null;
  var rawClone = JSON.parse(JSON.stringify(inspected.rawAll));
  rkMergeProtoExtrasIntoRawAll(rawClone, inspected.cardsByYear, inspected.txMeta);

  if (actMode === 'replace') {
    ALL = norm(rawClone);
    S = ALL.data[ALL.year];
    rkBackupWriteBrandCache(inspected.brandOnlineCache || {});
    if (typeof lastData !== 'undefined') lastData = '';
    if (typeof save === 'function') save();
    return { ok: true, mode: 'replace', snapTs: sn ? sn.t : null };
  }

  var merged = rkMergeAllV2(rawClone);
  var curCache = rkBackupReadBrandCache();
  var incCache = inspected.brandOnlineCache || {};
  Object.keys(incCache).forEach(function (k) {
    if (!curCache[k] && incCache[k]) curCache[k] = String(incCache[k]);
  });
  rkBackupWriteBrandCache(curCache);
  if (typeof lastData !== 'undefined') lastData = '';
  if (typeof save === 'function') save();
  return { ok: true, mode: 'merge', merged: merged, snapTs: sn ? sn.t : null };
}

function rkParseScheduleCsv(rows) {
  if (!rows || rows.length < 2) return null;
  var h0 = String(rows[0][0] || '').toLowerCase();
  var h1 = String(rows[0][1] || '').toLowerCase();
  if (h0.indexOf('tanggal jatuh tempo') < 0 || h1.indexOf('nama tagihan') < 0) return null;
  var itemMap = {};
  var items = [];
  var marks = [];
  var U = { hari: 1, minggu: 1, bulan: 1, tahun: 1, sekali: 1 };
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    var dueIso = typeof normDate === 'function' ? normDate(r[0] || '') : '';
    var nm = String(r[1] || '').trim();
    var cat = String(r[2] || 'Tagihan rutin').trim().slice(0, 30);
    var pr = typeof parseRp === 'function' ? parseRp(r[4] || '') : 0;
    var st = String(r[5] || '').trim().toLowerCase();
    var n = Math.max(1, parseInt(r[6], 10) || 1);
    var u = String(r[7] || 'bulan').trim().toLowerCase();
    var start = (typeof normDate === 'function' ? normDate(r[8] || '') : '') || dueIso;
    if (!nm || pr <= 0 || !U[u] || !start) continue;
    var sig = nm.toLowerCase() + '|' + n + '|' + u + '|' + start;
    if (!itemMap[sig]) {
      var obj = { name: nm, price: pr, n: n, unit: u, start: start, end: '', cnt: 0, cat: cat };
      itemMap[sig] = obj;
      items.push(obj);
    }
    if (dueIso && (st === 'lunas' || st === 'dilewati')) {
      marks.push({ sig: sig, dueIso: dueIso, st: st });
    }
  }
  return { ok: items, marks: marks };
}

if (typeof window !== 'undefined') {
  window.rkCsvSafeCell = rkCsvSafeCell;
  window.rkToSafeCsv = rkToSafeCsv;
  window.rkBuildBackupPayloadV2 = rkBuildBackupPayloadV2;
  window.rkBuildExportCsv = rkBuildExportCsv;
  window.rkBuildExportIcs = rkBuildExportIcs;
  window.rkInspectBackupJson = rkInspectBackupJson;
  window.rkApplyBackupImport = rkApplyBackupImport;
  window.rkParseScheduleCsv = rkParseScheduleCsv;
}
