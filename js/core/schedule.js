/**
 * Mesin jadwal (murni): menghitung tanggal tagihan dari tanggal mulai, siklus, batas berhenti, dan perubahan harga/jadwal (ch).
 */

function at(it, k) {
  var p = it.start.split('-').map(Number),
    n = Math.min(1000, Math.max(1, +it.n || 1)),
    u = it.unit;
  if (u === 'hari') return Date.UTC(p[0], p[1] - 1, p[2] + k * n);
  if (u === 'minggu') return Date.UTC(p[0], p[1] - 1, p[2] + k * n * 7);
  var tm = p[1] - 1 + k * n * (u === 'tahun' ? 12 : 1),
    y = p[0] + Math.floor(tm / 12),
    m = tm % 12,
    dd = Math.min(p[2], new Date(Date.UTC(y, m + 1, 0)).getUTCDate());
  return Date.UTC(y, m, dd);
}

/** Perubahan (ch) yang berlaku pada tanggal ISO tertentu; yang mulainya paling akhir menang. null = pengaturan awal item. */

/** Tanggal mulai efektif sebuah perubahan: bila tagihan digeser ke tanggal yang LEBIH AWAL (anchor < from), tanggal barunya ikut dihitung sebagai bagian perubahan itu. */
function segStart(s) {
  return s.anchor && s.anchor < s.from ? s.anchor : s.from;
}

function segAt(it, iso) {
  var c = it.ch || [],
    i,
    s;
  for (i = c.length - 1; i >= 0; i--) {
    s = c[i];
    if (s.mv) continue;
    if (s.dates) {
      if (s.dates.indexOf(iso) >= 0) return s;
    } else if (segStart(s) <= iso && (!s.to || iso <= s.to)) return s;
  }
  return null;
}

/** Segmen jadwal aktif untuk tanggal tertentu (khusus siklus / frekuensi). */
function schedSegAt(it, iso) {
  var c = it.ch || [],
    i,
    s;
  for (i = c.length - 1; i >= 0; i--) {
    s = c[i];
    if (s.mv || s.dates) continue;
    if (!s.n && !s.unit) continue;
    if (segStart(s) <= iso && (!s.to || iso <= s.to)) return s;
  }
  return null;
}

/** Semua tanggal tagihan item (ms UTC) sampai endMs: jadwal awal + siklus baru dari perubahan, dikurangi tagihan yang dihapus (cut), batas jumlah kali (cnt) dan tanggal berhenti (end). */
function series(it, endMs) {
  var out = [],
    k,
    t,
    s;
  for (k = 0; k < 50000; k++) {
    t = at(it, k);
    if (isNaN(t) || t > endMs) break;
    s = schedSegAt(it, isoD(t));
    if (!s) out.push(t);
    if (it.unit === 'sekali') break;
  }
  (it.ch || []).forEach(function (g) {
    if (!g.n && !g.unit) return;
    var sub = { start: g.anchor || g.from, n: g.n || it.n, unit: g.unit || it.unit },
      lim = g.to ? Date.parse(g.to + 'T00:00:00Z') : endMs;
    for (k = 0; k < 50000; k++) {
      t = at(sub, k);
      if (isNaN(t) || t > endMs || t > lim) break;
      if (schedSegAt(it, isoD(t)) === g) out.push(t);
      if (sub.unit === 'sekali') break;
    }
  });
  out.sort(function (a, b) {
    return a - b;
  });
  out = out.filter(function (t, i) {
    return i === 0 || t !== out[i - 1];
  });
  var mvs = {},
    add = [];
  (it.ch || []).forEach(function (g) {
    if (g.mv)
      Object.keys(g.mv).forEach(function (k) {
        mvs[k] = g.mv[k];
      });
  });
  function resolveMv(d) {
    var cur = d,
      seen = {};
    for (var step = 0; step < 16 && mvs[cur] && !seen[cur]; step++) {
      seen[cur] = true;
      cur = mvs[cur];
    }
    return cur;
  }
  if (Object.keys(mvs).length) {
    out = out.filter(function (t) {
      var d = isoD(t),
        fin = resolveMv(d);
      if (fin === d) return true;
      var mvMs = Date.parse(fin + 'T00:00:00Z');
      if (isNaN(mvMs)) return true;
      add.push(mvMs);
      return false;
    });
    out = out.concat(add).sort(function (a, b) {
      return a - b;
    });
    out = out.filter(function (t, i) {
      return i === 0 || t !== out[i - 1];
    });
  }
  var cn = +it.cnt || 0,
    le = it.end ? Date.parse(it.end + 'T00:00:00Z') : 0;
  if (cn) out = out.slice(0, cn);
  var cut = 0;
  (it.ch || []).forEach(function (g) {
    if (g.cut) {
      var cf = Date.parse(g.from + 'T00:00:00Z');
      if (cf > cut) cut = cf;
    }
  });
  if (cut)
    out = out.filter(function (t) {
      return t >= cut;
    });
  if (le)
    out = out.filter(function (t) {
      return t <= le;
    });
  return out;
}

