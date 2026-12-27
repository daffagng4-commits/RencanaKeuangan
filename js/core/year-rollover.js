/**
 * Engine murni rollover tahun baru, sinkron tagihan terjadwal lintas tahun,
 * peringatan hapus tahun aman, dan bawa saldo terkini kartu (sv:4).
 * Tidak bergantung DOM sehingga dapat diuji di vm dan dipakai Desktop maupun APK.
 */

function rkTodayYear() {
  try {
    if (typeof todayISO === 'function') {
      var iso = String(todayISO() || '');
      var y = parseInt(iso.slice(0, 4), 10);
      if (y >= 1900 && y <= 2200) return y;
    }
  } catch (_) {}
  return new Date().getFullYear();
}

function rkFindLinkedProfile(all) {
  var pr = all && all.kas && all.kas.pr;
  if (!pr || typeof pr !== 'object') return null;
  var ks = Object.keys(pr);
  for (var i = 0; i < ks.length; i++) {
    if (pr[ks[i]] && pr[ks[i]].link) return pr[ks[i]];
  }
  return null;
}

function rkIsRecurringEligibleForYear(it, targetYear) {
  if (!it || typeof it !== 'object') return false;
  if (it.unit === 'sekali') return false;
  var ty = +targetYear;
  if (!(ty >= 1900 && ty <= 2200)) return false;
  if (typeof lastOcc === 'function') {
    var lo = lastOcc(it);
    if (lo != null && isFinite(lo) && lo < Date.UTC(ty, 0, 1)) return false;
  }
  return true;
}

function rkRecurringItemsForYear(all, srcYear, targetYear) {
  var src = all && all.data && all.data[srcYear];
  if (!src || !Array.isArray(src.items)) return [];
  return src.items.filter(function (it) {
    return rkIsRecurringEligibleForYear(it, targetYear);
  });
}

function rkNextBillId(items) {
  var maxId = Date.now();
  (Array.isArray(items) ? items : []).forEach(function (it) {
    if (!it) return;
    var n = Number(it.id);
    if (Number.isFinite(n) && n >= maxId) maxId = n + 1;
  });
  return maxId;
}

function rkCloneItemForYear(it, newId) {
  var base = typeof cloneItem === 'function'
    ? cloneItem(it, newId)
    : JSON.parse(JSON.stringify(it));
  base.id = newId;
  var oid = it && (it.originId != null && String(it.originId).trim() !== '' ? it.originId : it.id);
  if (oid != null && String(oid).trim() !== '') {
    base.originId = String(oid).trim().slice(0, 80);
  }
  return base;
}

function rkNormBillName(name) {
  return String(name == null ? '' : name).trim().toLowerCase().replace(/\s+/g, ' ');
}

function rkItemSyncSignature(it) {
  if (!it) return '';
  var chArr = Array.isArray(it.ch) ? it.ch : [];
  var normCh = chArr.map(function (q) {
    return {
      from: q.from || '',
      to: q.to || '',
      price: +q.price || 0,
      n: +q.n || 1,
      unit: q.unit || 'bulan',
      cut: !!q.cut,
      dates: Array.isArray(q.dates) ? q.dates.slice() : undefined,
      anchor: q.anchor || undefined,
      mv: q.mv || undefined,
    };
  });
  return JSON.stringify({
    price: +it.price || 0,
    n: Math.max(1, +it.n || 1),
    unit: it.unit || 'bulan',
    start: it.start || '',
    end: it.end || '',
    cnt: Math.max(0, +it.cnt || 0),
    cat: String(it.cat || ''),
    brandMode: it.brandMode === 'category' ? 'category' : 'auto',
    brandOnlineDomain: String(it.brandOnlineDomain || ''),
    ch: normCh,
  });
}

function rkCycleShortLabel(it) {
  if (!it) return '';
  if (typeof every === 'function') return every(it);
  return (it.unit === 'sekali') ? 'Sekali' : ('Tiap ' + (it.n || 1) + ' ' + (it.unit || 'bulan'));
}

