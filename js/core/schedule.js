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
    resetIdx = -1,
    i,
    s;
  for (i = c.length - 1; i >= 0; i--) {
    s = c[i];
    if (!s || s.mv || s.n || s.unit || s.anchor || s.dates || s.to || s.price != null) continue;
    if (segStart(s) <= iso || segStart(s) <= o) {
      resetIdx = i;
      break;
    }
  }
  for (i = c.length - 1; i > resetIdx; i--) {
    s = c[i];
    if (!s || s.mv || !Array.isArray(s.dates) || s.price == null) continue;
    if (s.dates.indexOf(o) >= 0 || s.dates.indexOf(iso) >= 0) return s;
  }
  for (i = c.length - 1; i >= 0; i--) {
    s = c[i];
    if (!s || s.mv || s.dates) continue;
    if ((s.n || s.unit || s.anchor) && s.price == null) continue;
    if (s.to) {
      if ((segStart(s) <= iso && iso <= s.to) || (segStart(s) <= o && o <= s.to)) return s;
    } else if (segStart(s) <= iso || segStart(s) <= o) return s;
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
  var pNum = Number(newPrice);
  if (!it || !fromIso || !Number.isFinite(pNum) || pNum < 0) return;
  it.ch = Array.isArray(it.ch) ? it.ch : [];
  var isPerm = !toIso;
  var next = [];
  it.ch.forEach(function (c) {
    if (!c) return;
    if (c.mv || (isPerm && Array.isArray(c.dates))) { next.push(c); return; }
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
      if (isPurePrice && Array.isArray(c.dates)) {
        var remDates = c.dates.filter(function (d) { return d < fromIso || d > toIso; });
        if (remDates.length) {
          remDates.sort();
          next.push(Object.assign({}, c, { dates: remDates, from: remDates[0], to: remDates[remDates.length - 1] }));
        }
        return;
      }
      if (isPurePrice && c.to) {
        if (c.to < fromIso || c.from > toIso) {
          next.push(c);
          return;
        }
        if (c.from >= fromIso && c.to <= toIso) {
          return;
        }
        if (c.from < fromIso && c.to > toIso) {
          next.push(Object.assign({}, c, { to: addDaysISO(fromIso, -1) }));
          next.push(Object.assign({}, c, { from: addDaysISO(toIso, 1) }));
          return;
        }
        if (c.from < fromIso && c.to >= fromIso) {
          next.push(Object.assign({}, c, { to: addDaysISO(fromIso, -1) }));
          return;
        }
        if (c.from <= toIso && c.to > toIso) {
          next.push(Object.assign({}, c, { from: addDaysISO(toIso, 1) }));
          return;
        }
      }
      next.push(c);
    }
  });
  next.push({ from: fromIso, to: toIso || '', price: pNum, n: null, unit: null, cut: false });
  it.ch = next.sort(cmpFrom);
}

/** Kumpulkan rantai pergeseran tanggal tunggal yang mengarah ke curIso lalu bersihkan entri mv terkait. */
function stripMvChain(ch, curIso, minStart) {
  var list = Array.isArray(ch) ? ch : [],
    baseOrig = origDate({ ch: list }, curIso),
    chainKeys = {},
    trace = curIso,
    seen = {};
  chainKeys[baseOrig] = true;
  chainKeys[curIso] = true;
  for (var s = 0; s < 16 && !seen[trace]; s++) {
    seen[trace] = true;
    chainKeys[trace] = true;
    var prev = null;
    for (var i = list.length - 1; i >= 0 && !prev; i--) {
      if (list[i] && list[i].mv) {
        for (var k in list[i].mv) {
          if (list[i].mv[k] === trace) { prev = k; break; }
        }
      }
    }
    if (!prev) break;
    trace = prev;
  }
  var next = [];
  list.forEach(function (c) {
    if (!c) return;
    if (!c.mv) { next.push(c); return; }
    var mv = {};
    Object.keys(c.mv).forEach(function (k) {
      if (!chainKeys[k] && !chainKeys[c.mv[k]] && !(minStart && k >= minStart)) mv[k] = c.mv[k];
    });
    var left = Object.keys(mv).sort();
    if (left.length) {
      next.push({ from: left[0], to: left[left.length - 1], price: null, n: null, unit: null, cut: false, mv: mv });
    }
  });
  return { baseOrig: baseOrig, next: next };
}