/** Tanggal tagihan item pada tahun y. */
function occ(it, y) {
  return series(it, Date.UTC(y, 11, 31)).filter(function (t) {
    return new Date(t).getUTCFullYear() === y;
  });
}

/** c tanggal tagihan pertama item (untuk pratinjau form). */
function nextDates(it, c) {
  return series(it, Date.UTC(+it.start.slice(0, 4) + 40, 11, 31)).slice(0, c);
}

/** Teks siklus, mis. "tiap 3 bulan, 12 kali". */
function every(it) {
  return (
    (it.unit === 'sekali' ? 'sekali saja' : 'tiap ' + (it.n > 1 ? it.n + ' ' : '') + it.unit) +
    (it.cnt ? ', ' + it.cnt + ' kali' : it.end ? ', sampai ' + fd(Date.parse(it.end + 'T00:00:00Z')) : '')
  );
}

/** Tanggal asli sebuah tagihan yang sudah digeser satu per satu (mv); bila tidak digeser, tanggalnya sendiri. */
function origDate(it, iso) {
  var c = it.ch || [],
    cur = iso,
    seen = {},
    step,
    i,
    k;
  for (step = 0; step < 16 && !seen[cur]; step++) {
    seen[cur] = true;
    var found = null;
    for (i = c.length - 1; i >= 0 && !found; i--) {
      if (c[i].mv) {
        for (k in c[i].mv) {
          if (c[i].mv[k] === cur) {
            found = k;
            break;
          }
        }
      }
    }
    if (!found) break;
    cur = found;
  }
  return cur;
}

/** Kebalikan origDate: tanggal tagihan SAAT INI untuk tanggal ASLI `iso` (bila tagihan itu sudah digeser). */
function curDate(it, iso) {
  var c = it.ch || [],
    cur = iso,
    seen = {},
    step,
    i;
  for (step = 0; step < 16 && !seen[cur]; step++) {
    seen[cur] = true;
    var found = null;
    for (i = c.length - 1; i >= 0; i--) {
      if (c[i].mv && c[i].mv[cur]) {
        found = c[i].mv[cur];
        break;
      }
    }
    if (!found) break;
    cur = found;
  }
  return cur;
}

/**
 * Perubahan yang berlaku untuk tagihan yang tampil pada tanggal `iso`. Perubahan "hanya tanggal ini" disimpan dengan tanggal
 * ASLI tagihan; data lama bisa tersimpan dengan tanggal yang tampil (setelah digeser), jadi keduanya dicocokkan.
 * Yang terakhir di daftar (terbaru) menang.
 */
function priceSeg(it, iso) {
  var o = origDate(it, iso),
    c = it.ch || [],
    i,
    s;
  for (i = c.length - 1; i >= 0; i--) {
    s = c[i];
    if (s.mv) continue;
    if ((s.n || s.unit || s.anchor) && s.price == null) continue;
    if (s.dates) {
      if (s.dates.indexOf(o) >= 0 || s.dates.indexOf(iso) >= 0) return s;
    } else if (segStart(s) <= iso && (!s.to || iso <= s.to)) return s;
  }
  return null;
}

/** Dua perubahan dianggap sama (yang baru menggantikan yang lama): tanda tangan sama, atau sama-sama "hanya tanggal ini" untuk tagihan yang sama. */
function chSame(it, a, b) {
  if (chSig(a) === chSig(b)) return true;
  if (a.dates && b.dates) {
    var norm = function (g) {
      return g.dates
        .map(function (d) {
          return origDate(it, d);
        })
        .sort()
        .join(',');
    };
    return norm(a) === norm(b);
  }
  return false;
}

/** Harga item pada tanggal t (ms), memperhitungkan perubahan harga. */
function priceAt(it, t) {
  var s = priceSeg(it, isoD(t));
  return s && s.price != null ? s.price : it.price;
}

/** Jumlah harga semua tanggal tagihan o. */
function sumP(it, o) {
  return o.reduce(function (a, t) {
    return a + priceAt(it, t);
  }, 0);
}

/** Tanggal tagihan terakhir bila item punya batas berhenti; null bila berulang tanpa batas. */
function lastOcc(it) {
  if (!it.end && !+it.cnt) return null;
  var s = series(it, Date.UTC(+it.start.slice(0, 4) + 60, 11, 31));
  return s.length ? s[s.length - 1] : null;
}

