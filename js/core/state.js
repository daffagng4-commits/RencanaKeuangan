/**
 * State aplikasi: data per tahun (ALL/S), normalisasi data, simpan ke localStorage, cadangan otomatis, gabung data.
 */

var KEY = 'rencana-keuangan-v1';
var RK_SCHEMA_VER = 4; // Naikkan hanya bila bentuk data berubah di tahap mendatang.

/** ALL = {year, rev, data:{[tahun]:{saldo,startMonth,items,paid,skip,adj}}}; S = data tahun aktif. */

var S,
  ALL,
  lastData = '';

/** Data contoh (disalin dari Excel Rincian_Keuangan_2027_v2). Dipakai saat pertama kali dibuka. */
function seed() {
  function s(id, name, price, n, unit, start, cat) {
    return { id: id, name: name, price: price, n: n, unit: unit, start: start, cat: cat || '' };
  }
  return {
    saldo: 25000000,
    year: 2027,
    items: [
      s(1, 'Vidio', 200000, 3, 'bulan', '2027-03-01', 'Langganan'),
      s(2, 'TorBox', 450000, 1, 'tahun', '2027-11-01', 'Langganan'),
      s(3, 'Warp', 15000, 1, 'bulan', '2027-01-01', 'Langganan'),
      s(4, 'BPJS', 150000, 1, 'bulan', '2027-01-01', 'Kesehatan'),
      s(5, 'Strong IPTV', 325000, 6, 'bulan', '2027-03-01', 'Langganan'),
      s(6, 'Kuota', 50000, 28, 'hari', '2026-10-21', 'Tagihan rutin'),
      s(7, 'Saham', 620000, 1, 'bulan', '2027-01-01', 'Investasi'),
      s(8, 'Facial', 160000, 1, 'bulan', '2027-01-01', 'Kesehatan'),
      s(9, 'BTC', 420000, 1, 'bulan', '2027-01-01', 'Investasi'),
      s(10, 'Vitamin D3 + K2', 135000, 2, 'bulan', '2027-01-01', 'Kesehatan'),
      s(11, 'Magnesium Glycinate', 300000, 5, 'bulan', '2027-01-01', 'Kesehatan'),
      s(12, 'Blackmores Omega', 450000, 3, 'bulan', '2027-01-01', 'Kesehatan'),
    ],
  };
}