/** Geser tanggal satu tagihan (dari curIso ke newIso) dengan menambatkan ke tanggal asli agar pergeseran berulang selalu tersimpan. */
function applyDateShift(it, curIso, newIso) {
  var res = stripMvChain(it.ch, curIso, ''),
    baseOrig = res.baseOrig,
    next = res.next.map(function (c) {
      if (!c || !Array.isArray(c.dates) || c.dates.indexOf(curIso) < 0) return c;
      var normDates = c.dates
        .map(function (d) {
          return d === curIso ? baseOrig : d;
        })
        .filter(function (d, i, a) {
          return a.indexOf(d) === i;
        })
        .sort();
      return Object.assign({}, c, {
        dates: normDates,
        from: normDates[0],
        to: normDates[normDates.length - 1],
      });
    });
  if (newIso && newIso !== baseOrig) {
    var mvObj = {};
    mvObj[baseOrig] = newIso;
    next.push({ from: baseOrig, to: newIso, price: null, n: null, unit: null, cut: false, mv: mvObj });
  }
  it.ch = next.sort(cmpFrom);
}

/** Geser curIso ke newIso sekaligus menjadikannya anchor siklus untuk jadwal seterusnya. */
function applyDateShiftCascade(it, curIso, newIso) {
  it.ch = Array.isArray(it.ch) ? it.ch : [];
  var eff = effectiveCycle(it, curIso);
  var baseOrig = origDate(it, curIso);
  var anchorFrom = baseOrig;
  var minStart = newIso < baseOrig ? newIso : baseOrig;
  var cleaned = stripMvChain(it.ch, curIso, minStart);
  var next = [];
  cleaned.next.forEach(function (c) {
    if (c.mv || c.dates) { next.push(c); return; }
    if (c.n || c.unit || c.anchor) {
      var isSameAnchor = (c.anchor || c.from) === curIso && !c.to;
      if (isSameAnchor || segStart(c) >= minStart) {
        if (isSameAnchor && c.from < anchorFrom) anchorFrom = c.from;
        if (c.price != null && +c.price > 0) {
          var nf = segStart(c);
          next.push({ from: nf, to: !isSameAnchor && c.to && c.to >= nf ? c.to : '', price: +c.price, n: null, unit: null, cut: false });
        }
        return;
      }
    }
    next.push(c);
  });
  next.push({ from: anchorFrom, anchor: newIso, to: '', price: null, n: eff.n, unit: eff.unit, cut: false });
  it.ch = next.sort(cmpFrom);
}

/** Hitung tanggal tujuan ISO (YYYY-MM-DD) yang terjepit ke akhir bulan (mis. 31 Feb -> 28/29 Feb). */
function rkShiftTargetIso(y, monthIdx, dayRaw) {
  var yr = +y || 2026;
  var m = parseInt(monthIdx, 10);
  if (isNaN(m) || m < 0 || m > 11) {
    return { iso: '', clamped: false, error: 'Pilih bulan tujuan yang valid.', field: 'month' };
  }
  var s = String(dayRaw == null ? '' : dayRaw).trim();
  if (!/^\d+$/.test(s)) {
    return { iso: '', clamped: false, error: 'Isi tanggal tujuan antara 1 sampai 31.', field: 'day' };
  }
  var d = parseInt(s, 10);
  if (d < 1 || d > 31) {
    return { iso: '', clamped: false, error: 'Isi tanggal tujuan antara 1 sampai 31.', field: 'day' };
  }
  var dim = new Date(Date.UTC(yr, m + 1, 0)).getUTCDate();
  var day = Math.min(dim, d);
  return { iso: yr + '-' + pad2(m + 1) + '-' + pad2(day), clamped: day !== d, error: '', field: '' };
}