/** Pembanding pengurutan perubahan berdasarkan tanggal mulai; jika sama, rentang spesifik (promo/tanggal) berada setelah permanen. */
function cmpFrom(a, b) {
  if (a.from !== b.from) return a.from < b.from ? -1 : 1;
  var aSpec = a.dates ? 2 : a.to ? 1 : 0;
  var bSpec = b.dates ? 2 : b.to ? 1 : 0;
  return aSpec - bSpec;
}

/** Terapkan perubahan harga (permanen bila toIso kosong, atau promo sementara) sambil membersihkan override lama yang bertabrakan. */
function applyPriceChange(it, fromIso, toIso, newPrice) {
  it.ch = Array.isArray(it.ch) ? it.ch : [];
  var isPerm = !toIso;
  var next = [];
  it.ch.forEach(function (c) {
    if (!c) return;
    if (c.mv) { next.push(c); return; }
    var isPurePrice = !c.n && !c.unit && !c.anchor && c.price != null;
    if (isPerm) {
      if (isPurePrice) {
        if (c.from >= fromIso) return;
        if (c.to && c.to >= fromIso) {
          var cutTo = addDaysISO(fromIso, -1);
          if (cutTo >= c.from) next.push(Object.assign({}, c, { to: cutTo }));
          return;
        }
        next.push(c);
        return;
      }
      if ((c.n || c.unit || c.anchor) && c.price != null && c.from >= fromIso) {
        next.push(Object.assign({}, c, { price: null }));
        return;
      }
      next.push(c);
    } else {
      if (isPurePrice && c.from >= fromIso && c.to && c.to <= toIso) return;
      next.push(c);
    }
  });
  next.push({ from: fromIso, to: toIso || '', price: newPrice, n: null, unit: null, cut: false });
  it.ch = next.sort(cmpFrom);
}

/** Geser tanggal satu tagihan (dari curIso ke newIso) dengan menambatkan ke tanggal asli agar pergeseran berulang selalu tersimpan. */
function applyDateShift(it, curIso, newIso) {
  it.ch = Array.isArray(it.ch) ? it.ch : [];
  var baseOrig = origDate(it, curIso);
  var chainKeys = {};
  chainKeys[baseOrig] = true;
  chainKeys[curIso] = true;
  var trace = curIso,
    seen = {};
  for (var s = 0; s < 16 && !seen[trace]; s++) {
    seen[trace] = true;
    chainKeys[trace] = true;
    var prev = null;
    for (var i = it.ch.length - 1; i >= 0 && !prev; i--) {
      if (it.ch[i] && it.ch[i].mv) {
        for (var k in it.ch[i].mv) {
          if (it.ch[i].mv[k] === trace) { prev = k; break; }
        }
      }
    }
    if (!prev) break;
    trace = prev;
  }
  var next = [];
  it.ch.forEach(function (c) {
    if (!c) return;
    if (!c.mv) { next.push(c); return; }
    var mv = {}, keys = Object.keys(c.mv);
    keys.forEach(function (k) {
      if (!chainKeys[k] && !chainKeys[c.mv[k]]) mv[k] = c.mv[k];
    });
    var left = Object.keys(mv).sort();
    if (left.length) {
      next.push({ from: left[0], to: left[left.length - 1], price: null, n: null, unit: null, cut: false, mv: mv });
    }
  });
  if (newIso && newIso !== baseOrig) {
    var mvObj = {};
    mvObj[baseOrig] = newIso;
    next.push({ from: baseOrig, to: newIso, price: null, n: null, unit: null, cut: false, mv: mvObj });
  }
  it.ch = next.sort(cmpFrom);
}

/** Kembalikan siklus efektif { n, unit } dengan mempertimbangkan segmen aktif di ch[]. */
function effectiveCycle(it, refIso) {
  if (!it) return { n: 1, unit: 'bulan' };
  var g = refIso ? schedSegAt(it, refIso) : null;
  if (!g && it.ch && it.ch.length) {
    for (var i = it.ch.length - 1; i >= 0; i--) {
      var c = it.ch[i];
      if (c && !c.mv && !c.dates && !c.to && (c.n || c.unit)) { g = c; break; }
    }
  }
  return { n: (g && g.n) || it.n || 1, unit: (g && g.unit) || it.unit || (it.every && it.every.unit) || 'bulan' };
}

/**
 * Terapkan siklus tagihan baru pada item dan bersihkan segmen siklus/cut/anchor lama di ch[],
 * sambil tetap menjaga segmen perubahan harga murni, promo (dates), dan geser tanggal (mv).
 */
