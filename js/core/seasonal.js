(function (root) {
  'use strict';

  var RK_SEASONAL_IDS = ['new-year', 'imlek', 'ramadan', 'idul-fitri', 'waisak', 'idul-adha', 'kemerdekaan', 'natal'];
  var RK_SEASONAL_PREF_KEY = 'rk_seasonal_enabled_v1';
  var DAY_MS = 86400000;
  var _previewId = null;

  var RK_SEASONAL_DATES = {
    2025: { imlek: '2025-01-29', ramadan: [['2025-03-01', '2025-03-28']], idulFitri: ['2025-03-31'], waisak: '2025-05-12', idulAdha: ['2025-06-06'] },
    2026: { imlek: '2026-02-17', ramadan: [['2026-02-19', '2026-03-18']], idulFitri: ['2026-03-21'], waisak: '2026-05-31', idulAdha: ['2026-05-27'] },
    2027: { imlek: '2027-02-06', ramadan: [['2027-02-08', '2027-03-07']], idulFitri: ['2027-03-10'], waisak: '2027-05-20', idulAdha: ['2027-05-17'] },
    2028: { imlek: '2028-01-26', ramadan: [['2028-01-28', '2028-02-24']], idulFitri: ['2028-02-27'], waisak: '2028-05-09', idulAdha: ['2028-05-05'] },
    2029: { imlek: '2029-02-13', ramadan: [['2029-01-16', '2029-02-11']], idulFitri: ['2029-02-14'], waisak: '2029-05-27', idulAdha: ['2029-04-24'] },
    2030: { imlek: '2030-02-03', ramadan: [['2030-01-05', '2030-02-01'], ['2030-12-26', '2031-01-21']], idulFitri: ['2030-02-04'], waisak: '2030-05-16', idulAdha: ['2030-04-13'] },
    2031: { imlek: '2031-01-23', ramadan: [['2030-12-26', '2031-01-21'], ['2031-12-16', '2032-01-11']], idulFitri: ['2031-01-24'], waisak: '2031-06-04', idulAdha: ['2031-04-02'] },
    2032: { imlek: '2032-02-11', ramadan: [['2031-12-16', '2032-01-11'], ['2032-12-04', '2032-12-31']], idulFitri: ['2032-01-14'], waisak: '2032-05-23', idulAdha: ['2032-03-22'] },
    2033: { imlek: '2033-01-31', ramadan: [['2033-11-23', '2033-12-20']], idulFitri: ['2033-01-03', '2033-12-23'], waisak: '2033-05-13', idulAdha: ['2033-03-12'] },
    2034: { imlek: '2034-02-19', ramadan: [['2034-11-12', '2034-12-09']], idulFitri: ['2034-12-12'], waisak: '2034-06-01', idulAdha: ['2034-03-01'] },
    2035: { imlek: '2035-02-08', ramadan: [['2035-11-01', '2035-11-28']], idulFitri: ['2035-12-01'], waisak: '2035-05-22', idulAdha: ['2035-02-19'] }
  };

  function toLocalDayMs(dt) {
    return Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate());
  }

  function parseIsoDayMs(iso) {
    var parts = String(iso || '').split('-');
    if (parts.length !== 3) return NaN;
    return Date.UTC(+parts[0], +parts[1] - 1, +parts[2]);
  }

  function inDayRange(dayMs, iso, before, after) {
    var base = parseIsoDayMs(iso);
    if (!Number.isFinite(base)) return false;
    return dayMs >= base - before * DAY_MS && dayMs <= base + after * DAY_MS;
  }

  function inAnyDayRange(dayMs, list, before, after) {
    if (!Array.isArray(list)) return false;
    for (var i = 0; i < list.length; i++) {
      if (inDayRange(dayMs, list[i], before, after)) return true;
    }
    return false;
  }

  function inIsoWindow(dayMs, startIso, endIso) {
    var s = parseIsoDayMs(startIso);
    var e = parseIsoDayMs(endIso);
    return Number.isFinite(s) && Number.isFinite(e) && dayMs >= s && dayMs <= e;
  }

  function readCalParts(fmt, dayMs) {
    var d = new Date(dayMs);
    var out = {};
    var parts = fmt.formatToParts(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 0, 0));
    for (var i = 0; i < parts.length; i++) out[parts[i].type] = parts[i].value;
    return { m: Number(out.month), d: Number(out.day) };
  }

  function hasCalDateInWindow(fmt, dayMs, targetM, targetD, before, after) {
    for (var off = -after; off <= before; off++) {
      var p = readCalParts(fmt, dayMs + off * DAY_MS);
      if (p.m === targetM && p.d === targetD) return true;
    }
    return false;
  }

  function resolveFixedSolar(dt) {
    var m = dt.getMonth() + 1;
    var day = dt.getDate();
    if (m === 8 && day >= 14 && day <= 18) return 'kemerdekaan';
    if (m === 12 && day >= 20 && day <= 26) return 'natal';
    if ((m === 12 && day === 31) || (m === 1 && day <= 3)) return 'new-year';
    return null;
  }

  function resolveFromTable(dayMs, year) {
    var rows = [RK_SEASONAL_DATES[year - 1], RK_SEASONAL_DATES[year], RK_SEASONAL_DATES[year + 1]].filter(Boolean);
    if (!rows.length) return undefined;
    var i;
    for (i = 0; i < rows.length; i++) if (inAnyDayRange(dayMs, rows[i].idulFitri, 2, 5)) return 'idul-fitri';
    for (i = 0; i < rows.length; i++) if (inAnyDayRange(dayMs, rows[i].idulAdha, 2, 2)) return 'idul-adha';
    for (i = 0; i < rows.length; i++) if (inDayRange(dayMs, rows[i].imlek, 3, 2)) return 'imlek';
    for (i = 0; i < rows.length; i++) if (inDayRange(dayMs, rows[i].waisak, 2, 1)) return 'waisak';
    return null;
  }

  function resolveRamadanFromTable(dayMs, year) {
    var rows = [RK_SEASONAL_DATES[year - 1], RK_SEASONAL_DATES[year], RK_SEASONAL_DATES[year + 1]].filter(Boolean);
    for (var i = 0; i < rows.length; i++) {
      var ranges = rows[i].ramadan || [];
      for (var j = 0; j < ranges.length; j++) {
        if (inIsoWindow(dayMs, ranges[j][0], ranges[j][1])) return 'ramadan';
      }
    }
    return null;
  }

  function resolveFromIntl(dayMs) {
    if (typeof Intl === 'undefined' || typeof Intl.DateTimeFormat !== 'function') return { holiday: null, ramadan: false };
    try {
      var fmtI = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { year: 'numeric', month: 'numeric', day: 'numeric' });
      var fmtC = new Intl.DateTimeFormat('en-u-ca-chinese', { year: 'numeric', month: 'numeric', day: 'numeric' });
      if (hasCalDateInWindow(fmtI, dayMs, 10, 1, 2, 5)) return { holiday: 'idul-fitri', ramadan: false };
      if (hasCalDateInWindow(fmtI, dayMs, 12, 10, 2, 2)) return { holiday: 'idul-adha', ramadan: false };
      if (hasCalDateInWindow(fmtC, dayMs, 1, 1, 3, 2)) return { holiday: 'imlek', ramadan: false };
      if (hasCalDateInWindow(fmtC, dayMs, 4, 15, 2, 1)) return { holiday: 'waisak', ramadan: false };
      var ip = readCalParts(fmtI, dayMs);
      return { holiday: null, ramadan: ip.m === 9 };
    } catch (_) {
      /* Ignore Intl calendar errors in stripped runtimes. */
      return { holiday: null, ramadan: false };
    }
  }

  function isValidSeasonalId(id) {
    return typeof id === 'string' && RK_SEASONAL_IDS.indexOf(id) >= 0;
  }

  function rkGetSeasonalPreview() {
    if (_previewId && isValidSeasonalId(_previewId)) return _previewId;
    if (typeof location !== 'undefined' && location.search) {
      var m = String(location.search).match(/[?&]seasonal=([^&#]+)/i);
      if (m && m[1]) {
        var q = decodeURIComponent(m[1]).toLowerCase();
        if (isValidSeasonalId(q)) return q;
      }
    }
    return null;
  }

  function rkSetSeasonalPreview(id) {
    _previewId = (id && isValidSeasonalId(String(id).toLowerCase())) ? String(id).toLowerCase() : null;
    if (root && typeof root.rkSyncSeasonalAmbiance === 'function') root.rkSyncSeasonalAmbiance();
    return _previewId;
  }

  function rkResolveSeasonalTheme(dateObj) {
    if (dateObj === undefined) {
      var pv = rkGetSeasonalPreview();
      if (pv) return pv;
    }
    var dt = (dateObj && typeof dateObj.getFullYear === 'function') ? dateObj : new Date();
    var dayMs = toLocalDayMs(dt);
    var year = dt.getFullYear();
    var hasTable = year >= 2025 && year <= 2035;
    var lunar = hasTable ? resolveFromTable(dayMs, year) : null;
    if (lunar) return lunar;
    var intlRes = hasTable ? null : resolveFromIntl(dayMs);
    if (intlRes && intlRes.holiday) return intlRes.holiday;
    var solar = resolveFixedSolar(dt);
    if (solar) return solar;
    if (hasTable) return resolveRamadanFromTable(dayMs, year);
    return (intlRes && intlRes.ramadan) ? 'ramadan' : null;
  }

  function snowflakeSvg(sz, col) {
    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="' + col + '" stroke-width="1.6" stroke-linecap="round">' +
      '<line x1="12" y1="2" x2="12" y2="22"/><line x1="3.3" y1="7" x2="20.7" y2="17"/><line x1="20.7" y1="7" x2="3.3" y2="17"/>' +
      '<path d="M9.5 4.5 L12 7 L14.5 4.5 M9.5 19.5 L12 17 L14.5 19.5 M4.5 10.5 L7.5 10 L6.5 6.8 M19.5 13.5 L16.5 14 L17.5 17.2 M17.5 6.8 L16.5 10 L19.5 10.5 M6.5 17.2 L7.5 14 L4.5 13.5" stroke-width="1.2"/>' +
      '</svg>';
  }

  function star4Svg(sz, col) {
    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="' + col + '"><path d="M12 1 L14.2 9.8 L23 12 L14.2 14.2 L12 23 L9.8 14.2 L1 12 L9.8 9.8 Z"/></svg>';
  }

  function ornNatal() {
    var pine = 'var(--s-pine)';
    var gold = 'var(--s-gold)';
    var red = 'var(--s-red)';
    var snow = 'var(--s-snow)';
    return '<svg class="rk-s-ornament pos-tr" width="158" height="85" viewBox="0 0 220 118" fill="none">' +
      '<path d="M84 -2 C122 24, 166 26, 224 14" stroke="' + pine + '" stroke-width="2.4" stroke-linecap="round" opacity="0.58"/>' +
      '<g stroke="' + pine + '" stroke-width="1.4" stroke-linecap="round" opacity="0.46">' +
      '<path d="M110 10 L102 22 M110 10 L114 24 M128 16 L120 30 M128 16 L133 31 M148 18 L142 33 M148 18 L156 32 M168 18 L162 34 M168 18 L178 33 M190 16 L186 32 M190 16 L202 30"/>' +
      '<path d="M138 17 L130 6 M158 18 L152 5 M178 17 L176 4 M200 15 L202 3"/>' +
      '</g>' +
      '<circle cx="136" cy="19" r="3" fill="' + red + '" opacity="0.72"/>' +
      '<circle cx="143" cy="24" r="2.2" fill="' + red + '" opacity="0.62"/>' +
      '<circle cx="176" cy="20" r="2.8" fill="' + red + '" opacity="0.68"/>' +
      '<path d="M196 42 L198.6 50.4 L207 53 L198.6 55.6 L196 64 L193.4 55.6 L185 53 L193.4 50.4 Z" fill="' + gold + '" opacity="0.78"/>' +
      '<path d="M118 28 L119.5 32.5 L124 34 L119.5 35.5 L118 40 L116.5 35.5 L112 34 L116.5 32.5 Z" fill="' + snow + '" opacity="0.72"/>' +
      '</svg>' +
      '<svg class="rk-s-ornament pos-tr anim-sway" style="right:30px;top:0" width="34" height="70" viewBox="0 0 42 86" fill="none">' +
      '<line x1="21" y1="0" x2="21" y2="34" stroke="' + gold + '" stroke-width="1.4" opacity="0.68"/>' +
      '<rect x="16" y="32" width="10" height="5" rx="1.5" fill="' + gold + '" opacity="0.82"/>' +
      '<circle cx="21" cy="52" r="15" fill="' + gold + '" fill-opacity="0.22" stroke="' + gold + '" stroke-width="1.4"/>' +
      '<path d="M11 49 Q21 57 31 49 M12 56 Q21 63 30 56" stroke="' + red + '" stroke-width="1.2" opacity="0.62"/>' +
      '<circle cx="16" cy="46" r="2.2" fill="' + snow + '" opacity="0.72"/>' +
      '</svg>';
  }

  function partNatal() {
    var col = 'var(--s-snow)';
    var gold = 'var(--s-gold)';
    var flakes = [[10,8.2,-0.8,16,15,0.72,180],[28,10.4,-3.5,-14,12,0.54,-140],[48,8.8,-1.9,12,16,0.62,200],[66,9.6,-4.6,-18,13,0.66,-180],[82,7.6,-2.2,10,17,0.74,160],[92,10.0,-5.8,-12,11,0.52,-160]];
    var dots = [[18,6.8,-1.2,10,5,0.45,col],[38,7.9,-4.1,-9,6,0.42,col],[58,7.1,-0.4,14,5,0.46,gold],[74,8.4,-2.8,-11,7,0.44,col],[88,6.4,-3.3,8,4,0.48,gold]];
    return flakes.map(function (s) {
      return '<span class="rk-p anim-fall" style="left:' + s[0] + '%;top:-6px;--dur:' + s[1] + 's;--delay:' + s[2] + 's;--dx:' + s[3] + 'px;--rot:' + s[6] + 'deg;--p-op:' + (s[5] * 0.78) + '">' + snowflakeSvg(s[4], col) + '</span>';
    }).join('') + dots.map(function (d) {
      return '<span class="rk-p anim-fall" style="left:' + d[0] + '%;top:0;width:' + d[4] + 'px;height:' + d[4] + 'px;border-radius:50%;background:' + d[6] + ';--dur:' + d[1] + 's;--delay:' + d[2] + 's;--dx:' + d[3] + 'px;--p-op:' + d[5] + '"></span>';
    }).join('');
  }

  function ornNewYear() {
    var gold = 'var(--s-gold)';
    var blue = 'var(--accent)';
    return '<svg class="rk-s-ornament pos-tr anim-burst" width="96" height="96" viewBox="0 0 120 120" style="--dur:4.2s;--p-op:0.8">' +
      '<g stroke="' + gold + '" stroke-width="1.8" stroke-linecap="round">' +
      '<line x1="60" y1="14" x2="60" y2="30"/><line x1="60" y1="90" x2="60" y2="106"/>' +
      '<line x1="14" y1="60" x2="30" y2="60"/><line x1="90" y1="60" x2="106" y2="60"/>' +
      '<line x1="27" y1="27" x2="38" y2="38"/><line x1="82" y1="82" x2="93" y2="93"/>' +
      '<line x1="93" y1="27" x2="82" y2="38"/><line x1="38" y1="82" x2="27" y2="93"/>' +
      '</g><circle cx="60" cy="60" r="3" fill="' + blue + '"/></svg>' +
      '<svg class="rk-s-ornament pos-tr anim-burst" width="60" height="60" viewBox="0 0 120 120" style="right:72px;top:14px;--dur:3.4s;--delay:-1.5s;--p-op:0.65">' +
      '<g stroke="' + blue + '" stroke-width="2" stroke-linecap="round">' +
      '<line x1="60" y1="20" x2="60" y2="36"/><line x1="60" y1="84" x2="60" y2="100"/>' +
      '<line x1="20" y1="60" x2="36" y2="60"/><line x1="84" y1="60" x2="100" y2="60"/>' +
      '<line x1="32" y1="32" x2="43" y2="43"/><line x1="77" y1="77" x2="88" y2="88"/>' +
      '<line x1="88" y1="32" x2="77" y2="43"/><line x1="43" y1="77" x2="32" y2="88"/>' +
      '</g></svg>';
  }

  function partNewYear() {
    var c1 = 'var(--s-gold)';
    var c2 = 'var(--accent)';
    var specs = [[14,18,2.8,-0.4,5,c1],[28,36,3.4,-1.2,4,c2],[46,16,3.1,-0.8,5,c1],[64,44,2.6,-1.9,4,c2],[78,22,3.6,-0.2,6,c1],[88,58,2.9,-1.4,4,c2],[54,66,3.5,-2.1,5,c1],[22,62,3.2,-1.0,4,c2]];
    return specs.map(function (s) {
      return '<span class="rk-p anim-twinkle" style="left:' + s[0] + '%;top:' + s[1] + '%;width:' + s[4] + 'px;height:' + s[4] + 'px;border-radius:50%;background:' + s[5] + ';--dur:' + s[2] + 's;--delay:' + s[3] + 's;--p-op:0.65"></span>';
    }).join('');
  }

  function ornImlek() {
    var red = 'var(--s-red)';
    var gold = 'var(--s-gold)';
    return '<svg class="rk-s-ornament pos-tr anim-sway" style="right:16px;top:0" width="48" height="70" viewBox="0 0 60 88">' +
      '<line x1="30" y1="0" x2="30" y2="16" stroke="' + gold + '" stroke-width="2"/>' +
      '<rect x="20" y="15" width="20" height="5" rx="2" fill="' + gold + '"/>' +
      '<ellipse cx="30" cy="38" rx="18" ry="19" fill="' + red + '" fill-opacity="0.68" stroke="' + gold + '" stroke-width="1.3"/>' +
      '<path d="M30 19 C22 28,22 48,30 57 M30 19 C38 28,38 48,30 57" fill="none" stroke="' + gold + '" stroke-width="1"/>' +
      '<rect x="21" y="56" width="18" height="4.5" rx="2" fill="' + gold + '"/>' +
      '<line x1="30" y1="61" x2="30" y2="80" stroke="' + gold + '" stroke-width="2"/></svg>' +
      '<svg class="rk-s-ornament pos-tr anim-sway" style="right:66px;top:0;animation-delay:-1.8s" width="34" height="50" viewBox="0 0 60 88" opacity="0.82">' +
      '<line x1="30" y1="0" x2="30" y2="20" stroke="' + gold + '" stroke-width="2"/>' +
      '<ellipse cx="30" cy="40" rx="16" ry="16" fill="' + red + '" fill-opacity="0.58" stroke="' + gold + '" stroke-width="1.3"/>' +
      '<line x1="30" y1="56" x2="30" y2="74" stroke="' + gold + '" stroke-width="2"/></svg>';
  }

  function partImlek() {
    var gold = 'var(--s-gold)';
    var red = 'var(--s-red)';
    var specs = [[18,7.8,-0.6,18,8,gold],[38,8.8,-2.2,-14,7,red],[58,7.2,-1.1,16,8,gold],[74,8.4,-3.4,-16,6,red],[86,9.2,-0.2,12,7,gold],[48,7.6,-4.0,-10,7,red],[28,8.5,-2.9,14,6,gold]];
    return specs.map(function (s) {
      return '<span class="rk-p anim-fall" style="left:' + s[0] + '%;top:0;width:' + s[4] + 'px;height:' + (s[4] * 1.45) + 'px;border-radius:50% 0 50% 0;background:' + s[5] + ';--dur:' + s[1] + 's;--delay:' + s[2] + 's;--dx:' + s[3] + 'px;--rot:220deg;--p-op:0.56"></span>';
    }).join('');
  }

  function ornRamadan() {
    var em = 'var(--s-em)';
    var gold = 'var(--s-gold)';
    return '<svg class="rk-s-ornament pos-tr" style="top:0;right:0" width="146" height="73" viewBox="0 0 180 90" fill="none">' +
      '<g transform="translate(34 10)">' +
      '<path d="M26 2 A22 22 0 1 0 42 40 A17 17 0 1 1 26 2 Z" fill="' + gold + '" fill-opacity="0.26" stroke="' + gold + '" stroke-width="1.3"/>' +
      '<path d="M35 12 L36.3 15.7 L40 17 L36.3 18.3 L35 22 L33.7 18.3 L30 17 L33.7 15.7 Z" fill="' + em + '" opacity="0.86"/>' +
      '</g>' +
      '<g class="anim-sway" style="transform-origin:132px 0px">' +
      '<line x1="132" y1="0" x2="132" y2="16" stroke="' + gold + '" stroke-width="1.4" opacity="0.72"/>' +
      '<path d="M126 20 L132 13 L138 20 Z" fill="' + em + '" fill-opacity="0.32" stroke="' + gold + '" stroke-width="1.1"/>' +
      '<path d="M122 21 H142 L146 42 L138 58 H126 L118 42 Z" fill="' + gold + '" fill-opacity="0.16" stroke="' + gold + '" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<ellipse cx="132" cy="40" rx="4.2" ry="6" fill="' + gold + '" opacity="0.62"/>' +
      '<path d="M125 58 L132 65 L139 58" stroke="' + gold + '" stroke-width="1.2" fill="none"/>' +
      '<circle cx="132" cy="69" r="2" fill="' + em + '" opacity="0.76"/>' +
      '</g>' +
      '<g class="anim-sway" style="transform-origin:162px 0px;animation-delay:-1.9s">' +
      '<line x1="162" y1="0" x2="162" y2="28" stroke="' + em + '" stroke-width="1.1" opacity="0.62"/>' +
      '<path d="M162 28 L164.2 33.8 L170 36 L164.2 38.2 L162 44 L159.8 38.2 L154 36 L159.8 33.8 Z" fill="' + gold + '" opacity="0.78"/>' +
      '</g>' +
      '</svg>';
  }

  function partRamadan() {
    var g = 'var(--s-gold)';
    var em = 'var(--s-em)';
    var stars = [[14,22,3.6,-0.4,10,g],[34,14,4.2,-1.9,8,em],[54,24,3.4,-2.8,9,g],[68,14,4.0,-1.1,7,em]];
    var motes = [[24,8.6,-0.8,8,3,g],[48,9.8,-3.1,-8,3,em],[72,8.8,-1.7,7,3,g]];
    return stars.map(function (s) {
      return '<span class="rk-p anim-twinkle" style="left:' + s[0] + '%;top:' + s[1] + '%;--dur:' + s[2] + 's;--delay:' + s[3] + 's;--p-op:0.56">' + star4Svg(s[4], s[5]) + '</span>';
    }).join('') + motes.map(function (m) {
      return '<span class="rk-p anim-rise" style="left:' + m[0] + '%;bottom:18px;width:' + m[4] + 'px;height:' + m[4] + 'px;border-radius:50%;background:' + m[5] + ';--dur:' + m[1] + 's;--delay:' + m[2] + 's;--dx:' + m[3] + 'px;--p-op:0.38"></span>';
    }).join('');
  }

  function ornIdulFitri() {
    var g = 'var(--s-gold)';
    var em = 'var(--s-em)';
    return '<svg class="rk-s-ornament pos-tr anim-sway" style="right:10px;top:0" width="96" height="96" viewBox="0 0 120 120">' +
      '<line x1="68" y1="0" x2="68" y2="26" stroke="' + g + '" stroke-width="1.6"/>' +
      '<polygon points="68,26 94,52 68,78 42,52" fill="' + em + '" fill-opacity="0.2" stroke="' + g + '" stroke-width="1.5"/>' +
      '<line x1="55" y1="39" x2="81" y2="65" stroke="' + g + '" stroke-width="1"/>' +
      '<line x1="81" y1="39" x2="55" y2="65" stroke="' + g + '" stroke-width="1"/>' +
      '<path d="M58 78 L52 98 M78 78 L84 98" stroke="' + g + '" stroke-width="1.4" stroke-linecap="round"/>' +
      '<line x1="28" y1="0" x2="28" y2="16" stroke="' + g + '" stroke-width="1.3"/>' +
      '<polygon points="28,16 42,30 28,44 14,30" fill="' + g + '" fill-opacity="0.18" stroke="' + em + '" stroke-width="1.2"/></svg>';
  }

  function partIdulFitri() {
    var c1 = 'var(--s-gold)';
    var c2 = 'var(--s-em)';
    var specs = [[12,24,3.1,-0.5,5,c1],[30,48,3.6,-1.4,4,c2],[52,18,2.9,-2.0,5,c1],[70,62,3.3,-0.9,4,c2],[86,36,3.8,-1.7,5,c1],[44,70,3.2,-2.6,4,c1]];
    return specs.map(function (s) {
      return '<span class="rk-p anim-twinkle" style="left:' + s[0] + '%;top:' + s[1] + '%;width:' + s[4] + 'px;height:' + s[4] + 'px;transform:rotate(45deg);background:' + s[5] + ';--dur:' + s[2] + 's;--delay:' + s[3] + 's;--p-op:0.6"></span>';
    }).join('');
  }

  function ornWaisak() {
    var pink = 'var(--s-lotus)';
    var gold = 'var(--s-gold)';
    return '<svg class="rk-s-ornament pos-tr" style="top:0;right:0" width="148" height="79" viewBox="0 0 180 96" fill="none">' +
      '<circle cx="180" cy="0" r="82" stroke="' + gold + '" stroke-width="1" stroke-dasharray="3 4" opacity="0.34"/>' +
      '<circle cx="180" cy="0" r="64" stroke="' + pink + '" stroke-width="1" opacity="0.28"/>' +
      '<g transform="translate(180 0)">' +
      '<path d="M0 0 C-26 6,-50 2,-68 -2 C-52 16,-28 20,0 0 Z" transform="rotate(-12)" fill="' + pink + '" fill-opacity="0.16" stroke="' + gold + '" stroke-width="1.1"/>' +
      '<path d="M0 0 C-28 10,-52 6,-72 0 C-54 20,-28 24,0 0 Z" transform="rotate(-30)" fill="' + pink + '" fill-opacity="0.2" stroke="' + gold + '" stroke-width="1.1"/>' +
      '<path d="M0 0 C-30 12,-56 6,-78 0 C-58 22,-30 26,0 0 Z" transform="rotate(-48)" fill="' + pink + '" fill-opacity="0.24" stroke="' + gold + '" stroke-width="1.2"/>' +
      '<path d="M0 0 C-28 10,-52 6,-72 0 C-54 20,-28 24,0 0 Z" transform="rotate(-66)" fill="' + pink + '" fill-opacity="0.2" stroke="' + gold + '" stroke-width="1.1"/>' +
      '<path d="M0 0 C-26 6,-50 2,-68 -2 C-52 16,-28 20,0 0 Z" transform="rotate(-82)" fill="' + pink + '" fill-opacity="0.15" stroke="' + gold + '" stroke-width="1.1"/>' +
      '<circle cx="0" cy="0" r="22" fill="' + gold + '" fill-opacity="0.30"/>' +
      '<circle cx="0" cy="0" r="10" fill="' + gold + '" fill-opacity="0.52"/>' +
      '</g>' +
      '<path d="M88 22 L89.5 26.2 L93.7 27.7 L89.5 29.2 L88 33.4 L86.5 29.2 L82.3 27.7 L86.5 26.2 Z" fill="' + gold + '" opacity="0.72"/>' +
      '<path d="M116 66 L117.2 69.2 L120.4 70.4 L117.2 71.6 L116 74.8 L114.8 71.6 L111.6 70.4 L114.8 69.2 Z" fill="' + pink + '" opacity="0.62"/>' +
      '</svg>';
  }

  function partWaisak() {
    var col = 'var(--s-gold)';
    var specs = [[18,8.4,-0.6,-6,4],[36,9.6,-2.8,7,3.5],[54,8.8,-1.4,-8,4.5],[70,7.9,-3.9,6,3.5],[84,9.2,-2.1,-5,4]];
    return specs.map(function (s) {
      return '<span class="rk-p anim-rise" style="left:' + s[0] + '%;bottom:18px;width:' + s[4] + 'px;height:' + s[4] + 'px;border-radius:50%;background:' + col + ';--dur:' + s[1] + 's;--delay:' + s[2] + 's;--dx:' + s[3] + 'px;--p-op:0.42"></span>';
    }).join('');
  }

  function ornIdulAdha() {
    var teal = 'var(--s-teal)';
    var gold = 'var(--s-gold)';
    return '<svg class="rk-s-ornament pos-tr" style="top:0;right:0" width="158" height="74" viewBox="0 0 196 92" fill="none">' +
      '<path d="M196 0 L92 0 A104 104 0 0 0 196 90 Z" fill="' + teal + '" fill-opacity="0.07"/>' +
      '<circle cx="196" cy="0" r="96" stroke="' + gold + '" stroke-width="1.1" stroke-dasharray="3 4" opacity="0.34"/>' +
      '<circle cx="196" cy="0" r="78" stroke="' + teal + '" stroke-width="1" opacity="0.3"/>' +
      '<g transform="translate(154 12)">' +
      '<path d="M12 0 A11 11 0 1 0 20 18 A8.5 8.5 0 1 1 12 0 Z" fill="' + gold + '" fill-opacity="0.38" stroke="' + gold + '" stroke-width="0.9"/>' +
      '<path d="M21 5 L22 7.8 L24.8 8.8 L22 9.8 L21 12.6 L20 9.8 L17.2 8.8 L20 7.8 Z" fill="' + teal + '" opacity="0.86"/>' +
      '</g>' +
      '<path d="M98 76 Q146 66 196 76" stroke="' + teal + '" stroke-width="1.3" stroke-linecap="round" opacity="0.52"/>' +
      '<g transform="translate(114 34)">' +
      '<path d="M40 20 C44 19, 46 23, 44 27" stroke="' + gold + '" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
      '<path d="M18 14 C20 9, 27 9, 29 12 C34 10, 41 13, 42 19 C44 23, 42 29, 36 30 C33 32, 26 32, 22 30 C16 30, 12 26, 13 21 C12 17, 14 14, 18 14 Z" fill="' + teal + '" fill-opacity="0.26" stroke="' + teal + '" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M15 20 C11 18, 7 19, 5 23 C4 25, 6 28, 9 28 C12 28, 14 26, 15 24" fill="' + gold + '" fill-opacity="0.28" stroke="' + gold + '" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M14 18 C12 13, 15 9, 19 10" stroke="' + gold + '" stroke-width="1.4" stroke-linecap="round" fill="none"/>' +
      '<path d="M12 20 C9 21, 8 24, 9 26" stroke="' + teal + '" stroke-width="1.2" stroke-linecap="round" fill="none"/>' +
      '<line x1="20" y1="30" x2="19" y2="39" stroke="' + teal + '" stroke-width="1.6" stroke-linecap="round"/>' +
      '<line x1="25" y1="31" x2="25" y2="38" stroke="' + teal + '" stroke-width="1.4" stroke-linecap="round" opacity="0.72"/>' +
      '<line x1="34" y1="30" x2="34" y2="39" stroke="' + teal + '" stroke-width="1.6" stroke-linecap="round"/>' +
      '<line x1="39" y1="29" x2="40" y2="38" stroke="' + teal + '" stroke-width="1.4" stroke-linecap="round" opacity="0.72"/>' +
      '</g>' +
      '<path d="M108 18 L109.2 21.2 L112.4 22.4 L109.2 23.6 L108 26.8 L106.8 23.6 L103.6 22.4 L106.8 21.2 Z" fill="' + gold + '" opacity="0.72"/>' +
      '</svg>';
  }

  function partIdulAdha() {
    var gold = 'var(--s-gold)';
    var teal = 'var(--s-teal)';
    var stars = [[14,22,3.4,-0.5,9,gold],[32,16,3.9,-1.8,8,teal],[50,24,3.5,-2.6,9,gold],[68,14,4.1,-1.1,7,gold],[24,34,4.2,-3.0,7,teal]];
    return stars.map(function (s) {
      return '<span class="rk-p anim-twinkle" style="left:' + s[0] + '%;top:' + s[1] + '%;--dur:' + s[2] + 's;--delay:' + s[3] + 's;--p-op:0.56">' + star4Svg(s[4], s[5]) + '</span>';
    }).join('');
  }

  function ornKemerdekaan() {
    var red = 'var(--s-red)';
    var gold = 'var(--s-gold)';
    var white = 'var(--s-ribbon-w)';
    var edge = 'var(--s-ribbon-edge)';
    return '<svg class="rk-s-ornament pos-tr" style="top:0;right:0" width="170" height="71" viewBox="0 0 220 92" fill="none">' +
      '<path d="M62 0 C112 34, 162 20, 220 44 L220 62 C160 38, 106 50, 44 0 Z" fill="' + red + '" fill-opacity="0.28"/>' +
      '<path d="M44 0 C106 50, 160 38, 220 62 L220 76 C158 52, 98 64, 30 0 Z" fill="' + white + '" fill-opacity="0.8" stroke="' + edge + '" stroke-width="0.9"/>' +
      '<path d="M30 0 C98 64, 158 52, 220 76" stroke="' + gold + '" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>' +
      '<path d="M168 12 L170.2 17.8 L176 20 L170.2 22.2 L168 28 L165.8 22.2 L160 20 L165.8 17.8 Z" fill="' + gold + '" opacity="0.82"/>' +
      '<path d="M198 22 L199.5 26 L203.5 27.5 L199.5 29 L198 33 L196.5 29 L192.5 27.5 L196.5 26 Z" fill="' + red + '" opacity="0.68"/>' +
      '<path d="M132 8 L133.2 11.2 L136.5 12.5 L133.2 13.8 L132 17 L130.8 13.8 L127.5 12.5 L130.8 11.2 Z" fill="' + red + '" opacity="0.58"/>' +
      '</svg>';
  }

  function partKemerdekaan() {
    var red = 'var(--s-red)';
    var gold = 'var(--s-gold)';
    var white = 'var(--s-ribbon-w)';
    var bdr = 'border:1px solid var(--s-ribbon-edge);';
    var shapes = [
      { left: 10, dur: 6.2, del: -0.4, dx: 18, rot: 280, html: '', st: 'width:9px;height:4px;border-radius:1px;background:' + red },
      { left: 22, dur: 7.4, del: -2.6, dx: -14, rot: -220, html: '', st: 'width:7px;height:7px;border-radius:1px;background:' + white + ';' + bdr },
      { left: 36, dur: 6.8, del: -1.1, dx: 16, rot: 310, html: star4Svg(10, gold), st: '' },
      { left: 48, dur: 8.0, del: -3.8, dx: -12, rot: -260, html: '', st: 'width:13px;height:3.5px;border-radius:2px;background:' + red },
      { left: 60, dur: 6.5, del: -0.8, dx: 14, rot: 240, html: '', st: 'width:6px;height:6px;border-radius:50%;background:' + gold },
      { left: 72, dur: 7.6, del: -2.1, dx: -16, rot: 290, html: '', st: 'width:11px;height:4px;border-radius:2px;background:' + white + ';' + bdr },
      { left: 84, dur: 6.3, del: -3.4, dx: 12, rot: -250, html: star4Svg(9, red), st: '' },
      { left: 92, dur: 7.8, del: -1.5, dx: -10, rot: 210, html: '', st: 'width:7px;height:7px;background:' + red + ';border-radius:1px' }
    ];
    return shapes.map(function (s) {
      return '<span class="rk-p anim-fall" style="left:' + s.left + '%;top:0;' + s.st + ';--dur:' + s.dur + 's;--delay:' + s.del + 's;--dx:' + s.dx + 'px;--rot:' + s.rot + 'deg;--p-op:0.72">' + s.html + '</span>';
    }).join('');
  }

  var RK_RENDERERS = {
    'natal': { orn: ornNatal, part: partNatal },
    'new-year': { orn: ornNewYear, part: partNewYear },
    'imlek': { orn: ornImlek, part: partImlek },
    'ramadan': { orn: ornRamadan, part: partRamadan },
    'idul-fitri': { orn: ornIdulFitri, part: partIdulFitri },
    'waisak': { orn: ornWaisak, part: partWaisak },
    'idul-adha': { orn: ornIdulAdha, part: partIdulAdha },
    'kemerdekaan': { orn: ornKemerdekaan, part: partKemerdekaan }
  };

  function rkBuildSeasonalLayerHtml(themeId, opts) {
    var entry = RK_RENDERERS[themeId];
    if (!entry) return '';
    var isDesk = Boolean(opts && opts.surface === 'desktop');
    var ornHtml = isDesk ? '' : entry.orn();
    return '<div class="rk-s-tint"></div>' + ornHtml + '<div class="rk-s-particles">' + entry.part() + '</div>';
  }

  var api = {
    RK_SEASONAL_IDS: RK_SEASONAL_IDS,
    RK_SEASONAL_DATES: RK_SEASONAL_DATES,
    RK_SEASONAL_PREF_KEY: RK_SEASONAL_PREF_KEY,
    rkResolveSeasonalTheme: rkResolveSeasonalTheme,
    rkBuildSeasonalLayerHtml: rkBuildSeasonalLayerHtml,
    rkSetSeasonalPreview: rkSetSeasonalPreview,
    rkGetSeasonalPreview: rkGetSeasonalPreview
  };
  if (root) {
    Object.keys(api).forEach(function (k) { root[k] = api[k]; });
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : null);