/** Validasi opsi pergeseran tanggal (tunggal atau seterusnya) tanpa memutasi item. */
function validateScheduleShift(it, opts) {
  var o = opts || {}, origIso = String(o.origIso || ''), yr = +(o.year || (typeof S !== 'undefined' && S ? S.year : 2026));
  if (!it || !/^\d{4}-\d{2}-\d{2}$/.test(origIso)) {
    return { origIso: origIso, newIso: '', noop: false, clamped: false, cascade: false, error: 'Pilih tagihan yang ingin digeser.', field: 'orig' };
  }
  var target = rkShiftTargetIso(yr, o.targetMonth, o.targetDay);
  if (target.error) {
    return { origIso: origIso, newIso: '', noop: false, clamped: false, cascade: false, error: target.error, field: target.field };
  }
  var newIso = target.iso;
  if (newIso === origIso) {
    return { origIso: origIso, newIso: newIso, noop: true, clamped: target.clamped, cascade: false, error: '', field: '' };
  }
  var eff = effectiveCycle(it, origIso);
  var cascade = !!(o.cascade && it.unit !== 'sekali' && eff.unit !== 'sekali');
  var paidMap = o.paidMap || (typeof S !== 'undefined' && S && S.paid) || {};
  if (!cascade) {
    var hasDup = occ(it, yr).some(function (t) { return isoD(t) === newIso; });
    if (hasDup) {
      return {
        origIso: origIso, newIso: newIso, noop: false, clamped: target.clamped, cascade: false,
        error: 'Sudah ada tagihan lain pada ' + fd(Date.parse(newIso + 'T00:00:00Z')) + '. Pilih tanggal lain.', field: 'day'
      };
    }
  } else if (newIso < origIso) {
    var paidHit = series(it, Date.UTC(yr, 11, 31)).filter(function (t) {
      var d = isoD(t);
      return d >= newIso && d < origIso && paidMap[it.id + '|' + d];
    })[0];
    if (paidHit) {
      return {
        origIso: origIso, newIso: newIso, noop: false, clamped: target.clamped, cascade: true,
        error: 'Tanggal tujuan mendahului tagihan yang sudah lunas (' + fd(paidHit) + ').', field: 'month'
      };
    }
  }
  return { origIso: origIso, newIso: newIso, noop: false, clamped: target.clamped, cascade: cascade, error: '', field: '' };
}

/** Validasi dan terapkan pergeseran tanggal (tunggal atau ikut geser jadwal seterusnya) secara konsisten, termasuk mempertahankan promo harga sementara di tanggal baru. */
function applyScheduleShift(it, opts) {
  var res = validateScheduleShift(it, opts);
  if (res.error || res.noop) return res;
  var preOrig = origDate(it, res.origIso);
  if (res.cascade) applyDateShiftCascade(it, res.origIso, res.newIso);
  else {
    applyDateShift(it, res.origIso, res.newIso);
    var carried = [];
    (it.ch || []).forEach(function (c) {
      if (!c || c.mv || c.price == null) return;
      if (Array.isArray(c.dates) && c.dates.length) {
        var hit = false;
        var mapped = c.dates.map(function (d) {
          if (d === res.origIso || d === preOrig) { hit = true; return preOrig; }
          return d;
        });
        if (hit) c.dates = mapped.filter(function (v, ix, arr) { return arr.indexOf(v) === ix; }).sort();
      } else if (c.to && ((c.from <= res.origIso && res.origIso <= c.to) || (c.from <= preOrig && preOrig <= c.to)) && (res.newIso < c.from || res.newIso > c.to)) {
        carried.push({ from: res.newIso, to: res.newIso, dates: [res.newIso], price: c.price, n: null, unit: null, cut: false });
      }
    });
    if (carried.length) {
      it.ch = it.ch.concat(carried).sort(cmpFrom);
    }
  }
  return res;
}