function applyCycleChange(it, n, unit) {
  if (!it) return;
  var eff = effectiveCycle(it);
  var nu = unit || 'bulan';
  var nn = nu === 'sekali' ? 1 : Math.min(1000, Math.max(1, parseInt(n, 10) || 1));
  if ((it.unit === 'sekali' || eff.unit === 'sekali') && nu !== 'sekali' && +it.cnt === 1) {
    it.cnt = 0;
  }
  it.n = nn;
  it.unit = nu;
  if (!it.ch || !it.ch.length) return;
  var next = [];
  for (var i = 0; i < it.ch.length; i++) {
    var c = it.ch[i];
    if (!c) continue;
    if (c.mv || c.dates) {
      next.push(c);
      continue;
    }
    if (c.n || c.unit || c.anchor || c.cut) {
      if (c.price != null && +c.price > 0) {
        var nf = segStart(c);
        next.push({
          from: nf,
          to: c.to && c.to >= nf ? c.to : '',
          price: +c.price,
          n: null,
          unit: null,
          cut: false,
        });
      }
      continue;
    }
    next.push(c);
  }
  it.ch = next.sort(cmpFrom);
}

/** Daftar bulan (0-11) yang masih punya tagihan aktif belum lunas/dilewati mulai smEff() di tahun y. */
function rkEligibleBillMonths(it, y) {
  if (!it) return [];
  var yr = +(y || (typeof S !== 'undefined' && S ? S.year : 2026));
  var st = typeof S !== 'undefined' && S ? S : null;
  var paidMap = (st && st.paid) || {};
  var skipMap = (st && st.skip) || {};
  var sm = st && typeof smEff === 'function' ? smEff() : 0;
  var fromMs = Date.UTC(yr, sm, 1);
  var seen = {}, months = [];
  occ(it, yr).forEach(function (t) {
    if (t < fromMs) return;
    var ds = isoD(t);
    var key = it.id + '|' + ds;
    if (paidMap[key] || skipMap[key]) return;
    var m = new Date(t).getUTCMonth();
    if (!seen[m]) { seen[m] = true; months.push(m); }
  });
  return months.sort(function (a, b) { return a - b; });
}

/** Evaluasi mode penyesuaian yang diperbolehkan agar tidak terjadi bentrok jadwal/histori. */
function rkScenarioRules(it, y) {
  if (!it) {
    var noItem = { allowed: false, reason: 'Item tidak ditemukan' };
    return { change_price: noItem, temp_price: noItem, cycle: noItem, shift: noItem, stop: noItem, manual: noItem };
  }
  var yr = +(y || (typeof S !== 'undefined' && S ? S.year : 2026));
  var st = typeof S !== 'undefined' && S ? S : null;
  var paidMap = (st && st.paid) || {};
  var allOccs = occ(it, yr);
  var unpaidMonths = rkEligibleBillMonths(it, yr);
  var paidCnt = 0;
  allOccs.forEach(function (t) {
    if (paidMap[it.id + '|' + isoD(t)]) paidCnt++;
  });
  if (!unpaidMonths.length) {
    var doneReason = 'Semua tagihan tahun ini sudah lunas/selesai';
    return {
      change_price: { allowed: false, reason: doneReason },
      temp_price: { allowed: false, reason: doneReason },
      cycle: { allowed: false, reason: doneReason },
      shift: { allowed: false, reason: doneReason },
      stop: { allowed: false, reason: doneReason },
      manual: { allowed: allOccs.length > 0, reason: allOccs.length > 0 ? '' : 'Tidak ada jadwal tahun ini' },
    };
  }
  return {
    change_price: { allowed: true, reason: '' },
    temp_price: it.unit === 'sekali'
      ? { allowed: false, reason: 'Tidak berlaku untuk tagihan sekali saja' }
      : (it.unit === 'tahun' || unpaidMonths.length < 2)
        ? { allowed: false, reason: 'Butuh min. 2 bulan tagihan aktif' }
        : { allowed: true, reason: '' },
    cycle: (paidCnt > 0 && it.unit !== 'sekali')
      ? { allowed: false, reason: 'Sudah ada tagihan lunas tahun ini' }
      : { allowed: true, reason: '' },
    shift: { allowed: true, reason: '' },
    stop: it.unit === 'sekali'
      ? { allowed: false, reason: 'Tagihan sekali saja berhenti otomatis' }
      : { allowed: true, reason: '' },
    manual: { allowed: allOccs.length > 0, reason: allOccs.length > 0 ? '' : 'Tidak ada jadwal tahun ini' },
  };
}