function rkDescribeBillDiff(src, cur) {
  var parts = [];
  if ((+src.price || 0) !== (+cur.price || 0)) {
    var fmt = typeof rp === 'function' ? rp : function (v) { return 'Rp ' + v; };
    parts.push('Harga ' + fmt(+cur.price || 0) + ' → ' + fmt(+src.price || 0));
  }
  if ((+src.n || 1) !== (+cur.n || 1) || (src.unit || 'bulan') !== (cur.unit || 'bulan')) {
    parts.push('Siklus ' + rkCycleShortLabel(cur) + ' → ' + rkCycleShortLabel(src));
  }
  if ((src.start || '') !== (cur.start || '')) {
    parts.push('Mulai ' + (cur.start || '-') + ' → ' + (src.start || '-'));
  }
  if ((src.end || '') !== (cur.end || '') || (+src.cnt || 0) !== (+cur.cnt || 0)) {
    parts.push('Batas akhir berubah');
  }
  if (String(src.cat || '') !== String(cur.cat || '')) {
    parts.push('Kategori ' + (cur.cat || '-') + ' → ' + (src.cat || '-'));
  }
  if (JSON.stringify(src.ch || []) !== JSON.stringify(cur.ch || [])) {
    parts.push('Riwayat penyesuaian harga berubah');
  }
  return parts.length ? parts : ['Detail tagihan berbeda'];
}

function rkFindMatchingBill(srcItem, targetItems, usedTargetIds) {
  if (!srcItem || !Array.isArray(targetItems)) return null;
  usedTargetIds = usedTargetIds || {};
  var avail = targetItems.filter(function (t) {
    return t && !usedTargetIds[String(t.id)];
  });
  var srcOrigin = String(srcItem.originId != null && String(srcItem.originId).trim() !== '' ? srcItem.originId : srcItem.id);
  var i;
  // 1. Cocokkan originId atau id asal persis
  for (i = 0; i < avail.length; i++) {
    var tOrigin = avail[i].originId != null && String(avail[i].originId).trim() !== '' ? String(avail[i].originId).trim() : '';
    if ((tOrigin && tOrigin === srcOrigin) || String(avail[i].id) === srcOrigin) return avail[i];
  }
  // 2. Cocokkan sameItem penuh
  if (typeof sameItem === 'function') {
    for (i = 0; i < avail.length; i++) {
      if (sameItem(srcItem, avail[i])) return avail[i];
    }
  }
  // 3. Cocokkan nama ternormalisasi + tanggal mulai
  var srcName = rkNormBillName(srcItem.name);
  for (i = 0; i < avail.length; i++) {
    if (rkNormBillName(avail[i].name) === srcName && (avail[i].start || '') === (srcItem.start || '')) {
      return avail[i];
    }
  }
  // 4. Cocokkan nama unik yang belum terpakai
  var nameHits = avail.filter(function (t) {
    return rkNormBillName(t.name) === srcName;
  });
  if (nameHits.length === 1) return nameHits[0];
  return null;
}

function rkDiffBillsAcrossYears(prevItems, curItems, curYear) {
  var srcList = (Array.isArray(prevItems) ? prevItems : []).filter(function (it) {
    return rkIsRecurringEligibleForYear(it, curYear);
  });
  var tgtList = Array.isArray(curItems) ? curItems : [];
  var used = {};
  var added = [];
  var changed = [];
  var unchanged = [];

  srcList.forEach(function (src) {
    var match = rkFindMatchingBill(src, tgtList, used);
    if (!match) {
      added.push({ src: src, srcId: String(src.id) });
      return;
    }
    used[String(match.id)] = true;
    if (rkItemSyncSignature(src) !== rkItemSyncSignature(match)) {
      changed.push({
        src: src,
        cur: match,
        srcId: String(src.id),
        curId: String(match.id),
        diffs: rkDescribeBillDiff(src, match),
      });
    } else {
      unchanged.push({ src: src, cur: match });
    }
  });

  return {
    eligible: srcList,
    added: added,
    changed: changed,
    unchanged: unchanged,
    changeCount: added.length + changed.length,
  };
}

