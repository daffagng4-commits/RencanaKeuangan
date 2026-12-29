/**
 * Helper murni: format uang/tanggal, escape HTML. Tidak menyentuh DOM maupun state.
 */

var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var FULL_MON = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// Urutan = prioritas. Hindari kata umum seperti beli, top up, atau bulan.
var ITEM_NAME_TRIGGERS = [
  { nama: 'Saham Lokal 40%', kata: ['saham lokal', 'bbri'] },
  { nama: 'ETF 60%', kata: ['etf'] },
  { nama: 'BTC', kata: ['btc'] },
  { nama: 'BPJS', kata: ['bpjs'] },
  { nama: 'Warp', kata: ['warp'] },
  { nama: 'Torbox', kata: ['torbox'] },
  { nama: 'Kuota', kata: ['kuota'] },
  { nama: 'Vidio', kata: ['vidio'] },
  { nama: 'JKT48', kata: ['jkt48'] }
];

function itemTriggerMatches(raw) {
  var text = String(raw || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('id-ID');
  return ITEM_NAME_TRIGGERS.filter(function (rule) {
    return rule.kata.some(function (word) {
      var key = word.trim().replace(/\s+/g, ' ').toLocaleLowerCase('id-ID');
      if (!key) return false;
      var at = text.indexOf(key);
      while (at >= 0) {
        var before = Array.from(text.slice(0, at)).pop() || '', after = Array.from(text.slice(at + key.length))[0] || '';
        if (!/[\p{L}\p{N}_]/u.test(before) && !/[\p{L}\p{N}_]/u.test(after)) return true;
        at = text.indexOf(key, at + 1);
      }
      return false;
    });
  });
}

/** Keterangan pembayaran saja; tanda kurung bermakna dan catatan bebas tetap utuh. */
function normalisasiNamaItem(namaMentah) {
  var matches = itemTriggerMatches(namaMentah);
  if (matches.length) return matches[0].nama;
  var name = String(namaMentah || '').trim().replace(/\s+/g, ' ');
  name = name.replace(/\(\s*(?:lunas|cicil(?:an)?|dari total\b[^()]*)\s*\)/gi, ' ').trim();
  var tail = /\s+(?:lunas|cicil(?:an)?|jan(?:uari)?|feb(?:ruari)?|mar(?:et)?|apr(?:il)?|mei|jun(?:i)?|jul(?:i)?|agu(?:stus)?|sep(?:tember)?|okt(?:ober)?|nov(?:ember)?|des(?:ember)?)$/i;
  while (tail.test(name)) name = name.replace(tail, '').trim();
  name = name.replace(/\s+/g, ' ');
  return name || String(namaMentah || '').trim();
}

/** Escape HTML. */
function esc(t) {
  return String(t).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

var _rkRpFmt = typeof Intl !== 'undefined' && Intl.NumberFormat ? new Intl.NumberFormat('id-ID') : null;
var _rkFdDefaultFmt = typeof Intl !== 'undefined' && Intl.DateTimeFormat
  ? new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })
  : null;

/** Format rupiah: "Rp 1.250.000". */
function rp(n) {
  var num = Number(n);
  if (!Number.isFinite(num)) num = 0;
  var r = Math.round(num);
  return 'Rp ' + (_rkRpFmt ? _rkRpFmt.format(r) : r.toLocaleString('id-ID'));
}

/** Baca input uang: "200k", "1,5jt", "200.000", "1.500.000,00" -> angka. */
function parseRp(s) {
  if (s == null) return 0;
  s = String(s).toLowerCase().replace(/rp|\s/g, '');
  var m = 1;
  if (/(m|miliar|milyar)$/.test(s)) m = 1e9;
  else if (/(jt|juta)$/.test(s)) m = 1e6;
  else if (/(rb|ribu|k)$/.test(s)) m = 1e3;
  s = s.replace(/(m|miliar|milyar|jt|juta|rb|ribu|k)$/, '');
  if (!s || !/^[+-]?[\d.,]+$/.test(s)) return 0;
  var v;
  if (m > 1) {
    v = parseFloat(s.replace(',', '.'));
  } else if (/^[+-]?\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) {
    v = parseFloat(s.replace(/\./g, '').replace(',', '.'));
  } else if (/^[+-]?\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) {
    v = parseFloat(s.replace(/,/g, ''));
  } else if (/^[+-]?\d+[.,]\d{1,2}$/.test(s)) {
    v = parseFloat(s.replace(',', '.'));
  } else {
    v = parseInt(s.replace(/[.,]/g, ''), 10);
  }
  var out = Math.round(v * m);
  return Number.isFinite(out) ? out : 0;
}