var UNITS = ['hari', 'minggu', 'bulan', 'tahun', 'sekali'];
var ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Bersihkan domain online brand agar hanya hostname aman tanpa protokol/path berbahaya. */
function cleanBrandDomain(val) {
  if (typeof val !== 'string') return '';
  var s = val.trim().toLowerCase();
  if (!s || /[\u0000-\u001f\u007f\s<>"'`\\]/.test(s)) return '';
  if (/^[a-z][a-z0-9+.-]*:/.test(s) && !/^https?:\/\//.test(s)) return '';
  s = s.replace(/^https?:\/\//, '');
  s = s.split(/[/?#]/)[0].replace(/:\d+$/, '').replace(/\.+$/, '');
  if (!s || s.length > 120) return '';
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(s)) return '';
  return s;
}

/** Normalisasi satu kartu (Debit atau Tunai/Dompet) sesuai kontrak p11HydrateCard. */
function normCard(raw, idx) {
  raw = raw && typeof raw === 'object' ? raw : {};
  var cashCard = isCashCard(raw);
  var rawId = (typeof raw.id === 'string' || typeof raw.id === 'number') ? String(raw.id).trim() : '';
  var id = (rawId || ('card-' + (idx || 0))).slice(0, 60);
  var l4 = '';
  if (!cashCard) {
    var digits = String(raw.last4 || '').replace(/\D+/g, '');
    l4 = digits ? ('0000' + digits).slice(-4) : '';
  }
  var rawArt = typeof raw.customArt === 'string' ? raw.customArt.trim() : '';
  var customArt =
    rawArt.length <= 600000 && /^data:image\/(?:png|jpe?g|webp|gif|avif|bmp);base64,[A-Za-z0-9+/=]+$/i.test(rawArt)
      ? rawArt
      : '';
  var rawArtImg = (!cashCard && typeof raw.artImg === 'string') ? raw.artImg.trim() : '';
  var artImg = rawArtImg && /^[a-zA-Z0-9_./-]+$/.test(rawArtImg) && rawArtImg.indexOf('..') < 0 ? rawArtImg.slice(0, 200) : '';
  var isLight = customArt ? false : !!raw.isLight;
  var cats = [];
  if (Array.isArray(raw.cats)) {
    for (var ci = 0; ci < raw.cats.length && cats.length < 30; ci++) {
      var cStr = String(raw.cats[ci] == null ? '' : raw.cats[ci]).trim().slice(0, 30);
      if (cStr) cats.push(cStr);
    }
  }
  var solid = typeof raw.solid === 'string' ? raw.solid.trim().slice(0, 40) : '';
  var bg = typeof raw.bg === 'string' ? raw.bg.trim().slice(0, 200) : '';
  var backBg = typeof raw.backBg === 'string' ? raw.backBg.trim().slice(0, 200) : bg;
  return {
    id: id,
    bankId: cashCard ? 'tunai' : String(raw.bankId || '').trim().slice(0, 40),
    bank: cashCard ? String(raw.bank || 'Tunai').slice(0, 40) : String(raw.bank || '').slice(0, 40),
    bankFull: cashCard ? String(raw.bankFull || 'Tunai / Dompet Utama').slice(0, 80) : String(raw.bankFull || '').slice(0, 80),
    mark: String(raw.mark || '').slice(0, 20),
    callCenter: String(raw.callCenter || '').slice(0, 30),
    tierId: cashCard ? 'tunai-dompet' : String(raw.tierId || '').trim().slice(0, 60),
    tierName: cashCard ? String(raw.tierName || 'Dompet Tunai').slice(0, 60) : String(raw.tierName || '').slice(0, 60),
    isCash: cashCard,
    kind: cashCard ? 'cash' : 'debit',
    alias: String(raw.alias || (cashCard ? 'Dompet Tunai' : 'Kartu Debit')).slice(0, 60),
    last4: l4,
    exp: cashCard ? '' : String(raw.exp || '').slice(0, 10),
    network: cashCard ? '' : String(raw.network || '').slice(0, 20),
    virt: !cashCard && !!raw.virt,
    motif: String(raw.motif || 'wave').slice(0, 30),
    artImg: artImg,
    customArt: customArt,
    solid: solid,
    bg: bg,
    backBg: backBg,
    isLight: isLight,
    ink: isLight ? '#0F172A' : '#FFFFFF',
    active: raw.active !== false,
    bal: Math.max(0, Math.round(+raw.bal || 0)),
    spent: Math.max(0, Math.round(+raw.spent || 0)),
    limit: Math.max(0, Math.round(+raw.limit || 0)),
    cats: cats,
  };
}

/** Normalisasi daftar kartu sambil membuang duplikasi id dan menjaga urutan kemunculan pertama. */
function normCardsList(arr) {
  var out = [];
  var seen = {};
  (Array.isArray(arr) ? arr : []).forEach(function (raw, idx) {
    if (!raw || typeof raw !== 'object') return;
    var c = normCard(raw, idx);
    if (!seen[c.id]) {
      seen[c.id] = true;
      out.push(c);
    }
  });
  return out;
}

/** Bersihkan satu item dari data mentah (impor/cloud/lama) menjadi bentuk yang valid. */
function normItem(x, i, year) {
  x = x || {};
  var out = {
    id: x.id || Date.now() + i,
    name: String(x.name || 'Item'),
    price: +x.price || 0,
    n: Math.max(1, +x.n || 1),
    unit: UNITS.indexOf(x.unit) >= 0 ? x.unit : 'bulan',
    start: ISO_RE.test(x.start) ? x.start : year + '-01-01',
    end: ISO_RE.test(x.end) ? x.end : '',
    cnt: Math.max(0, +x.cnt || 0),
    pokok: Math.max(0, +x.pokok || 0),
    cat: String(x.cat || '').slice(0, 30),
    brandMode: x.brandMode === 'category' ? 'category' : 'auto',
    brandOnlineDomain: cleanBrandDomain(x.brandOnlineDomain),
    ch: chNorm(x),
  };
  if (x.originId != null && String(x.originId).trim() !== '') {
    out.originId = String(x.originId).trim().slice(0, 80);
  }
  return out;
}

/** Bersihkan satu penyesuaian saldo (rep = pengulangan opsional, hanya valid bila bulan mulai ada). */
function normAdj(a, i) {
  var m = a.m === null || a.m === undefined || a.m === '' ? null : Math.min(11, Math.max(0, +a.m || 0));
  var rep = null;
  if (a.rep && +a.rep.n > 0 && m !== null) {
    rep = { n: Math.max(1, parseInt(a.rep.n, 10) || 1), cnt: Math.max(0, parseInt(a.rep.cnt, 10) || 0) };
  }
  return {
    id: a.id || Date.now() + i,
    t: a.t,
    amt: +a.amt,
    note: String(a.note || '').slice(0, 60),
    m: m,
    rep: rep,
    at: String(a.at || ''),
  };
}

/**
 * Normalisasi seluruh data ke bentuk {year, data:{[tahun]:{...}}}. Menerima format baru, format lama
 * (satu tahun) atau null (-> data contoh). Mengubah objek masukan.
 */
function norm(a) {
  var y, d;
  if (a && a.data && typeof a.data === 'object') {
    y = +a.year || 2027;
    if (!a.data[y]) a.data[y] = { saldo: 0, items: [] };
  } else if (a && Array.isArray(a.items)) {
    y = +a.year || 2027;
    d = {};
    d[y] = a;
    a = { year: y, data: d };
  } else {
    var s0 = seed();
    y = s0.year;
    d = {};
    d[y] = s0;
    a = { year: y, data: d };
  }
  a.year = y;
  var hadCardsArray = {};
  Object.keys(a.data).forEach(function (k) {
    var s = a.data[k];
    hadCardsArray[k] = Array.isArray(s.cards);
    s.year = +k;
    s.saldo = +s.saldo || 0;
    s.startMonth = Math.min(11, Math.max(0, +s.startMonth || 0));
    if (s.smManual !== true) delete s.smManual;
    s.items = (Array.isArray(s.items) ? s.items : []).map(function (x, i) {
      return normItem(x, i, s.year);
    });
    s.paid = s.paid && typeof s.paid === 'object' ? s.paid : {};
    s.skip = s.skip && typeof s.skip === 'object' ? s.skip : {};
    // S.real: tagihan -> transaksi kas yang melunasinya ({kunciTagihan: {tx: idTransaksi}}), lihat core/match.js
    s.real = (function (r) {
      var o = {};
      if (r && typeof r === 'object')
        Object.keys(r).forEach(function (k) {
          if (/^[^|]+\|\d{4}-\d{2}-\d{2}$/.test(k) && r[k] && r[k].tx) o[k] = { tx: String(r[k].tx).slice(0, 40) };
        });
      return o;
    })(s.real);
    s.adj = (Array.isArray(s.adj) ? s.adj : [])
      .filter(function (a) {
        return a && +a.amt > 0 && (a.t === '+' || a.t === '-');
      })
      .map(normAdj);
  });
  a.kas = normKas(a.kas);
  // Penyesuaian saldo lama dipindah menjadi catatan kas profil tergabung (id tetap, jadi aman digabung/sinkron).
  var KLm = null;
  Object.keys(a.kas.pr).forEach(function (id) {
    if (a.kas.pr[id].link) KLm = a.kas.pr[id];
  });
  Object.keys(a.data).forEach(function (yk) {
    var Y = a.data[yk];
    (Y.adj || []).forEach(function (ad) {
      adjMonths(ad).forEach(function (mm) {
        var d =
          mm == null && /^\d{4}-\d{2}-\d{2}/.test(ad.at || '') && +ad.at.slice(0, 4) === +yk
            ? ad.at.slice(0, 10)
            : yk + '-' + pad2((mm == null ? 0 : mm) + 1) + '-01';
        var id = 'adj' + ad.id + '-' + d;
        if (
          !KLm.tx.some(function (x) {
            return x.id === id;
          })
        )
          KLm.tx.push({ id: id, d: d, t: ad.t, amt: ad.amt, cat: 'Penyesuaian saldo', note: ad.note || '' });
      });
    });
    Y.adj = [];
  });
  // Migrasi skema lama (sv <= 3 tanpa array cards) ke 1 kartu deterministik 'Dompet Utama' (idempoten & nol drift).
  Object.keys(a.data).forEach(function (yk) {
    var Y = a.data[yk];
    var yearTxs =
      KLm && Array.isArray(KLm.tx)
        ? KLm.tx.filter(function (tx) {
            return +tx.d.slice(0, 4) === +yk;
          })
        : [];
    if (hadCardsArray[yk]) {
      Y.cards = normCardsList(Y.cards);
    } else if (!(Y.saldo > 0) && !Y.items.length && !yearTxs.length) {
      Y.cards = [];
    } else {
      Y.cards = normCardsList([
        {
          id: 'legacy-main',
          bankId: 'tunai',
          bank: 'Tunai',
          bankFull: 'Tunai / Dompet Utama',
          tierId: 'tunai-dompet',
          tierName: 'Dompet Tunai',
          isCash: true,
          kind: 'cash',
          alias: 'Dompet Utama',
          last4: '',
          active: true,
          bal: Math.max(0, Math.round(+Y.saldo || 0)),
        },
      ]);
      yearTxs.forEach(function (tx) {
        if (!tx.cardId && !isTransferTx(tx)) tx.cardId = 'legacy-main';
      });
    }
  });
  a.sv = RK_SCHEMA_VER;
  return a;
}

/** URL http(s) yang aman dipakai sebagai tautan. */
function okUrl(u) {
  return /^https?:\/\/[^\s"'<>]+$/i.test(u || '');
}

/** Kembalikan URL http(s) yang aman dipakai pada atribut href atau anotasi URI PDF; selain itu ''. */
function safeHref(u) {
  var s = String(u == null ? '' : u).trim();
  if (!/^https?:\/\/[^/\s"'<>]+/i.test(s)) return '';
  if (/[\u0000-\u001f\u007f"'<>]/.test(s)) return '';
  return s;
}

/** Validasi tanggal kalender YYYY-MM-DD murni UTC tanpa bergantung zona waktu lokal. */
function isValidIsoDate(s) {
  if (typeof s !== 'string' || !ISO_RE.test(s)) return false;
  var p = s.split('-');
  var dt = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
  return !isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === s;
}

/** Daftar kategori valid untuk pengeluaran aktual perjalanan (union ICAT & BCAT). */
var TRIP_AC_CAT_SET = { Makan: 1, Transport: 1, 'Tiket & Tour': 1, Belanja: 1, Penginapan: 1, Persiapan: 1, Lainnya: 1 };

/** Normalisasi field harga aktual (ax, au, ak) pada item itinerary/pemesanan. */
function normTripActualFields(row, x, isFx, mainCurUp, validExtraSet) {
  if (!row || !x) return;
  if (!(typeof x.ax === 'number' && Number.isFinite(x.ax) && x.ax > 0 && x.ax <= 1e12)) return;
  var hasAuField = x.au != null && x.au !== '';
  var rawAu = typeof x.au === 'string' ? x.au.trim().toUpperCase() : '';
  var validAu = /^[A-Z]{3}$/.test(rawAu) && (rawAu === mainCurUp || !!validExtraSet[rawAu]);
  if (hasAuField && !validAu) return;
  row.ax = x.ax;
  if (!isFx && validAu) row.au = rawAu;
  if ((isFx || validAu) && typeof x.ak === 'number' && Number.isFinite(x.ak) && x.ak > 0 && x.ak <= 1e9) {
    row.ak = x.ak;
  }
}

/** Catatan Kas: {pr:{[id]:{id,name,saldo,tx:[{id,d,t,amt,cat,note}]}}}. Selalu ada minimal satu profil. */
function normKas(k) {
  var pr = {};
  if (k && k.pr && typeof k.pr === 'object')
    Object.keys(k.pr).forEach(function (id) {
      var p = k.pr[id] || {};
      var mainCurUp = /^[A-Za-z]{3}$/.test(p.cur || '') ? String(p.cur).toUpperCase() : '';
      var cleanFxs = null, validExtraSet = {};
      if (Array.isArray(p.fxs)) {
        cleanFxs = [];
        p.fxs.forEach(function (f) {
          if (cleanFxs.length >= 6 || !f || typeof f !== 'object') return;
          var fc = typeof f.c === 'string' ? f.c.trim().toUpperCase() : '';
          if (!/^[A-Z]{3}$/.test(fc) || fc === mainCurUp || fc === 'IDR' || fc === 'RP' || validExtraSet[fc]) return;
          var fr = (typeof f.r === 'number' && Number.isFinite(f.r) && f.r > 0 && f.r <= 1e9) ? f.r : 0;
          validExtraSet[fc] = 1;
          cleanFxs.push({ c: fc, r: fr });
        });
      }
      var cleanIt = (Array.isArray(p.it) ? p.it : [])
        .filter(function (x) {
          return x && ISO_RE.test(x.day) && x.place;
        })
        .map(function (x, i) {
          var isFxIt = !!x.fx;
          var okRtIt = isFxIt && typeof x.rt === 'number' && Number.isFinite(x.rt) && x.rt > 0 && x.rt <= 1e9;
          var xcIt = (isFxIt && cleanFxs && typeof x.c === 'string') ? x.c.trim().toUpperCase() : '';
          var rowIt = {
            id: String(x.id || 'i' + i),
            day: x.day,
            time: /^\d{2}:\d{2}$/.test(x.time) ? x.time : '',
            time2: /^\d{2}:\d{2}$/.test(x.time2) ? x.time2 : '',
            place: String(x.place).slice(0, 120),
            cat: String(x.cat || '').slice(0, 20),
            est: +x.est > 0 ? +x.est : 0,
            fx: isFxIt,
            pay: /^(ic|on|cash)$/.test(x.pay) ? x.pay : '',
            link: okUrl(x.link) ? String(x.link).slice(0, 400) : '',
            note: String(x.note || '').slice(0, 200),
            done: !!x.done,
            rec: String(x.rec || ''),
          };
          if (xcIt && validExtraSet[xcIt]) rowIt.c = xcIt;
          if (okRtIt) rowIt.rt = x.rt;
          normTripActualFields(rowIt, x, isFxIt, mainCurUp, validExtraSet);
          return rowIt;
        });
      var cleanBk = (Array.isArray(p.bk) ? p.bk : [])
        .filter(function (x) {
          return x && x.title;
        })
        .map(function (x, i) {
          var isFx = !!x.fx, isPaid = !!x.paid;
          var okRt = isFx && typeof x.rt === 'number' && Number.isFinite(x.rt) && x.rt > 0 && x.rt <= 1e9;
          var xcBk = (isFx && cleanFxs && typeof x.c === 'string') ? x.c.trim().toUpperCase() : '';
          var row = {
            id: String(x.id || 'b' + i),
            title: String(x.title).slice(0, 120),
            cat: String(x.cat || 'Lainnya').slice(0, 20),
            amt: +x.amt > 0 ? +x.amt : 0,
            fx: isFx,
            pay: /^(ic|on|cash)$/.test(x.pay) ? x.pay : '',
            link: okUrl(x.link) ? String(x.link).slice(0, 400) : '',
            a: ISO_RE.test(x.a) ? x.a : '',
            b: ISO_RE.test(x.b) ? x.b : '',
            paid: isPaid,
            rec: String(x.rec || ''),
          };
          if (xcBk && validExtraSet[xcBk]) row.c = xcBk;
          if (okRt) row.rt = x.rt;
          if (okRt && isPaid && x.ra === true) row.ra = true;
          normTripActualFields(row, x, isFx, mainCurUp, validExtraSet);
          return row;
        });
      // warisan Tahap 11: sanitasi P.ac dipertahankan agar data lama tidak hilang saat simpan/sinkron (tanpa UI)
      var validRfSet = {};
      cleanIt.forEach(function (x) { validRfSet['it:' + x.id] = 1; });
      cleanBk.forEach(function (x) { validRfSet['bk:' + x.id] = 1; });
      var cleanAc = [], seenAcId = {};
      if (Array.isArray(p.ac)) {
        for (var ai = 0; ai < p.ac.length && cleanAc.length < 3000; ai++) {
          var xa = p.ac[ai];
          if (!xa || typeof xa !== 'object') continue;
          var rawAcId = (typeof xa.id === 'string' || typeof xa.id === 'number') ? String(xa.id).trim().slice(0, 40) : '';
          if (!rawAcId || seenAcId[rawAcId]) continue;
          if (!isValidIsoDate(xa.d)) continue;
          if (!(typeof xa.amt === 'number' && Number.isFinite(xa.amt) && xa.amt > 0 && xa.amt <= 1e12)) continue;
          seenAcId[rawAcId] = 1;
          var isFxAc = !!xa.fx;
          var okRtAc = isFxAc && typeof xa.rt === 'number' && Number.isFinite(xa.rt) && xa.rt > 0 && xa.rt <= 1e9;
          var xcAc = (isFxAc && cleanFxs && typeof xa.c === 'string') ? xa.c.trim().toUpperCase() : '';
          var catAc = (typeof xa.cat === 'string' && TRIP_AC_CAT_SET[xa.cat]) ? xa.cat : 'Lainnya';
          var rowAc = {
            id: rawAcId,
            d: xa.d,
            amt: xa.amt,
            fx: isFxAc,
            cat: catAc,
          };
          if (xcAc && validExtraSet[xcAc]) rowAc.c = xcAc;
          if (okRtAc) rowAc.rt = xa.rt;
          if (typeof xa.note === 'string' && xa.note.length > 0) rowAc.note = xa.note.slice(0, 200);
          if (typeof xa.rf === 'string' && validRfSet[xa.rf]) rowAc.rf = xa.rf;
          cleanAc.push(rowAc);
        }
      }
      var profObj = {
        id: id,
        name: String(p.name || 'Profil').slice(0, 30),
        saldo: +p.saldo || 0,
        link: !!p.link,
        start: ISO_RE.test(p.start) ? p.start : '',
        end: ISO_RE.test(p.end) ? p.end : '',
        budget: +p.budget > 0 ? +p.budget : 0,
        cur: mainCurUp,
        rate: +p.rate > 0 ? +p.rate : 0,
        dt: (function () {
          var o = {};
          if (p.dt && typeof p.dt === 'object')
            Object.keys(p.dt).forEach(function (k) {
              if (ISO_RE.test(k) && p.dt[k]) o[k] = String(p.dt[k]).slice(0, 60);
            });
          return o;
        })(),
        it: cleanIt,
        bk: cleanBk,
        ac: cleanAc,
        lk: (Array.isArray(p.lk) ? p.lk : [])
          .filter(function (x) {
            return x && x.title && okUrl(x.url);
          })
          .map(function (x, i) {
            return { id: String(x.id || 'l' + i), title: String(x.title).slice(0, 80), url: String(x.url).slice(0, 400) };
          }),
        ck: (Array.isArray(p.ck) ? p.ck : [])
          .filter(function (x) {
            return x && x.text;
          })
          .map(function (x, i) {
            return { id: String(x.id || 'c' + i), text: String(x.text).slice(0, 60), done: !!x.done };
          }),
        note: String(p.note || '').slice(0, 2000),
        goal: (function (g) {
          if (!g || typeof g !== 'object' || !(+g.per > 0) || !/^\d{4}-\d{2}$/.test(g.from) || !/^\d{4}-\d{2}$/.test(g.to) || g.to < g.from) return null;
          return { t: +g.t > 0 ? +g.t : 0, s0: +g.s0 > 0 ? +g.s0 : 0, from: g.from, to: g.to, per: +g.per, link: g.link !== false };
        })(p.goal),
        auto: p.auto !== false,
        nm: (Array.isArray(p.nm) ? p.nm : []).map(String).slice(0, 300),
        tx: (Array.isArray(p.tx) ? p.tx : [])
          .filter(function (x) {
            return x && +x.amt > 0 && (x.t === '+' || x.t === '-') && ISO_RE.test(x.d);
          })
          .map(function (x, i) {
            var dKind = /^(piutang|bayar-utang|utang|bayar-piutang)$/.test(x.debtKind) ? x.debtKind : '';
            var dName = String(x.debtName || '').slice(0, 40);
            var tRole = /^(out|in|fee)$/.test(x.transferRole) ? x.transferRole : '';
            var tFee = Number.isFinite(+x.transferAdminFee) && +x.transferAdminFee > 0 ? Math.round(+x.transferAdminFee) : 0;
            var recAt = Number.isFinite(+x.apkRecordedAt) && +x.apkRecordedAt > 0 ? Math.round(+x.apkRecordedAt) : 0;
            var txObj = {
              id: String(x.id || 't' + i),
              d: x.d,
              t: x.t,
              amt: +x.amt,
              cat: String(x.cat || '').slice(0, 30),
              note: String(x.note || '').slice(0, 80),
              debt: !!x.debt || (!!dKind && !!dName),
              debtName: dName,
              debtKind: dKind,
              debtDone: !!x.debtDone,
              cardId: String(x.cardId || '').trim().slice(0, 60),
              isTransfer: !!x.isTransfer,
              isTransferFee: !!x.isTransferFee,
              transferGroupId: String(x.transferGroupId || '').trim().slice(0, 60),
              transferRole: tRole,
              transferFromCardId: String(x.transferFromCardId || '').trim().slice(0, 60),
              transferToCardId: String(x.transferToCardId || '').trim().slice(0, 60),
              transferAdminFee: tFee,
              billItemId: x.billItemId != null && x.billItemId !== '' ? String(x.billItemId).trim().slice(0, 40) : '',
              billDateKey: isValidIsoDate(x.billDateKey) ? x.billDateKey : '',
              scheduleKey: String(x.scheduleKey || '').trim().slice(0, 60),
              brandMode: x.brandMode === 'category' ? 'category' : 'auto',
              brandOnlineDomain: cleanBrandDomain(x.brandOnlineDomain),
              apkRecordedAt: recAt,
            };
            if (x.protoPayKey) txObj.protoPayKey = String(x.protoPayKey).trim().slice(0, 60);
            if (x.batchGroupId) txObj.batchGroupId = String(x.batchGroupId).trim().slice(0, 60);
            if (x.realized === true) txObj.realized = true;
            return txObj;
          }),
      };
      if (cleanFxs !== null) profObj.fxs = cleanFxs;
      pr[id] = profObj;
    });
  if (!Object.keys(pr).length) pr.utama = { id: 'utama', name: 'Utama', saldo: 0, tx: [], ac: [], link: true };
  var ids = Object.keys(pr),
    lk = null;
  ids.forEach(function (id) {
    if (pr[id].link) {
      if (lk) pr[id].link = false;
      else lk = id;
    }
  });
  if (!lk) pr[pr.utama ? 'utama' : ids[0]].link = true;
  return { pr: pr };
}

/** Tanda tangan data (tahun + Catatan Kas) untuk mendeteksi perubahan yang perlu disinkronkan. */
function dsig() {
  return JSON.stringify(ALL.data) + JSON.stringify(ALL.kas ? ALL.kas.pr : null);
}

/** Bersihkan daftar perubahan harga/jadwal (ch) item; format lama pc diubah menjadi ch. */

function chNorm(x) {
  var D = /^\d{4}-\d{2}-\d{2}$/,
    U = ['hari', 'minggu', 'bulan', 'tahun'],
    out = [];
  (Array.isArray(x.ch) ? x.ch : []).forEach(function (q) {
    if (!q || !D.test(q.from)) return;
    var seg = {
      from: q.from,
      to: D.test(q.to) && q.to >= q.from ? q.to : '',
      price: +q.price > 0 ? +q.price : null,
      n: q.n ? Math.min(1000, Math.max(1, parseInt(q.n, 10) || 1)) : null,
      unit: U.indexOf(q.unit) >= 0 ? q.unit : null,
      cut: !!q.cut,
    };
    // Perubahan untuk tanggal tertentu saja (bukan rentang): hanya harga, tanpa siklus.
    var dates = Array.isArray(q.dates)
      ? q.dates
          .filter(function (d, i, a) {
            return D.test(d) && a.indexOf(d) === i;
          })
          .sort()
      : [];
    // Geser tanggal: siklus baru mulai dari tanggal "anchor" (mis. tagihan 5 Jul dipindah ke 10 Agu).
    if (D.test(q.anchor) && (seg.n || seg.unit)) seg.anchor = q.anchor;
    if (dates.length) {
      delete seg.anchor;
      seg.dates = dates;
      seg.from = dates[0];
      seg.to = dates[dates.length - 1];
      seg.n = null;
      seg.unit = null;
      seg.cut = false;
    }
    // Geser per tagihan: {tanggal asli: tanggal baru}; tidak mengubah harga/siklus.
    var mv = {};
    if (q.mv && typeof q.mv === 'object')
      Object.keys(q.mv).forEach(function (k) {
        if (D.test(k) && D.test(q.mv[k]) && k !== q.mv[k]) mv[k] = q.mv[k];
      });
    var mk = Object.keys(mv).sort();
    if (mk.length) seg = { from: mk[0], to: mk[mk.length - 1], price: null, n: null, unit: null, cut: false, mv: mv };
    out.push(seg);
  });
  (Array.isArray(x.pc) ? x.pc : []).forEach(function (q) {
    if (q && D.test(q.d) && +q.p > 0) out.push({ from: q.d, to: '', price: +q.p, n: null, unit: null });
  });
  return out.sort(cmpFrom);
}

/** Bulan saldo efektif untuk tahun y (objek Y opsional). Tahun kalender tanpa penanda manual = bulan kalender. */
function smEffYear(y, Y) {
  Y = Y || ALL.data[y] || {};
  var t = todayISO();
  if (+y === +t.slice(0, 4) && Y.smManual !== true) return +t.slice(5, 7) - 1;
  return Math.min(11, Math.max(0, +Y.startMonth || 0));
}

/** Bulan saldo efektif tahun aktif. */
function smEff() {
  return smEffYear(S.year, S);
}

/** Bulan saldo tersimpan tahun aktif (hanya baca terpusat agar sinkronisasi aman). */
function smStored() {
  return Math.min(11, Math.max(0, +(S && S.startMonth) || 0));
}

/** Simpan state ke localStorage (terisolasi per user saat cloud aktif; tidak menulis lokal jika belum login). */
function rkCloudActive() {
  try {
    if (typeof location !== 'undefined') {
      if (location.protocol === 'file:') return false;
      if (/[?&]local=1(?:&|$)/.test(String(location.search || ''))) return false;
    }
  } catch (e) {}
  return typeof SB_URL === 'string' && !!SB_URL && typeof SB_KEY === 'string' && !!SB_KEY && typeof window !== 'undefined' && !!window.supabase;
}

function rkStorageKey() {
  if (rkCloudActive()) {
    return (typeof sbUser !== 'undefined' && sbUser && sbUser.id) ? (KEY + ':' + sbUser.id) : null;
  }
  return KEY;
}

function emptyAllState(year) {
  var y = +year || (typeof todayISO === 'function' ? +todayISO().slice(0, 4) : 2026) || 2026;
  var d = {};
  d[y] = { year: y, saldo: 0, startMonth: 0, items: [], paid: {}, skip: {}, real: {}, adj: [], cards: [] };
  var res = norm({ year: y, data: d, kas: { pr: { utama: { id: 'utama', name: 'Utama', saldo: 0, link: true, tx: [] } } } });
  res.rev = 0;
  return res;
}

function rkWriteCache(obj) {
  var k = rkStorageKey();
  if (!k || typeof localStorage === 'undefined') return true;
  try {
    localStorage.setItem(k, JSON.stringify(obj || ALL));
    return true;
  } catch (e) {
    return false;
  }
}

function save() {
  try {
    ALL.data[S.year] = S;
    ALL.year = S.year;
    ALL.sv = RK_SCHEMA_VER;
    var dj = dsig();
    if (dj !== lastData) {
      lastData = dj;
      ALL.rev = Date.now();
      if (typeof schedPush === 'function') schedPush();
    }
    var ok = rkWriteCache(ALL);
    if (!ok) {
      try {
        localStorage.removeItem('rk-undo');
        ok = rkWriteCache(ALL);
      } catch (eUndo) {
        // Storage unavailable while clearing undo buffer
      }
    }
    if (typeof setSaveStatus === 'function') setSaveStatus(ok);
  } catch (e) {
    try {
      localStorage.removeItem('rk-undo');
      rkWriteCache(ALL);
      if (typeof setSaveStatus === 'function') setSaveStatus(true);
      return;
    } catch (e2) {
      // Storage unavailable during fallback save
    }
    if (typeof setSaveStatus === 'function') setSaveStatus(false);
  }
}

/** Daftar cadangan otomatis (maks. 3) dari localStorage. */
function snapList() {
  try {
    return JSON.parse(localStorage.getItem('rk-undo') || '[]');
  } catch (e) {
    return [];
  }
}

/** Simpan cadangan otomatis berisi teks data `d` dengan label `label`. @returns entri cadangan */
function snapRaw(label, d) {
  var L = snapList();
  L.unshift({ t: Math.max(Date.now(), ((L[0] && L[0].t) || 0) + 1), l: label, d: d });
  L = L.slice(0, 5);
  try {
    localStorage.setItem('rk-undo', JSON.stringify(L));
  } catch (e) {
    try {
      L = L.slice(0, 2);
      localStorage.setItem('rk-undo', JSON.stringify(L));
    } catch (e2) {}
  }
  return L[0];
}

/** Cadangkan state saat ini sebelum tindakan yang merusak. */
function snap(label) {
  ALL.data[S.year] = S;
  ALL.year = S.year;
  return snapRaw(label, JSON.stringify(ALL));
}

/** Pulihkan cadangan berdasar id waktu (t). Cadangan baru dibuat dulu agar pemulihan pun bisa diurungkan. */
function restoreSnap(t) {
  var s = snapList().filter(function (x) {
    return x.t === t;
  })[0];
  if (!s) return null;
  var parsed;
  try {
    parsed = JSON.parse(s.d);
  } catch (e) {
    if (typeof toast === 'function') toast('Data cadangan rusak dan tidak dapat dipulihkan.');
    return null;
  }
  var back = snap('Sebelum memulihkan');
  ALL = norm(parsed);
  S = ALL.data[ALL.year];
  lastData = '';
  save();
  if (typeof syncUI === 'function') syncUI();
  return back;
}

/** Gabungkan data masukan ke state: tahun/item baru ditambah, duplikat dilewati, status lunas/lewati dan penyesuaian ikut. @returns {items, years} */
function mergeAll(inc) {
  var n = norm(inc),
    cnt = 0,
    yrs = 0,
    keyRemapByYear = {};
  Object.keys(n.data).forEach(function (k) {
    var src = n.data[k],
      dst = ALL.data[k];
    if (!dst) {
      ALL.data[k] = src;
      yrs++;
      cnt += src.items.length;
      return;
    }
    var map = {};
    var usedIds = {};
    (dst.items || []).forEach(function (ex) { usedIds[String(ex.id)] = ex; });
    src.items.forEach(function (it, i) {
      var ex = dst.items.filter(function (x) {
        return sameItem(x, it);
      })[0];
      if (ex) {
        map[it.id] = ex.id;
        if (it.brandMode === 'category' && ex.brandMode !== 'category') ex.brandMode = it.brandMode;
        if (it.brandOnlineDomain && !ex.brandOnlineDomain) ex.brandOnlineDomain = it.brandOnlineDomain;
        return;
      }
      var id = usedIds[String(it.id)] ? (Date.now() + i + Math.floor(Math.random() * 1e4)) : it.id;
      map[it.id] = id;
      var cloned = cloneItem(it, id);
      usedIds[String(id)] = cloned;
      dst.items.push(cloned);
      cnt++;
    });
    keyRemapByYear[k] = map;
    dst.cards = Array.isArray(dst.cards) ? dst.cards : [];
    var hadNoCards = dst.cards.length === 0;
    var addedActiveCards = 0;
    var cardsMerged = false;
    (src.cards || []).forEach(function (sc) {
      if (
        sc &&
        !dst.cards.some(function (c) {
          return c.id === sc.id;
        })
      ) {
        dst.cards.push(sc);
        cardsMerged = true;
        if (typeof isCardActive === 'function' ? isCardActive(sc) : sc.active !== false) addedActiveCards++;
      }
    });
    if (hadNoCards && addedActiveCards > 0 && !(dst.saldo > 0) && typeof totalCardsInitialBal === 'function') {
      dst.saldo = totalCardsInitialBal(dst.cards, true);
    } else if (cardsMerged && typeof totalCardsInitialBal === 'function') {
      var hasNonDefault = dst.cards.some(function (c) { return c && c.id !== 'dompet-utama'; });
      if (hasNonDefault) dst.saldo = totalCardsInitialBal(dst.cards, true);
    }
    Object.keys(src.paid).forEach(function (pk) {
      var p = pk.split('|'),
        m = map[p[0]];
      if (m != null) dst.paid[m + '|' + p[1]] = 1;
    });
    Object.keys(src.skip || {}).forEach(function (pk) {
      var p = pk.split('|'),
        m = map[p[0]];
      if (m != null) dst.skip[m + '|' + p[1]] = 1;
    });
    Object.keys(src.real || {}).forEach(function (pk) {
      var p = pk.split('|'),
        m = map[p[0]];
      if (m != null && src.real[pk] && src.real[pk].tx) dst.real[m + '|' + p[1]] = { tx: src.real[pk].tx };
    });
    (src.adj || []).forEach(function (a) {
      if (
        !dst.adj.some(function (x) {
          return x.t === a.t && x.amt === a.amt && x.m === a.m && x.note === a.note;
        })
      )
        dst.adj.push(a);
    });
  });
  Object.keys(n.kas.pr).forEach(function (id) {
    var sp = n.kas.pr[id],
      dp = ALL.kas.pr[id];
    if (!dp) {
      sp.link = false;
      ALL.kas.pr[id] = sp;
      return;
    }
    Object.keys(sp.dt || {}).forEach(function (k) {
      if (!dp.dt[k]) dp.dt[k] = sp.dt[k];
    });
    ['it', 'ck', 'bk', 'lk'].forEach(function (k) {
      (sp[k] || []).forEach(function (x) {
        if (
          !dp[k].some(function (y) {
            return y.id === x.id;
          })
        )
          dp[k].push(x);
      });
    });
    sp.tx.forEach(function (x) {
      if (
        !dp.tx.some(function (y) {
          return y.id === x.id;
        })
      ) {
        var yrKey = String((x && x.d) || '').slice(0, 4);
        var yMap = keyRemapByYear[yrKey];
        if (yMap && x && x.billItemId != null && yMap[x.billItemId] != null && String(yMap[x.billItemId]) !== String(x.billItemId)) {
          x.billItemId = yMap[x.billItemId];
          if (x.billDateKey) x.scheduleKey = String(x.billItemId) + '|' + x.billDateKey;
        }
        dp.tx.push(x);
      }
    });
  });
  return { items: cnt, years: yrs };
}

/** Muat state: kosong saat mode cloud belum login (jangan tampilkan localStorage), atau terisolasi per akun. */
function loadState(userId) {
  var k = userId ? (KEY + ':' + userId) : rkStorageKey();
  if (!k) {
    ALL = emptyAllState();
    S = ALL.data[ALL.year];
    lastData = dsig();
    return;
  }
  var raw = null;
  var r = null;
  try {
    r = typeof localStorage !== 'undefined' ? localStorage.getItem(k) : null;
    raw = r ? JSON.parse(r) : null;
  } catch (e) {
    if (r) {
      try {
        localStorage.setItem(k + '_corrupt_backup_' + Date.now(), r);
      } catch (err) {}
      console.error('Data localStorage rusak, dicadangkan ke backup sebelum dipulihkan:', e);
    }
    raw = null;
  }
  if (raw && (+raw.sv || 1) < RK_SCHEMA_VER && typeof localStorage !== 'undefined') {
    var rawSnapStr = r || JSON.stringify(raw);
    var alreadySnapped = snapList().some(function (s) {
      return s && s.l === 'Sebelum migrasi Multi-Kartu v4' && s.d === rawSnapStr;
    });
    if (!alreadySnapped) snapRaw('Sebelum migrasi Multi-Kartu v4', rawSnapStr);
  }
  ALL = raw ? norm(raw) : (rkCloudActive() ? emptyAllState() : norm(null));
  S = ALL.data[ALL.year];
  lastData = dsig();
}