function rkApplyBillSync(all, prevYear, curYear, selections) {
  var prev = all && all.data && all.data[prevYear];
  var cur = all && all.data && all.data[curYear];
  if (!prev || !cur) return { addedCount: 0, updatedCount: 0, keptCount: 0 };
  if (!Array.isArray(cur.items)) cur.items = [];
  if (!cur.paid) cur.paid = {};
  if (!cur.skip) cur.skip = {};
  if (!cur.real) cur.real = {};

  selections = selections || {};
  var addSet = {};
  (Array.isArray(selections.addIds) ? selections.addIds : []).forEach(function (id) {
    addSet[String(id)] = true;
  });
  var updateMap = (selections.updateMap && typeof selections.updateMap === 'object') ? selections.updateMap : {};

  var diff = rkDiffBillsAcrossYears(prev.items, cur.items, curYear);
  var nextId = rkNextBillId(cur.items.concat(prev.items));
  var addedCount = 0;
  var updatedCount = 0;
  var keptCount = 0;

  diff.added.forEach(function (entry) {
    if (!addSet[entry.srcId]) return;
    cur.items.push(rkCloneItemForYear(entry.src, nextId++));
    addedCount++;
  });

  diff.changed.forEach(function (entry) {
    var choice = updateMap[entry.srcId] || 'keep_cur';
    if (choice !== 'use_prev') {
      keptCount++;
      return;
    }
    var idx = -1;
    for (var i = 0; i < cur.items.length; i++) {
      if (cur.items[i] && String(cur.items[i].id) === entry.curId) {
        idx = i;
        break;
      }
    }
    if (idx < 0) return;
    var beforeDates = (typeof occ === 'function') ? occ(cur.items[idx], +curYear) : [];
    var updated = rkCloneItemForYear(entry.src, entry.cur.id);
    cur.items[idx] = updated;
    if (typeof occ === 'function' && typeof remapStatus === 'function') {
      var afterDates = occ(updated, +curYear);
      remapStatus(updated.id, beforeDates, afterDates, [cur.paid, cur.skip], [cur.real]);
    }
    updatedCount++;
  });

  return { addedCount: addedCount, updatedCount: updatedCount, keptCount: keptCount };
}

function rkCountUnsyncedRecurringBills(all, delYear) {
  var dy = +delYear;
  var ny = dy + 1;
  var prev = all && all.data && all.data[dy];
  var next = all && all.data && all.data[ny];
  if (!prev || !next) {
    return { hasNext: false, nextYear: ny, unsyncedCount: 0, changedCount: 0 };
  }
  var diff = rkDiffBillsAcrossYears(prev.items, next.items, ny);
  return {
    hasNext: true,
    nextYear: ny,
    unsyncedCount: diff.added.length,
    changedCount: diff.changed.length,
  };
}

function rkBuildDeleteYearConfirmHtml(all, delYear) {
  var dy = +delYear;
  var Y = (all && all.data && all.data[dy]) || { items: [] };
  var itemCnt = Array.isArray(Y.items) ? Y.items.length : 0;
  var info = rkCountUnsyncedRecurringBills(all, dy);
  var escFn = typeof esc === 'function' ? esc : function (s) { return String(s); };
  if (info.hasNext && info.unsyncedCount > 0) {
    return (
      'Hapus tahun <b>' + escFn(dy) + '</b> beserta ' + itemCnt + ' item dan status pembayarannya?' +
      '<div class="rk-del-yr-warn">Ada <b>' + info.unsyncedCount + ' tagihan berulang</b> di ' + escFn(dy) +
      ' yang belum dibawa ke ' + escFn(info.nextYear) + '. Data yang sudah ada di ' + escFn(info.nextYear) +
      ' tetap aman 100%.</div>'
    );
  }
  if (info.hasNext) {
    return (
      'Hapus tahun <b>' + escFn(dy) + '</b> beserta ' + itemCnt + ' item dan status pembayarannya?' +
      '<div class="rk-del-yr-note">Seluruh data dan jadwal di ' + escFn(info.nextYear) + ' tetap aman 100%.</div>'
    );
  }
  return 'Hapus tahun <b>' + escFn(dy) + '</b> beserta ' + itemCnt + ' item dan status pembayarannya?';
}