/** Format tanggal (ms UTC) ke bahasa Indonesia. */
function fd(t, o) {
  if (!o && _rkFdDefaultFmt) return _rkFdDefaultFmt.format(new Date(t));
  return new Date(t).toLocaleDateString(
    'id-ID',
    Object.assign({ timeZone: 'UTC' }, o || { day: 'numeric', month: 'short', year: 'numeric' }),
  );
}

/** ms -> "YYYY-MM-DD" (UTC). */
function isoD(t) {
  return new Date(t).toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" -> tanggal terformat. */
function fmtD(d) {
  return fd(Date.parse(d + 'T00:00:00Z'));
}

/**
 * Format rentang tanggal ringkas bahasa Indonesia.
 * Aturan:
 * - Bulan dan tahun sama: "1 – 30 Nov 2026"
 * - Bulan beda, tahun sama: "1 Nov – 15 Des 2026"
 * - Tahun beda: "28 Des 2026 – 3 Jan 2027"
 * - Tanggal sama: "15 Nov 2026"
 * Pemisah rentang SELALU en-dash (" – ") dengan spasi.
 */
function fmtDateRange(from, to) {
  if (!from) return '';
  if (!to || from === to) return fmtD(from);
  var y1 = from.slice(0, 4), m1 = +from.slice(5, 7) - 1, d1 = String(+from.slice(8, 10));
  var y2 = to.slice(0, 4), m2 = +to.slice(5, 7) - 1, d2 = String(+to.slice(8, 10));
  if (y1 === y2) {
    if (m1 === m2) {
      return d1 + ' \u2013 ' + d2 + ' ' + MON[m1] + ' ' + y1;
    }
    return d1 + ' ' + MON[m1] + ' \u2013 ' + d2 + ' ' + MON[m2] + ' ' + y1;
  }
  return d1 + ' ' + MON[m1] + ' ' + y1 + ' \u2013 ' + d2 + ' ' + MON[m2] + ' ' + y2;
}

/**
 * Format rentang bulan ringkas bahasa Indonesia:
 * - Bulan sama: "Nov 2026"
 * - Bulan beda: "Nov – Des 2026"
 */
function fmtMonthRange(m1, m2, y) {
  if (m1 == null) return '';
  if (m2 == null || m1 === m2) return MON[m1] + ' ' + y;
  return MON[m1] + ' \u2013 ' + MON[m2] + ' ' + y;
}

/** Harga singkat: 720rb, 1,5jt, -2,5jt. */
function shortP(p) {
  var num = Number(p);
  if (!Number.isFinite(num)) return '0';
  var neg = num < 0 ? '-' : '';
  var a = Math.abs(num);
  return neg + (a >= 1e6
    ? (a / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + 'jt'
    : a >= 1000
      ? Math.round(a / 1000) + 'rb'
      : String(Math.round(a)));
}

/** Dua digit (01, 02, ...). */
function pad2(n) {
  return (n < 10 ? '0' : '') + n;
}

/** Geser tanggal ISO 'YYYY-MM-DD' sebanyak n hari (boleh negatif). */
function addDaysISO(iso, n) {
  return isoD(Date.parse(iso + 'T00:00:00Z') + n * 864e5);
}

/** Singkatan hari, indeks 0 = Minggu. */
var WD3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/** Lencana tanggal: { d: '17', wd: 'Sen' } dari ISO. */
function dayBadge(iso) {
  return { d: String(+iso.slice(8, 10)), wd: WD3[new Date(iso + 'T00:00:00Z').getUTCDay()] };
}

/** Inisial 1-2 huruf dari catatan (fallback kategori), aman untuk emoji/huruf non-Latin. */
function txInitials(note, cat) {
  var s = String(note || '').trim() || String(cat || '').trim();
  if (!s) return '?';
  var w = s.split(/\s+/), out = '';
  for (var i = 0; i < w.length && out.length < 2; i++) {
    var ch = Array.from(w[i])[0];
    if (ch && /[\p{L}\p{N}]/u.test(ch)) out += ch;
  }
  if (out) return out.toUpperCase();
  var f = Array.from(s)[0];
  return f ? f.toUpperCase() : '?';
}

/** Judul kelompok hari: "Hari ini", "Kemarin", atau tanggal lengkap id-ID. */
function dayGroupLabel(iso, today) {
  today = today || todayISO();
  if (iso === today) return 'Hari ini';
  if (iso === addDaysISO(today, -1)) return 'Kemarin';
  return fmtD(iso);
}

/** Jumlah bertanda dari baris transaksi (masuk positif, keluar negatif). */
function netSigned(rows) {
  return (rows || []).reduce(function (s, x) {
    return s + (x.t === '+' ? +x.amt : -x.amt);
  }, 0);
}

/** True untuk sisi keluar/masuk Pindah Saldo (bukan biaya admin transfer). */
function isTransferTx(tx) {
  if (!tx || tx.isTransferFee === true) return false;
  return tx.isTransfer === true || tx.cat === 'Pindah Saldo';
}

/** True bila kartu merupakan Dompet Tunai. */
function isCashCard(card) {
  if (!card || typeof card !== 'object') return false;
  var bid = String(card.bankId || '').trim().toLowerCase();
  var tid = String(card.tierId || '').trim().toLowerCase();
  return !!(
    card.isCash === true ||
    card.kind === 'cash' ||
    bid === 'tunai' ||
    bid === 'cash' ||
    tid === 'tunai-dompet'
  );
}

/** True bila kartu berstatus aktif. */
function isCardActive(card) {
  return !!(card && card.active !== false);
}

/** True bila tanggal transaksi sudah tiba (<= hari ini) atau tidak bertanggal. Transaksi > hari ini dianggap Terjadwal. */
function rkIsTxRealized(tx, todayIsoStr) {
  if (!tx || !tx.d) return true;
  if (tx.ro === 'tagihan') return true;
  if (tx.billItemId || tx.scheduleKey || tx.billDateKey || tx.protoPayKey) return true;
  if (tx.isTransfer || tx.isTransferFee || tx.transferGroupId) return true;
  if (tx.realized === true) return true;
  var d = String(tx.d).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return true;
  var td = todayIsoStr != null && String(todayIsoStr).trim()
    ? String(todayIsoStr).slice(0, 10)
    : (typeof todayISO === 'function' ? String(todayISO()).slice(0, 10) : '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(td)) return true;
  return d <= td;
}

/** Ambil daftar kartu untuk tahun tertentu (opsional override). */
function rkYearCardsForLedger(year, cardsOpt) {
  if (Array.isArray(cardsOpt)) return cardsOpt;
  var yr = +year;
  if (typeof ALL !== 'undefined' && ALL && ALL.data && ALL.data[yr] && Array.isArray(ALL.data[yr].cards)) {
    return ALL.data[yr].cards;
  }
  if (typeof S !== 'undefined' && S && +S.year === yr && Array.isArray(S.cards)) {
    return S.cards;
  }
  return [];
}

/** Kartu penerima baris turunan (tagihan lunas tanpa realTx & tabungan perjalanan): prioritaskan legacy-main bila aktif. */
function rkPrimaryDerivedCardId(cards) {
  var list = Array.isArray(cards) ? cards : [];
  for (var i = 0; i < list.length; i++) {
    if (list[i] && String(list[i].id || '') === 'legacy-main' && isCardActive(list[i])) {
      return 'legacy-main';
    }
  }
  return rkPrimaryActiveCardId(list);
}

/** Tentukan cardId efektif satu baris transaksi (baris turunan tagihan/tabungan diarahkan ke kartu utama aktif). */
function rkEffectiveTxCardId(tx, cards) {
  if (!tx) return '';
  if (tx.ro === 'tagihan' || tx.ro === 'tabungan') {
    return rkPrimaryDerivedCardId(cards);
  }
  return tx.cardId != null && tx.cardId !== '' ? String(tx.cardId) : '';
}

/** Ledger terpadu tahun tertentu yang teratribusi ke kartu aktif (single source of truth Home === Kartu). */
function rkCardAttributedLedger(year, P, cardsOpt) {
  if (!P) return [];
  var yr = +year;
  var cards = rkYearCardsForLedger(yr, cardsOpt);
  var activeMap = {};
  var hasCards = cards.length > 0;
  if (hasCards) {
    cards.forEach(function (c) {
      if (c && c.id != null) activeMap[String(c.id)] = isCardActive(c);
    });
  }
  var raw = (typeof kasRows === 'function' && typeof S !== 'undefined' && S && +S.year === yr)
    ? kasRows(P)
    : (Array.isArray(P.tx) ? P.tx.filter(function (x) { return x && +String(x.d || '').slice(0, 4) === yr; }) : []);
  if (!hasCards) return raw;
  return raw.filter(function (x) {
    if (!x) return false;
    var cid = rkEffectiveTxCardId(x, cards);
    if (!cid) return false;
    return activeMap[cid] === true;
  });
}

/** Akumulasi mutasi saldo satu kartu pada tahun tertentu (hanya transaksi terealisasi <= hari ini, termasuk out/in/fee Pindah Saldo & baris turunan kasDerived). */
function cardTxDelta(cardId, year, P, todayIsoStr, cardsOpt) {
  if (!cardId || !P || !Array.isArray(P.tx)) return 0;
  var cid = String(cardId);
  var yr = +year;
  var cards = rkYearCardsForLedger(yr, cardsOpt);
  var rows = cards.length > 0 ? rkCardAttributedLedger(yr, P, cards) : P.tx;
  var delta = 0;
  rows.forEach(function (x) {
    if (!x || !(+x.amt > 0) || (x.t !== '+' && x.t !== '-')) return;
    if (+String(x.d || '').slice(0, 4) !== yr) return;
    var effCid = cards.length > 0 ? rkEffectiveTxCardId(x, cards) : String(x.cardId || '');
    if (effCid !== cid) return;
    if (!rkIsTxRealized(x, todayIsoStr)) return;
    delta += x.t === '+' ? +x.amt : -x.amt;
  });
  return Math.round(delta);
}

/** Saldo terkini satu kartu (saldo awal + delta transaksi terealisasi tahun berjalan). */
function cardCurrentBal(card, year, P, todayIsoStr, cardsOpt) {
  if (!card) return 0;
  return Math.round((+card.bal || 0) + cardTxDelta(card.id, year, P, todayIsoStr, cardsOpt));
}

/** Total saldo awal daftar kartu (default hanya kartu aktif). */
function totalCardsInitialBal(cards, activeOnly) {
  var onlyActive = activeOnly !== false;
  return (Array.isArray(cards) ? cards : []).reduce(function (sum, c) {
    if (!c || (onlyActive && !isCardActive(c))) return sum;
    return sum + Math.max(0, Math.round(+c.bal || 0));
  }, 0);
}

/** ID kartu aktif pertama (string), atau string kosong bila belum ada kartu aktif. */
function rkPrimaryActiveCardId(cards) {
  var list = Array.isArray(cards) ? cards : [];
  for (var i = 0; i < list.length; i++) {
    if (list[i] && isCardActive(list[i]) && list[i].id != null && list[i].id !== '') {
      return String(list[i].id);
    }
  }
  return '';
}

/** Baris transaksi tahun tertentu yang teratribusi ke kartu aktif (kecualikan kartu nonaktif & transaksi belum pilih kartu bila kartu ada). */
function rkCardAttributedRows(year, P) {
  return rkCardAttributedLedger(year, P);
}

/** Total pemasukan & pengeluaran tahunan terpadu terealisasi (<= hari ini; lewati transfer, penyesuaian saldo, kartu nonaktif, & belum pilih kartu). */
function rkUnifiedYearTotals(year, P, todayIsoStr) {
  var inc = 0;
  var out = 0;
  if (!P || !Array.isArray(P.tx)) return { inc: inc, out: out };
  var yr = +year;
  var rows = rkCardAttributedRows(yr, P);
  rows.forEach(function (tx) {
    if (!tx) return;
    if (!rkIsTxRealized(tx, todayIsoStr)) return;
    if (tx.cat === 'Penyesuaian saldo') return;
    if (isTransferTx(tx)) return;
    var amt = Math.max(0, Math.round(+tx.amt || 0));
    if (tx.t === '+') inc += amt;
    else if (tx.t === '-') out += amt;
  });
  return { inc: inc, out: out };
}

/** Total saldo terkini daftar kartu pada tahun tertentu (default hanya kartu aktif, single-pass O(tx)). */
function totalCardsCurrentBal(cards, year, P, activeOnly, todayIsoStr) {
  var list = Array.isArray(cards) ? cards : [];
  if (!list.length) return 0;
  var onlyActive = activeOnly !== false;
  var yr = +year;
  var deltaByCard = Object.create(null);
  if (P && Array.isArray(P.tx)) {
    var attrCards = rkYearCardsForLedger(yr, list);
    var rows = attrCards.length > 0 ? rkCardAttributedLedger(yr, P, attrCards) : P.tx;
    for (var i = 0; i < rows.length; i++) {
      var x = rows[i];
      if (!x || !(+x.amt > 0) || (x.t !== '+' && x.t !== '-')) continue;
      if (+String(x.d || '').slice(0, 4) !== yr) continue;
      var effCid = attrCards.length > 0 ? rkEffectiveTxCardId(x, attrCards) : String(x.cardId || '');
      if (!effCid || !rkIsTxRealized(x, todayIsoStr)) continue;
      deltaByCard[effCid] = (deltaByCard[effCid] || 0) + (x.t === '+' ? +x.amt : -x.amt);
    }
  }
  var total = 0;
  for (var j = 0; j < list.length; j++) {
    var c = list[j];
    if (!c || (onlyActive && !isCardActive(c))) continue;
    var cid = c.id != null ? String(c.id) : '';
    total += Math.round((+c.bal || 0) + Math.round(cid ? (deltaByCard[cid] || 0) : 0));
  }
  return total;
}