/** Tanggal jatuh tempo (ms) pertama yang belum lunas di bulan m tahun y (fallback: jatuh tempo pertama bulan m, lalu tgl 15). */
function rkFirstOccInMonth(it, y, m) {
  var yr = +(y || (typeof S !== 'undefined' && S ? S.year : 2026));
  var mm = Math.max(0, Math.min(11, parseInt(m, 10) || 0));
  var paidMap = (typeof S !== 'undefined' && S && S.paid) || {};
  var skipMap = (typeof S !== 'undefined' && S && S.skip) || {};
  if (it) {
    var inM = occ(it, yr).filter(function (t) { return new Date(t).getUTCMonth() === mm; });
    var unpaid = inM.filter(function (t) { var k = it.id + '|' + isoD(t); return !paidMap[k] && !skipMap[k]; });
    if (unpaid.length) return unpaid[0];
    if (inM.length) return inM[0];
  }
  return Date.UTC(yr, mm, 15);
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
 * Bila fromIso diberikan dan item punya jadwal sebelum fromIso, jadwal sebelumnya tetap utuh.
 */
function applyCycleChange(it, n, unit, fromIso) {
  if (!it) return;
  var eff = effectiveCycle(it);
  var nu = unit || 'bulan';
  var nn = nu === 'sekali' ? 1 : Math.min(1000, Math.max(1, parseInt(n, 10) || 1));
  if (fromIso && /^\d{4}-\d{2}-\d{2}$/.test(String(fromIso))) {
    var fIso = String(fromIso).slice(0, 10);
    var fYear = parseInt(fIso.slice(0, 4), 10) || 2026;
    var fMs = Date.parse(fIso + 'T00:00:00Z');
    var allOccsY = occ(it, fYear);
    var hasBefore = allOccsY.some(function (t) { return t < fMs; });
    if (hasBefore) {
      var firstOnOrAfter = allOccsY.filter(function (t) { return t >= fMs; })[0];
      var ancIso = firstOnOrAfter ? isoD(firstOnOrAfter) : fIso;
      if ((it.unit === 'sekali' || eff.unit === 'sekali') && nu !== 'sekali' && +it.cnt === 1) it.cnt = 0;
      var keptCh = [];
      (it.ch || []).forEach(function (c) {
        if (!c) return;
        if (c.mv || c.dates) { keptCh.push(c); return; }
        if ((c.n || c.unit || c.anchor || c.cut) && segStart(c) >= fIso) {
          if (c.price != null && +c.price > 0) {
            var nf0 = segStart(c);
            keptCh.push({ from: nf0, to: c.to && c.to >= nf0 ? c.to : '', price: +c.price, n: null, unit: null, cut: false });
          }
          return;
        }
        keptCh.push(c);
      });
      keptCh.push({ from: fIso, anchor: ancIso, to: '', price: null, n: nn, unit: nu, cut: false });
      it.ch = keptCh.sort(cmpFrom);
      return;
    }
  }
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

/** Daftar tanggal ISO tagihan aktif belum lunas/dilewati mulai smEff() di tahun y. */
function rkEligibleBillDates(it, y) {
  if (!it) return [];
  var yr = +(y || (typeof S !== 'undefined' && S ? S.year : 2026));
  var st = typeof S !== 'undefined' && S ? S : null;
  var paidMap = (st && st.paid) || {};
  var skipMap = (st && st.skip) || {};
  var sm = st && typeof smEff === 'function' ? smEff() : 0;
  var fromMs = Date.UTC(yr, sm, 1);
  var out = [];
  occ(it, yr).forEach(function (t) {
    if (t < fromMs) return;
    var ds = isoD(t);
    var key = it.id + '|' + ds;
    if (!paidMap[key] && !skipMap[key]) out.push(ds);
  });
  return out;
}

/** Daftar bulan (0-11) yang masih punya tagihan aktif belum lunas/dilewati mulai smEff() di tahun y. */
function rkEligibleBillMonths(it, y) {
  var seen = {}, months = [];
  rkEligibleBillDates(it, y).forEach(function (ds) {
    var m = +ds.slice(5, 7) - 1;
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
  var unpaidDates = rkEligibleBillDates(it, yr);
  var paidCnt = 0;
  allOccs.forEach(function (t) {
    if (paidMap[it.id + '|' + isoD(t)]) paidCnt++;
  });
  if (!unpaidDates.length) {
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
      : (it.unit === 'tahun' || unpaidDates.length < 2)
        ? { allowed: false, reason: it.unit === 'bulan' || it.unit === 'tahun' ? 'Butuh min. 2 bulan tagihan aktif' : 'Butuh min. 2 jadwal tagihan aktif' }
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