function rkBuildCarryCardDrafts(all, prevYear, todayIsoOverride) {
  var py = +prevYear;
  var Y = all && all.data && all.data[py];
  var rawCards = (Y && Array.isArray(Y.cards)) ? Y.cards : [];
  var P = rkFindLinkedProfile(all);
  var td = todayIsoOverride || (typeof todayISO === 'function' ? todayISO() : undefined);
  return rawCards.map(function (raw) {
    var c = typeof normCard === 'function' ? normCard(raw, 0) : Object.assign({}, raw);
    var curBal = (typeof cardCurrentBal === 'function')
      ? cardCurrentBal(c, py, P, td)
      : Math.round(+c.bal || 0);
    var safeBal = Math.max(0, Math.round(curBal));
    c.bal = safeBal;
    c.defaultCarryBal = safeBal;
    return c;
  });
}

function rkSanitizeCarriedCards(drafts) {
  var arr = (Array.isArray(drafts) ? drafts : []).map(function (c) {
    var copy = Object.assign({}, c);
    delete copy.defaultCarryBal;
    copy.bal = Math.max(0, Math.round(+copy.bal || 0));
    return copy;
  });
  return typeof normCardsList === 'function' ? normCardsList(arr) : arr;
}

function rkRolloverCheck(all, curYear, todayYr) {
  if (!all || !all.data) return null;
  var cy = +curYear;
  var ty = (todayYr != null ? +todayYr : rkTodayYear());
  if (!(ty > cy)) return null;
  if (all.data[ty]) {
    return {
      kind: 'exists',
      prevYear: cy,
      targetYear: ty,
    };
  }
  var elig = rkRecurringItemsForYear(all, cy, ty);
  var cards = rkBuildCarryCardDrafts(all, cy);
  return {
    kind: 'create',
    prevYear: cy,
    targetYear: ty,
    recurringCount: elig.length,
    cards: cards,
  };
}

function rkCreateRolloverYear(all, opts) {
  opts = opts || {};
  var py = +opts.prevYear;
  var ty = +opts.targetYear;
  var carryCards = opts.carryCards !== false;
  var carryBills = opts.carryBills !== false;
  var cards = [];
  if (carryCards) {
    var srcDrafts = Array.isArray(opts.cardDrafts) ? opts.cardDrafts : rkBuildCarryCardDrafts(all, py);
    cards = rkSanitizeCarriedCards(srcDrafts);
  }
  var saldo = typeof totalCardsInitialBal === 'function'
    ? totalCardsInitialBal(cards, true)
    : cards.reduce(function (s, c) { return (!c || c.active === false) ? s : s + Math.max(0, Math.round(+c.bal || 0)); }, 0);

  var items = [];
  if (carryBills) {
    var elig = rkRecurringItemsForYear(all, py, ty);
    var nextId = rkNextBillId(elig);
    items = elig.map(function (it) {
      return rkCloneItemForYear(it, nextId++);
    });
  }

  var rawSm = opts['startMonth'];
  var sm = (rawSm != null && rawSm !== '') ? Math.max(0, Math.min(11, +rawSm || 0)) : 0;
  var yrObj = {
    year: ty,
    saldo: saldo,
    startMonth: sm,
    smManual: true,
    items: items,
    paid: {},
    skip: {},
    real: {},
    adj: [],
    cards: cards,
  };
  if (all && all.data) {
    all.data[ty] = yrObj;
  }
  return yrObj;
}

if (typeof window !== 'undefined') {
  window.rkTodayYear = rkTodayYear;
  window.rkIsRecurringEligibleForYear = rkIsRecurringEligibleForYear;
  window.rkRecurringItemsForYear = rkRecurringItemsForYear;
  window.rkNextBillId = rkNextBillId;
  window.rkCloneItemForYear = rkCloneItemForYear;
  window.rkDiffBillsAcrossYears = rkDiffBillsAcrossYears;
  window.rkApplyBillSync = rkApplyBillSync;
  window.rkCountUnsyncedRecurringBills = rkCountUnsyncedRecurringBills;
  window.rkBuildDeleteYearConfirmHtml = rkBuildDeleteYearConfirmHtml;
  window.rkBuildCarryCardDrafts = rkBuildCarryCardDrafts;
  window.rkSanitizeCarriedCards = rkSanitizeCarriedCards;
  window.rkRolloverCheck = rkRolloverCheck;
  window.rkCreateRolloverYear = rkCreateRolloverYear;
}
