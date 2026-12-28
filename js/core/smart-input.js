/**
 * Engine Smart Input (Hybrid Rule + Multinomial Naive Bayes) & Parser Struk OCR Indonesia.
 * 100% murni: tanpa DOM, tanpa fetch, tanpa localStorage.
 */

function rkNormalizeSpokenQuickText(raw) {
  var s = String(raw || '').trim();
  if (!s) return '';
  for (var i = 0; i < 4; i++) {
    s = s.replace(/(\d)\s+([.,]\d{3}\b)/g, '$1$2');
    s = s.replace(/(\d[.,])\s+(\d{3}\b)/g, '$1$2');
  }
  s = s.replace(/(\d),(\d{3})(?=\b|[.,])/g, '$1.$2');
  s = s.replace(/\brp\.?\s+(\d)/gi, 'Rp$1');
  s = s.replace(/\brp\.(\d)/gi, 'Rp$1');
  return s;
}

function rkNormalizeIndoSlang(text) {
  var s = String(text || '');
  if (!s) return '';
  return s
    .replace(/\bbayarin\s+dulu\b/gi, 'talangin')
    .replace(/\b(?:minjemin|pinjemin)\b/gi, 'pinjamin')
    .replace(/\b(?:minjem|pinjem)\b/gi, 'pinjam')
    .replace(/\bdipinjem\b/gi, 'dipinjam')
    .replace(/\b(?:pake|make)\b/gi, 'pakai')
    .replace(/\b(?:duit|duid)\b/gi, 'uang')
    .replace(/\b(?:gw|gue|aku|ane)\b/gi, 'saya')
    .replace(/\b(?:dapet|dpt)\b/gi, 'dapat')
    .replace(/\b(?:kasbon|ngutang|ngehutang|hutang)\b/gi, 'utang')
    .replace(/\bhutangnya\b/gi, 'utangnya')
    .replace(/\b(?:nalangin|talangin)\b/gi, 'talangin')
    .replace(/\b(?:balikin|ngembaliin|lunasin|ngelunasin)\b/gi, 'balikin')
    .replace(/\b(?:trus|trs)\b/gi, 'terus')
    .replace(/\bbyr\b/gi, 'bayar')
    .replace(/\bbl\b/gi, 'beli');
}

function rkSplitQuickMultiEntries(rawText) {
  var src = rkNormalizeSpokenQuickText(rawText);
  if (!src) return [];
  function stripDatesAndCycles(seg) {
    return String(seg || '')
      .replace(/\b\d{1,2}[-/]\d{1,2}[-/]\d{2,4}\b/g, ' ')
      .replace(/\b\d{4}[-/]\d{1,2}[-/]\d{1,2}\b/g, ' ')
      .replace(/(?:(?:tgl|tanggal)\.?\s*)?\b\d{1,2}\s+(?:jan|januari|feb|februari|mar|maret|apr|april|mei|jun|juni|jul|juli|agu|agt|agustus|sep|september|okt|oktober|nov|november|des|desember)(?:\s+\d{4})?\b/gi, ' ')
      .replace(/\btiap\s+(?:tgl|tanggal)\.?\s*\d{1,2}\b/gi, ' ')
      .replace(/\b(?:tgl|tanggal)\.?\s*\d{1,2}\b/gi, ' ')
      .replace(/\btiap\s+\d+\s*(?:hari|minggu|bulan|thn|tahun)\b/gi, ' ')
      .replace(/\b(?:tahun|thn)\s*(?:19|20)\d{2}\b/gi, ' ');
  }
  function segmentHasNominal(seg) {
    var cleaned = stripDatesAndCycles(seg);
    if (/(?:rp\.?\s*)?\d+(?:[.,]\d+)?\s*(?:rb|ribu|k|jt|juta|m|miliar|milyar|perak|rupiah)\b/i.test(cleaned)) return true;
    if (/\brp\.?\s*(?:\d{1,3}(?:[.,]\d{3})+|\d{3,})\b/i.test(cleaned)) return true;
    if (/\b\d{1,3}(?:\.\d{3})+\b/.test(cleaned)) return true;
    if (/\b[1-9]\d{2,}\b/.test(cleaned)) return true;
    if (/\b(?:ribu|seribu|juta|sejuta)\b/i.test(cleaned)) return true;
    return false;
  }
  function segmentHasLabel(seg) {
    var stripped = stripDatesAndCycles(seg)
      .replace(/\b(?:rp|rb|ribu|jt|juta|m|miliar|milyar|perak|rupiah|k|tiap|mulai|sekali|harian|mingguan|bulanan|tahunan|dan|sama|terus|trus|trs|lalu|kemudian|habis|abis|itu|lanjut|selanjutnya|berikutnya|selain|ditambah|tambah|serta|koma|plus)\b/gi, ' ')
      .replace(/\d+/g, ' ');
    return /[a-zA-Z]{2,}/.test(stripped);
  }
  function buildMaskedRanges(seg) {
    var ranges = [];
    var maskPatterns = [
      /\b\d{1,2}[-/]\d{1,2}[-/]\d{2,4}\b/g,
      /\b\d{4}[-/]\d{1,2}[-/]\d{1,2}\b/g,
      /(?:(?:tgl|tanggal)\.?\s*)?\b\d{1,2}\s+(?:jan|januari|feb|februari|mar|maret|apr|april|mei|jun|juni|jul|juli|agu|agt|agustus|sep|september|okt|oktober|nov|november|des|desember)(?:\s+\d{4})?\b/gi,
      /\btiap\s+(?:tgl|tanggal)\.?\s*\d{1,2}\b/gi,
      /\b(?:tgl|tanggal)\.?\s*\d{1,2}\b/gi,
      /\btiap\s+\d+\s*(?:hari|minggu|bulan|thn|tahun)\b/gi,
      /\b(?:tahun|thn)\s*(?:19|20)\d{2}\b/gi,
      /\b(?:via|pakai|pake|make|dari|lewat|menggunakan|masuk|kartu|debit|rek|rekening|bca|bri|bni|mandiri|bsi|cimb|danamon|permata|ocbc|maybank|panin|mega|jenius|jago|blu|seabank|allo|superbank|btn|ovo|gopay|dana|shopeepay|linkaja)\s+(?:(?:xpresi|platinum|gold|silver|bisnis|tabungan|gaji|jajan|utama|prioritas|tahapan|simpedes|britama|taplus|visa|mastercard|gpn)\s+)?\d{4}\b/gi
    ];
    maskPatterns.forEach(function (re) {
      re.lastIndex = 0;
      var m;
      while ((m = re.exec(seg)) !== null) {
        ranges.push([m.index, m.index + m[0].length]);
      }
    });
    return ranges;
  }
  function overlapsMask(start, end, ranges) {
    for (var ri = 0; ri < ranges.length; ri++) {
      if (start < ranges[ri][1] && end > ranges[ri][0]) return true;
    }
    return false;
  }
  function splitByStrongNominal(seg) {
    var s = String(seg || '').trim();
    if (!s) return [];
    var masked = buildMaskedRanges(s);
    var strongRe = /(?:rp\.?\s*(?:\d{1,3}(?:\.\d{3})+|\d{3,})|\b\d+(?:[.,]\d+)?\s*(?:rb|ribu|k|jt|juta|m|miliar|milyar|perak|rupiah)\b|\b\d{1,3}(?:\.\d{3})+\b|\b[1-9]\d{3,}\b)/gi;
    var matches = [];
    var m;
    while ((m = strongRe.exec(s)) !== null) {
      if (!overlapsMask(m.index, m.index + m[0].length, masked)) {
        matches.push({ start: m.index, end: m.index + m[0].length });
      }
    }
    if (matches.length <= 1) return [s];
    var parts = [];
    var cursor = 0;
    var bankPat = '(?:bca|bri|bni|mandiri|bsi|cimb|danamon|permata|ocbc|maybank|panin|mega|jenius|jago|blu|seabank|allo|superbank|btn|ovo|gopay|dana|shopeepay|linkaja)';
    var tierPat = '(?:utama|tunai|jajan|gaji|tabungan|xpresi|platinum|gold|silver|bisnis|prioritas|tahapan|simpedes|britama|taplus|visa|mastercard|gpn|\\d{4})';
    var cashPat = '(?:dompet\\s+utama|dompet\\s+tunai|uang\\s+tunai|tunai|cash|dompet)';
    var introPat = '(?:(?:bayar|byr|dibayar|beli|bl|transfer|tf)\\s+)?';
    var prepPat = '(?:via|pakai|pake|make|lewat|menggunakan|kartu|debit|rek|rekening)';
    var optKindPat = '(?:(?:bank|kartu|debit|rek|rekening)\\s+)?';
    // Only swallow a second word after a bank/card when it matches a known tier, alias, or last4.
    var tailSrc = '^(?:\\s+(?:' +
      'tiap\\s+(?:(?:tgl|tanggal)\\.?\\s*\\d{1,2}|\\d*\\s*(?:hari|minggu|bulan|thn|tahun))|' +
      'mulai\\s+(?:\\d{1,2}[-/]\\d{1,2}[-/]\\d{2,4}|\\d{4}[-/]\\d{1,2}[-/]\\d{1,2}|\\d{1,2}\\s+(?:jan|januari|feb|februari|mar|maret|apr|april|mei|jun|juni|jul|juli|agu|agt|agustus|sep|september|okt|oktober|nov|november|des|desember)(?:\\s+\\d{4})?|(?:tgl|tanggal)\\.?\\s*\\d{1,2})|' +
      '(?:tgl|tanggal)\\.?\\s*\\d{1,2}|bulanan|mingguan|harian|tahunan|sekali|' +
      introPat + prepPat + '\\s+' + optKindPat + '(?:' + cashPat + '|' + bankPat + '(?:\\s+' + tierPat + '){0,2}|[a-z][a-z0-9]{1,15}(?:\\s+' + tierPat + ')?)|' +
      introPat + 'dari\\s+' + optKindPat + '(?:' + cashPat + '|' + bankPat + '(?:\\s+' + tierPat + '){0,2}|\\d{4})|' +
      'masuk\\s+' + optKindPat + '(?:' + cashPat + '|' + bankPat + '(?:\\s+' + tierPat + '){0,2})|' +
      '(?:(?:bayar|byr|dibayar)\\s+)?(?:dompet\\s+utama|dompet\\s+tunai|uang\\s+tunai|tunai|cash)|' +
      bankPat + '(?:\\s+' + tierPat + '){0,2}' +
      '))+';
    var tailRe = new RegExp(tailSrc, 'i');
    for (var k = 0; k < matches.length - 1; k++) {
      var endPos = matches[k].end;
      var between = s.slice(endPos, matches[k + 1].start);
      var tailM = between.match(tailRe);
      if (tailM) endPos += tailM[0].length;
      var piece = s.slice(cursor, endPos).trim();
      var rest = s.slice(endPos).trim();
      if (piece && rest && segmentHasLabel(piece) && segmentHasLabel(rest)) {
        parts.push(piece);
        cursor = endPos;
      }
    }
    var last = s.slice(cursor).trim();
    if (last) parts.push(last);
    return parts.length >= 2 ? parts : [s];
  }

  // Lapis 1: kamus penghubung natural bahasa Indonesia + tanda baca
  var delimRe = /(\r?\n+|;+|,(?!\d)|\s+(?:lalu|terus|trus|trs|kemudian|habis\s+itu|abis\s+itu|lanjut|selanjutnya|berikutnya|selain\s+itu|ditambah|tambah|sama|plus|dan|serta|koma)\s+|\s+[+&]\s+)/gi;
  var tokens = src.split(delimRe);
  var layer1 = [];
  if (tokens.length < 3) {
    layer1.push(src);
  } else {
    var cur = tokens[0] || '';
    for (var i = 1; i < tokens.length; i += 2) {
      var sep = tokens[i] || '';
      var nxt = tokens[i + 1] || '';
      var tail = nxt;
      for (var j = i + 2; j < tokens.length; j++) tail += tokens[j] || '';
      var leftOk = segmentHasNominal(cur) && segmentHasLabel(cur);
      var rightOk = segmentHasNominal(tail) && segmentHasLabel(tail);
      if (leftOk && rightOk) {
        if (cur.trim()) layer1.push(cur.trim());
        cur = nxt;
      } else {
        cur = cur + sep + nxt;
      }
    }
    if (cur.trim()) layer1.push(cur.trim());
  }

  // Lapis 2: auto-split tanpa penghubung berdasarkan batas nominal kuat
  var out = [];
  layer1.forEach(function (seg) {
    splitByStrongNominal(seg).forEach(function (p) {
      if (p && p.trim()) out.push(p.trim());
    });
  });
  return out.length >= 2 ? out : [src];
}

var RK_TX_ML_WEIGHTS = {"version":1,"trainedOn":192,"out":{"classes":["Makanan","Transport","Belanja","Tagihan rutin","Langganan","Kesehatan","Pendidikan","Hiburan","Investasi","Penginapan","Lainnya"],"priors":[-1927,-2332,-2332,-2150,-2689,-2555,-2438,-2555,-2843,-2843,-2150],"def":[-7418,-7352,-7387,-7369,-7373,-7362,-7365,-7363,-7313,-7317,-7422],"feats":{"w:makan":[0,1792],"c3:mak":[0,1792],"c3:aka":[0,1792,10,981],"c3:kan":[0,2037,1,980,5,981,7,981,10,981],"w:siang":[0,1467],"c3:ian":[0,1467,1,980,8,981,9,981],"c3:ang":[0,2234,3,980,4,2398,5,981,6,981,7,981,8,1466,10,2234],"w:nasi":[0,981],"w:padang":[0,981],"c3:ada":[0,981,8,1466,10,981],"b:makan_siang":[0,1467],"w:kopi":[0,1467],"c3:kop":[0,1467,2,981,7,981,10,981],"c3:opi":[0,1792,10,981],"w:susu":[0,981],"w:gula":[0,981],"c3:ula":[0,981,2,981,3,1466,4,1467,6,981,10,981],"w:aren":[0,981],"c3:are":[0,1467,2,981,7,981],"c3:ren":[0,1792,7,981],"w:sarapan":[0,981],"s:sarap":[0,981],"c3:ara":[0,981,1,980,5,1792,7,981,8,981,10,981],"c3:pan":[0,1467,2,1466,4,2037,9,1467],"w:bubur":[0,981],"w:ayam":[0,2037],"c3:aya":[0,2037],"c3:yam":[0,2037],"w:malam":[0,1467,9,981],"c3:mal":[0,1467,1,980,9,1467,10,981],"c3:ala":[0,1467,1,980,6,981,9,1467],"c3:lam":[0,1467,1,980,9,1467],"w:bakso":[0,981],"w:urat":[0,981],"w:jajan":[0,981],"c3:jan":[0,981,4,1792,8,981],"w:es":[0,981],"w:teh":[0,981],"w:manis":[0,1467],"c3:man":[0,1792,2,981,6,981,7,981],"w:ngopi":[0,981],"s:opi":[0,981],"w:cafe":[0,981],"w:bareng":[0,981,7,981],"c3:eng":[0,1467,2,1466,7,981,9,981,10,981],"w:teman":[0,981,2,981,7,981],"b:bareng_teman":[0,981,7,981],"w:goreng":[0,981],"w:ikan":[0,981],"c3:ika":[0,981,6,981,10,1467],"w:lele":[0,981],"w:daging":[0,981],"c3:agi":[0,981,3,1466],"c3:ing":[0,1467,6,981,7,981,8,981,9,981,10,981],"w:sapi":[0,981],"w:kilo":[0,981],"c3:kil":[0,1467,10,981],"c3:ilo":[0,1467,10,981],"w:telur":[0,981],"w:sekilo":[0,981],"w:martabak":[0,981],"c3:mar":[0,981,2,1466,3,980,9,981],"w:mi":[0,981],"w:pangsit":[0,981],"w:sate":[0,981],"w:kambing":[0,981],"w:seporsi":[0,981],"w:kenangan":[0,981],"s:kenang":[0,981],"c3:nan":[0,981,2,981,3,980,4,2398,6,981,10,981],"c3:gan":[0,981,1,980,4,1792,8,981,10,981],"w:naik":[1,1466],"w:gojek":[1,980],"w:stasiun":[1,980,9,981],"c3:sta":[1,980,9,1467],"w:bensin":[1,1466],"w:pertamax":[1,980],"c3:per":[1,980,2,981,4,1792,5,981,10,981],"c3:tam":[1,980,5,1466],"w:motor":[1,1466,3,980],"c3:mot":[1,1466,3,980],"c3:oto":[1,1466,3,980,10,1792],"c3:tor":[1,1791,3,980,5,981,7,981,8,981],"w:tol":[1,980],"w:dalam":[1,980],"w:kota":[1,980],"w:tiket":[1,980,7,1792],"c3:tik":[1,980,6,981,7,1792],"c3:ike":[1,980,7,1792],"c3:ket":[1,980,2,981,4,981,7,1792],"w:kereta":[1,980],"c3:ker":[1,980,2,1466],"c3:eta":[1,980,4,981,5,981,10,1467],"w:commuter":[1,980],"c3:ter":[1,980,2,981,3,980,5,1792,6,981],"w:line":[1,980],"w:parkir":[1,980],"w:mall":[1,980],"w:seharian":[1,980],"s:sehari":[1,980],"w:grab":[1,980],"w:car":[1,980],"w:bandara":[1,980],"c3:nda":[1,980,10,1467],"w:shell":[1,980],"w:vpower":[1,980],"w:ganti":[1,980],"c3:ant":[1,1466,2,981,7,981,9,981],"w:oli":[1,980],"w:matic":[1,980],"c3:mat":[1,980,6,1466,10,981],"w:maxim":[1,980],"w:kantor":[1,980,7,981],"c3:nto":[1,980,7,1466],"w:cuci":[1,980,10,981],"w:steam":[1,980,7,981],"w:mobil":[1,980],"w:belanja":[2,1466],"c3:ela":[2,1466,6,981],"c3:lan":[2,1792,3,1791,4,2234,6,981,10,981],"c3:anj":[2,1466,4,1792],"c3:nja":[2,1466,4,1792],"w:bulanan":[2,981,3,980,4,1467,6,981,10,981],"s:bulan":[2,981,3,980,4,1467,6,981,10,981],"c3:bul":[2,981,3,980,4,1467,6,981,10,981],"c3:ana":[2,981,3,980,4,2398,6,1466,7,981,8,981,10,981],"w:indomaret":[2,981],"w:checkout":[2,981],"w:sepatu":[2,981],"w:lari":[2,981],"w:shopee":[2,981],"w:baju":[2,981],"w:kemeja":[2,981],"w:kerja":[2,1466],"c3:erj":[2,1792,8,981],"c3:rja":[2,1466,8,981],"w:sabun":[2,981],"c3:abu":[2,981,8,1466],"c3:bun":[2,981,7,981,8,1466],"w:sampo":[2,981],"w:deterjen":[2,981],"w:sayur":[2,981],"w:buah":[2,981],"w:pasar":[2,981,8,981],"w:perlengkapan":[2,981],"s:perlengkap":[2,981],"c3:ngk":[2,1466,8,981],"w:dapur":[2,981],"w:alfamart":[2,981],"w:kaos":[2,981],"w:polos":[2,981],"w:distro":[2,981],"w:tas":[2,981],"w:ransel":[2,981],"c3:ran":[2,981,3,980,5,981,10,1792],"w:panci":[2,981],"w:anti":[2,981],"w:lengket":[2,981],"w:tokopedia":[2,981],"c3:tok":[2,981,3,980,10,1467],"c3:oko":[2,981,10,1467],"w:token":[3,980],"w:listrik":[3,980],"w:pln":[3,980],"w:tagihan":[3,1466],"s:tagih":[3,1466],"c3:han":[3,1466,7,981,10,981],"w:internet":[3,980],"c3:net":[3,1466,4,981],"w:indihome":[3,980],"b:bayar_tagihan":[3,1466],"w:iuran":[3,980],"w:air":[3,980],"w:pdam":[3,980],"w:kos":[3,980],"w:kamar":[3,980,9,981],"w:premi":[3,980],"c3:pre":[3,980,4,1792],"c3:rem":[3,980,4,1792],"c3:emi":[3,980,4,1792],"w:bpjs":[3,980],"w:kesehatan":[3,980],"s:kesehat":[3,980],"c3:ata":[3,1466,6,1466,7,981],"w:cicilan":[3,980],"s:cicil":[3,980],"w:kpr":[3,980],"w:rumah":[3,980,5,981],"w:kuota":[3,980],"w:data":[3,980],"w:pulsa":[3,980],"w:telkomsel":[3,980],"w:gas":[3,980],"w:elpiji":[3,980],"w:galon":[3,980],"w:aqua":[3,980],"w:ulang":[3,980],"w:wifi":[3,980],"w:biznet":[3,980],"w:pajak":[3,980],"w:stnk":[3,980],"w:perpanjang":[4,1792],"c3:erp":[4,1792],"c3:rpa":[4,1792],"w:langganan":[4,1792],"s:langgan":[4,1792],"c3:ngg":[4,1792,6,981,8,981,10,981],"c3:gga":[4,1792,10,981],"w:netflix":[4,981],"w:spotify":[4,981],"w:premium":[4,1792],"c3:miu":[4,1792],"c3:ium":[4,1792,5,981],"b:premium_bulanan":[4,1467],"w:paket":[4,981],"w:youtube":[4,981],"w:penyimpanan":[4,981],"s:penyimpan":[4,981],"w:apple":[4,981],"w:icloud":[4,981],"w:chatgpt":[4,981],"w:plus":[4,981],"w:membership":[4,981],"s:bership":[4,981],"w:canva":[4,981],"w:pro":[4,981],"w:setahun":[4,981],"w:viu":[4,981],"w:obat":[5,981],"w:flu":[5,981],"w:apotek":[5,981],"w:konsultasi":[5,981],"c3:kon":[5,981,7,1466,10,981],"w:dokter":[5,1792],"c3:dok":[5,1792],"c3:okt":[5,1792],"c3:kte":[5,1792],"w:umum":[5,981],"w:klinik":[5,981],"w:vitamin":[5,981],"s:vitam":[5,981],"w:suplemen":[5,981],"w:periksa":[5,981],"w:gigi":[5,1466],"w:cek":[5,981],"w:darah":[5,981],"w:laboratorium":[5,981],"w:sakit":[5,981],"w:tebus":[5,981],"w:resep":[5,981],"w:kimia":[5,981],"w:farma":[5,981],"w:paracetamol":[5,981],"w:halodoc":[5,981],"w:bersihkan":[5,981],"s:sih":[5,981],"w:karang":[5,981],"w:puskesmas":[5,981],"w:buku":[6,1792],"c3:buk":[6,1792],"c3:uku":[6,1792],"w:pemrograman":[6,981],"s:pemrogram":[6,981],"w:javascript":[6,981],"w:kursus":[6,981],"w:bahasa":[6,981],"w:inggris":[6,981],"w:uang":[6,981,8,981,10,1467],"c3:uan":[6,981,8,1466,10,1467],"w:kuliah":[6,981],"w:semester":[6,981],"c3:est":[6,981,9,1467],"w:ukt":[6,981],"w:daftar":[6,981],"w:kelas":[6,981],"w:bootcamp":[6,981],"w:online":[6,981],"w:alat":[6,981],"w:tulis":[6,981],"w:catatan":[6,981],"s:catat":[6,981],"w:les":[6,981],"w:matematika":[6,981],"w:adik":[6,981,10,981],"c3:adi":[6,1466,10,981],"w:modul":[6,981],"w:soal":[6,981],"w:toefl":[6,981],"w:spp":[6,981],"w:sekolah":[6,981],"w:nonton":[7,981],"w:film":[7,981],"w:bioskop":[7,981],"w:xxi":[7,981],"w:top":[7,1466,8,981],"w:up":[7,1466,8,981],"w:game":[7,1466],"w:mobile":[7,981],"w:legends":[7,981],"b:top_up":[7,1466,8,981],"w:konser":[7,981],"w:musik":[7,981],"w:akhir":[7,981],"w:karaoke":[7,981],"w:wahana":[7,981],"w:rekreasi":[7,981],"w:keluarga":[7,981],"w:diskon":[7,981],"w:musim":[7,981],"w:dingin":[7,981],"w:kebun":[7,981],"w:binatang":[7,981],"w:diamond":[7,981],"w:free":[7,981],"w:fire":[7,981],"w:reksadana":[8,981],"w:nabung":[8,981],"c3:ung":[8,1466,9,981],"w:saham":[8,981],"w:bbca":[8,981],"w:emas":[8,981],"w:pegadaian":[8,981],"s:pegadai":[8,981],"c3:ega":[8,1466,10,981],"w:dca":[8,981],"w:bitcoin":[8,981],"s:bitco":[8,981],"w:rutin":[8,981],"w:mingguan":[8,981],"s:minggu":[8,981],"w:setor":[8,981],"w:tabungan":[8,981],"s:tabung":[8,981],"w:deposito":[8,981],"w:berjangka":[8,981],"s:jangka":[8,981],"w:obligasi":[8,981],"w:ritel":[8,981],"w:negara":[8,981],"w:booking":[9,981],"w:hotel":[9,981],"w:bandung":[9,981],"w:sewa":[9,981],"w:villa":[9,981],"w:puncak":[9,981],"w:semalam":[9,981],"w:penginapan":[9,981],"s:penginap":[9,981],"w:homestay":[9,981],"w:jogja":[9,981],"w:resort":[9,981],"w:pantai":[9,981],"w:guest":[9,981],"w:house":[9,981],"w:dekat":[9,981],"w:check":[9,981],"w:in":[9,981],"w:losmen":[9,981],"w:harian":[9,981],"s:hari":[9,981],"w:potong":[10,981],"w:rambut":[10,981],"w:barbershop":[10,981],"w:setrika":[10,981],"w:laundry":[10,981],"w:kiloan":[10,981],"s:kilo":[10,981],"w:sedekah":[10,981],"w:kotak":[10,981],"w:amal":[10,981],"w:jumat":[10,981],"w:kondangan":[10,981],"s:kondang":[10,981],"w:pernikahan":[10,981],"s:pernikah":[10,981],"w:tetangga":[10,981],"w:cetak":[10,981],"w:pas":[10,981],"w:foto":[10,981],"w:fotokopi":[10,981],"w:pengeluaran":[10,981],"s:pengeluar":[10,981],"w:mendadak":[10,981],"s:dadak":[10,981],"w:gaji":[10,981],"w:karyawan":[10,981],"s:karyaw":[10,981],"w:toko":[10,981],"w:kado":[2,981],"w:ultah":[2,981],"w:transfer":[10,981],"w:rekening":[10,981],"w:ibu":[10,981],"w:saku":[10,981],"w:thr":[10,981],"w:keponakan":[10,981],"s:kepona":[10,981],"w:traktir":[0,981],"w:tim":[0,981],"w:bonus":[10,981],"w:lembur":[10,981],"w:pegawai":[10,981],"w:hadiah":[6,981],"w:anak":[6,981],"w:orang":[10,981],"w:tua":[10,981]}},"in":{"classes":["Gaji","Bonus","Freelance","Usaha","Investasi","Hadiah","Refund","Transfer","Lainnya"],"priors":[-2351,-2197,-2197,-2064,-2351,-2351,-1745,-2351,-2351],"def":[-6767,-6881,-6870,-6886,-6844,-6865,-7066,-6833,-6851],"feats":{"w:gajian":[0,1467],"s:gaji":[0,1467],"c3:gaj":[0,2037],"c3:aji":[0,2037],"c3:ian":[0,1467,6,981,8,981],"w:digaji":[0,981],"w:kantor":[0,981,1,981,5,981],"w:slip":[0,981],"w:gaji":[0,981],"w:upah":[0,981],"w:lemburan":[0,981],"s:lembur":[0,981],"c3:emb":[0,1467,6,1466,8,981],"c3:mbu":[0,981,6,1466],"c3:bur":[0,981,6,1466],"c3:ran":[0,981,1,1467,3,1466,4,981,5,981,7,1791],"w:honorarium":[0,981],"w:pembicara":[0,981],"c3:car":[0,981,2,1466,8,981],"w:bonus":[1,981],"w:kinerja":[1,981],"w:triwulan":[1,981],"s:triwul":[1,981],"c3:lan":[1,1792,2,980,3,981,6,1466,7,980],"w:cair":[1,981,4,981,5,981],"c3:cai":[1,981,4,1466,5,981],"c3:air":[1,981,4,1466,5,981],"w:thr":[1,981],"w:lebaran":[1,981,5,981],"s:lebar":[1,981,5,981],"w:insentif":[1,981],"w:penjualan":[1,981],"s:penjual":[1,981],"c3:pen":[1,981,4,981,6,1466,8,981],"c3:jua":[1,981,3,1792],"c3:ual":[1,981,3,1792],"w:target":[1,981],"w:komisi":[1,1467],"c3:kom":[1,1467,6,981],"w:marketing":[1,981],"c3:ket":[1,981,6,1792,8,981],"c3:ing":[1,981,3,1466,4,981,7,980],"w:tunjangan":[1,981],"s:tunjang":[1,981],"c3:nja":[1,981,6,1466,7,980],"c3:ang":[1,1792,3,1466,5,1792,6,981,7,980,8,2037],"c3:gan":[1,1467,3,981,8,981],"w:transport":[1,981],"c3:tra":[1,981,4,981,7,1791],"c3:ans":[1,981,7,1791],"w:uang":[1,981,5,981,6,981,7,980,8,2037],"c3:uan":[1,981,4,981,5,981,6,981,7,980,8,2037],"w:tip":[1,981],"w:pelanggan":[1,981],"s:pelangg":[1,981],"c3:ela":[1,981,2,1466,6,1466,7,980],"w:shopee":[1,981],"w:live":[1,981],"w:freelance":[2,980],"w:desain":[2,980],"c3:esa":[2,980,6,1466],"c3:ain":[2,980,8,1466],"w:logo":[2,980],"w:proyekan":[2,980],"s:proye":[2,980],"c3:pro":[2,1791,4,981],"w:website":[2,980],"w:kelar":[2,980],"w:klien":[2,980,7,980],"w:invoice":[2,980],"w:fee":[2,1466],"w:mc":[2,980],"w:acara":[2,980,8,981],"w:kampus":[2,980],"w:endorse":[2,980],"c3:rse":[2,980,6,1466],"w:produk":[2,980],"w:skincare":[2,980],"w:jasa":[2,980],"w:edit":[2,980],"w:video":[2,980],"w:reels":[2,980],"w:omzet":[3,981],"w:warung":[3,981],"w:omset":[3,981],"w:toko":[3,981],"w:online":[3,981,6,981],"w:hasil":[3,1466,4,981],"c3:has":[3,1466,4,981],"c3:asi":[2,980,3,1792,4,1466,5,1466,6,1466],"c3:sil":[3,1466,4,981],"w:jualan":[3,981],"s:jual":[3,981],"w:kue":[3,981],"w:kering":[3,981],"c3:ker":[3,1466,6,981],"c3:eri":[3,1792,7,980],"c3:rin":[3,1466,7,980],"w:orderan":[3,981],"s:order":[3,981],"w:katering":[3,981],"w:laba":[3,981],"w:dagang":[3,981],"c3:aga":[3,981,6,1466],"w:setoran":[3,981],"s:setor":[3,981],"w:kasir":[3,981],"c3:kas":[3,1466,5,981],"w:kedai":[3,981],"w:kopi":[3,981],"w:jual":[3,1466],"w:keripik":[3,981],"w:pisang":[3,981],"w:dividen":[4,981],"s:viden":[4,981],"w:saham":[4,981],"w:kupon":[4,981],"w:obligasi":[4,981],"w:sbn":[4,981],"w:bunga":[4,981],"w:deposito":[4,981],"w:bank":[4,981],"w:imbal":[4,981],"c3:imb":[4,981,6,1466],"c3:mba":[4,981,5,981,6,1466,8,981],"c3:bal":[4,981,6,1466,8,981],"w:reksadana":[4,981],"c3:ana":[4,981,5,981,6,1466,7,980,8,981],"w:cuan":[4,981],"w:trading":[4,981],"c3:din":[4,981,6,1466],"w:kripto":[4,981],"w:pencairan":[4,981],"s:pencair":[4,981],"w:profit":[4,981],"w:emas":[4,981],"w:antam":[4,981],"w:angpao":[5,981],"w:menang":[5,981],"s:ang":[5,981],"w:doorprize":[5,981],"w:hadiah":[5,981],"w:lomba":[5,981],"w:fotografi":[5,981],"w:dikasih":[5,981],"s:kasih":[5,981],"w:saku":[5,981,8,981],"w:nenek":[5,981],"b:uang_saku":[5,981,8,981],"w:giveaway":[5,981],"w:sosial":[5,981],"w:media":[5,981],"w:dana":[5,981,6,981,7,980,8,981],"w:beasiswa":[5,981],"w:semester":[5,981],"w:refund":[6,1466],"w:tiket":[6,1466],"w:kereta":[6,981],"w:batal":[6,981],"w:cashback":[6,2037],"c3:cas":[6,2037],"c3:ash":[6,2037],"c3:shb":[6,2037],"c3:hba":[6,2037],"c3:bac":[6,2037],"c3:ack":[6,2037],"w:belanja":[6,1466,7,980],"c3:bel":[6,1466,7,980],"c3:anj":[6,1466,7,980],"b:cashback_belanja":[6,1466],"w:reimburse":[6,1466],"w:hotel":[6,981],"w:dinas":[6,1466],"c3:ina":[6,1792],"w:pengembalian":[6,981],"s:pengembali":[6,981],"c3:ali":[6,1466,8,981],"w:pesanan":[6,981],"s:pesan":[6,981],"w:gagal":[6,981],"w:kembali":[6,981,8,981],"w:cancel":[6,981],"w:kompensasi":[6,981],"w:klaim":[6,981],"c3:lai":[6,981,8,1466],"w:bagasi":[6,981],"w:maskapai":[6,981],"w:transfer":[7,1466],"c3:nsf":[7,1791],"c3:sfe":[7,1791],"c3:fer":[7,1791],"w:ayah":[7,980],"w:dikirimi":[7,980],"s:kirimi":[7,980],"w:kakak":[7,980],"w:lama":[7,980],"w:tf":[7,980],"w:rekening":[7,980],"w:utama":[7,980],"w:kiriman":[7,980],"s:kirim":[7,980],"w:kampung":[7,980],"w:ditransferin":[7,980],"s:transfer":[7,980],"w:ibu":[7,980],"w:nemu":[8,981],"w:jaket":[8,981],"w:kaget":[8,981],"w:laci":[8,981],"w:meja":[8,981],"w:penyesuaian":[8,981],"s:penyesuai":[8,981],"w:saldo":[8,981],"w:patungan":[8,981],"s:patung":[8,981],"w:sisa":[8,981],"w:panitia":[8,981],"w:pemasukan":[8,981],"s:pemasu":[8,981],"w:lain":[8,1466],"w:gofood":[6,981],"w:resto":[6,981],"w:tutup":[6,981],"w:bensin":[6,981],"w:pertamina":[6,981],"w:pesawat":[6,981],"w:listrik":[6,981],"w:sepeda":[3,981],"w:lipat":[3,981],"w:bekas":[3,981],"w:konsultasi":[2,980],"w:proyek":[2,980],"w:supermarket":[6,981]}}};
var RK_NB_STOP = { di:1, ke:1, dari:1, yang:1, dan:1, atau:1, untuk:1, buat:1, sama:1, oleh:1, ini:1, itu:1, hari:1, bulan:1, minggu:1, tahun:1, rp:1, idr:1, perak:1, ribu:1, rb:1, k:1, jt:1, juta:1, seratus:1, dua:1, tiga:1, empat:1, lima:1, enam:1, tujuh:1, delapan:1, sembilan:1, sepuluh:1, setengah:1, dulu:1, aku:1, saya:1, nya:1, masuk:1, keluar:1 };
var RK_NB_GENERIC = { beli:1, bayar:1, isi:1, pesan:1, order:1, dapat:1, terima:1, kasih:1, kirim:1 };
function stemIndoToken(tok) {
  var w = String(tok || '').toLowerCase();
  if (w.length <= 3) return w;
  if (w.length > 5 && w.slice(-3) === 'nya') w = w.slice(0, -3);
  if (w.length > 5 && w.slice(-3) === 'kan') w = w.slice(0, -3);
  else if (w.length > 5 && w.slice(-2) === 'an') w = w.slice(0, -2);
  else if (w.length > 6 && w.slice(-2) === 'in') w = w.slice(0, -2);
  if (w.length > 5 && w.slice(0, 4) === 'meng') w = w.slice(4);
  else if (w.length > 5 && w.slice(0, 4) === 'meny') w = 's' + w.slice(4);
  else if (w.length > 5 && w.slice(0, 3) === 'men') w = w.slice(3);
  else if (w.length > 5 && w.slice(0, 3) === 'mem') w = w.slice(3);
  else if (w.length > 5 && w.slice(0, 3) === 'ber') w = w.slice(3);
  else if (w.length > 5 && w.slice(0, 2) === 'di' && !/^di(sk|a|n|g|s|b|m|e)/.test(w)) w = w.slice(2);
  else if (w.length > 4 && w.slice(0, 2) === 'ng') w = w.slice(2);
  else if (w.length > 4 && w.slice(0, 2) === 'ny') w = 'c' + w.slice(2);
  return w;
}
var RK_NB_PERSON_STOP = { ayah:1, ibu:1, mama:1, papa:1, bapak:1, adik:1, kakak:1, abang:1, tante:1, om:1, teman:1, orang:1, tua:1 };
function extractTxNbFeatures(text, groupName) {
  var cleaned = String(text || '').toLowerCase()
    .replace(/(?:rp|idr)\.?\s*[\d.,]+/gi, ' ')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:k|rb|ribu|jt|juta|m|perak|kg|l|ml)\b/gi, ' ')
    .replace(/\b\d+\b/g, ' ')
    .replace(/[^a-z\s]/g, ' ');
  var tokens = cleaned.split(/\s+/).filter(Boolean);
  var feats = [];
  var kept = [];
  for (var i = 0; i < tokens.length; i++) {
    var t = tokens[i];
    if (RK_NB_STOP[t] || t.length < 2) continue;
    // Skip family/person nouns on expense scoring so "Ayah" char 3-gram does not hit "ayam".
    if (groupName === 'out' && RK_NB_PERSON_STOP[t]) continue;
    kept.push(t);
    if (!RK_NB_GENERIC[t]) {
      feats.push('w:' + t);
      var st = stemIndoToken(t);
      if (st && st !== t && st.length >= 3) feats.push('s:' + st);
      if (t.length >= 4) {
        for (var g = 0; g <= t.length - 3; g++) feats.push('c3:' + t.slice(g, g + 3));
      }
    }
  }
  for (var b = 0; b < kept.length - 1; b++) feats.push('b:' + kept[b] + '_' + kept[b + 1]);
  return feats;
}
function scoreTxNaiveBayes(groupName, rawText) {
  var grp = RK_TX_ML_WEIGHTS && RK_TX_ML_WEIGHTS[groupName];
  if (!grp) return { cat: 'Lainnya', prob: 0, margin: 0, probs: [] };
  var classes = grp.classes;
  var K = classes.length;
  var scores = grp.priors.slice();
  var feats = extractTxNbFeatures(rawText, groupName);
  var fmap = grp.feats;
  var hasLexicalHit = false;
  for (var fi = 0; fi < feats.length; fi++) {
    var fKey = feats[fi];
    var vec = fmap[fKey];
    if (!vec) continue;
    var pfx = fKey.slice(0, 2);
    if (pfx === 'w:' || pfx === 's:' || pfx === 'b:') hasLexicalHit = true;
    for (var c0 = 0; c0 < K; c0++) scores[c0] += grp.def[c0];
    for (var k = 0; k < vec.length; k += 2) scores[vec[k]] += vec[k + 1];
  }
  // Reject predictions backed only by char 3-grams (e.g. "dung" -> c3:ung -> "nabung").
  if (!hasLexicalHit) return { cat: 'Lainnya', prob: 0, margin: 0, probs: [] };
  var maxS = scores[0];
  for (var c1 = 1; c1 < K; c1++) if (scores[c1] > maxS) maxS = scores[c1];
  var exps = new Array(K);
  var sumExp = 0;
  for (var c2 = 0; c2 < K; c2++) {
    var ex = Math.exp((scores[c2] - maxS) / 1000);
    exps[c2] = ex;
    sumExp += ex;
  }
  var bestI = 0, bestP = 0, secP = 0;
  for (var c3 = 0; c3 < K; c3++) {
    var p = sumExp > 0 ? (exps[c3] / sumExp) : 0;
    exps[c3] = p;
    if (p > bestP) { secP = bestP; bestP = p; bestI = c3; }
    else if (p > secP) { secP = p; }
  }
  return { cat: classes[bestI] || 'Lainnya', prob: bestP, margin: bestP - secP, probs: exps };
}

var RK_DEBT_STOP_RE = /^(rp|ribu|rb|juta|jt|k|perak|rupiah|sebesar|senilai|uang|duit|duid|dana|nol|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|setengah|belas|puluh|ratus|seratus|seribu|sejuta|aku|saya|gue|gw|ane|kami|kita|dia|nya|dulu|bulan|hari|minggu|tahun|ini|kemarin|tadi|malam|pagi|siang|sore|pinjam|minjam|pinjem|minjem|minjamin|pinjamin|minjemin|pinjemin|dipinjam|dipinjem|pinjaman|beri|kasih|bayar|byr|bayarin|terima|cicil|nyicil|lunasi|melunasi|lunasin|ngelunasin|balikin|ngembaliin|utang|hutang|kasbon|ngutang|ngehutang|piutang|utangnya|hutangnya|talang|talangin|nalangin|makan|makanan|minum|minuman|ongkos|paket|tiket|nonton|belanja|kopi|bensin|parkir|pulsa|kuota|rokok|ojek|grab|gojek|warung|toko|bank|kantor|ke|dari|sama|oleh|pada|kepada|buat|untuk|pak|bu|mas|mba|mbak|kak|bang|pakai|pake|make|via|lewat|menggunakan|tunai|cash|dompet|kartu|debit|rek|rekening|bca|bri|bni|mandiri|bsi|cimb|danamon|permata|ocbc|maybank|panin|mega|jenius|jago|blu|seabank|allo|superbank|btn|ovo|gopay|dana|shopeepay|linkaja)$/i;

function isDebtPersonToken(tok) {
  return Boolean(tok && /^[a-zA-Z]{2,20}$/.test(tok) && !RK_DEBT_STOP_RE.test(tok));
}

function rkClassifyDebtPhrase(normClean, rawClean) {
  var nLow = String(normClean || '').toLowerCase();
  var subjPay = normClean.match(/^([a-zA-Z]{2,20})\s+(?:bayar|membayar|cicil|nyicil|mencicil|lunasi|melunasi|balikin|mengembalikan)\s+(?:uang\s+|dana\s+)?(?:utang\w*|pinjaman|piutang\w*)\b/i);
  var subjPayOk = Boolean(subjPay && isDebtPersonToken(subjPay[1]));
  var subjBorrow = normClean.match(/^([a-zA-Z]{2,20})\s+(?:pinjam\w*|utang\w*)\b/i);
  var subjBorrowOk = Boolean(subjBorrow && isDebtPersonToken(subjBorrow[1]));
  var subjGive = normClean.match(/^([a-zA-Z]{2,20})\s+(?:pinjamin|meminjami|meminjamkan|kasih\s+pinjam\w*|beri\s+pinjam\w*|talang\w*)\b/i);
  var subjGiveOk = Boolean(subjGive && isDebtPersonToken(subjGive[1]));
  var debtKind = 'utang';
  if (
    /\b(?:terima|bayar|lunasi|pelunasan|cicil|masuk|cair)\s+(?:(?:bayar|pelunasan|cicilan)\s+)?(?:uang\s+|dana\s+)?piutang\w*\b/i.test(nLow) ||
    /\bpiutang\w*[\s\S]*\b(?:dibayar\w*|lunas|dilunasi|cair|kembali|dikembali\w*|dibalik\w*)\b/i.test(nLow) ||
    /\b(?:dibalik\w*|dikembali\w*|dilunasi|dibayar\w*)\b[\s\S]*\b(?:utang\w*|pinjam\w*)\b/i.test(nLow) ||
    /\b(?:utang\w*|pinjam\w*)\b[\s\S]*\b(?:dibalik\w*|dikembali\w*|dilunasi|dibayar\w*)\b/i.test(nLow) ||
    /\b(?:dilunasi|pelunasan)\s+(?:sama|oleh|dari)\b/i.test(nLow) ||
    subjPayOk ||
    /\b(?:bayar|membayar|cicil|nyicil|mencicil|lunasi|melunasi|balikin|mengembalikan)\b[\s\S]*\b(?:utang\w*|pinjaman)\b[\s\S]*\b(?:ke|pada|kepada)\s+saya\b/i.test(nLow)
  ) {
    debtKind = 'bayar-piutang';
  } else if (/\b(?:bayar|membayar|cicil|nyicil|mencicil|lunasi|melunasi|balikin|mengembalikan)\b[\s\S]*\b(?:utang\w*|pinjaman)\b/i.test(nLow)) {
    debtKind = 'bayar-utang';
  } else if (/\b(?:pinjamin|meminjami|meminjamkan|kasih\s+pinjam\w*|beri\s+pinjam\w*|talang\w*)\b[\s\S]*\b(?:(?:ke|buat|untuk)\s+)?saya\b/i.test(nLow)) {
    debtKind = 'utang';
  } else if (
    /\b(?:piutang\w*|pinjamin|meminjami|meminjamkan|kasih\s+pinjam\w*|beri\s+pinjam\w*|talang\w*|dipinjam\s+(?:sama|oleh))\b/i.test(nLow) ||
    subjBorrowOk ||
    /\b(?:pinjam\w*|utang\w*)\b[\s\S]*\b(?:ke|dari)\s+saya\b/i.test(nLow)
  ) {
    debtKind = 'piutang';
  }
  var debtName = '';
  if (subjPayOk) debtName = subjPay[1];
  else if (subjBorrowOk) debtName = subjBorrow[1];
  else if (subjGiveOk) debtName = subjGive[1];
  if (!debtName) {
    var prepRe = /\b(?:dari|kepada|sama|oleh|ke)\s+(?:(?:warung|toko|pak|bu|mas|mba|mbak|bang|kak)\s+)?([a-zA-Z]{2,20})\b/gi;
    var pm;
    while ((pm = prepRe.exec(normClean)) !== null) {
      if (isDebtPersonToken(pm[1])) { debtName = pm[1]; break; }
    }
  }
  if (!debtName) {
    var verbObj = normClean.match(/\b(?:piutang|utang|talang\w*|pinjamin|meminjamkan)\b(?:\s+(?:uang|dana|makan|makanan|minum|minuman|ongkos|paket|tiket|nonton|belanja|kopi|bensin|parkir|pulsa|kuota|rokok|kamar)){0,3}\s+(?:(?:pak|bu|mas|mba|mbak|bang|kak)\s+)?([a-zA-Z]{2,20})\b/i);
    if (verbObj && isDebtPersonToken(verbObj[1])) debtName = verbObj[1];
  }
  if (!debtName) {
    var capWords = String(rawClean || '').match(/\b[A-Z][a-z]{1,20}\b/g) || [];
    for (var cw = 0; cw < capWords.length; cw++) {
      if (isDebtPersonToken(capWords[cw])) { debtName = capWords[cw]; break; }
    }
  }
  if (debtName) debtName = debtName.charAt(0).toUpperCase() + debtName.slice(1).toLowerCase();
  return { debtKind: debtKind, debtName: debtName };
}

function rkParseQuickTxSingle(text, opts) {
  opts = opts || {};
  var raw = rkNormalizeSpokenQuickText(text);
  var normRaw = rkNormalizeIndoSlang(raw);
  var low = normRaw.toLowerCase();
  var amt = 0;
  var matchedSpans = [];

  function parseNumericToken(numStr) {
    var s = String(numStr || '').trim();
    if (/^\d{1,3}(?:[.,]\d{3})+$/.test(s)) {
      return parseInt(s.replace(/[.,]/g, ''), 10);
    }
    return parseFloat(s.replace(',', '.'));
  }

  var unitMatch = low.match(/(?:\brp\.?\s*|\b)(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb|k|perak|rupiah)\b/i);
  if (unitMatch) {
    var num = parseNumericToken(unitMatch[1]);
    var unit = unitMatch[2].toLowerCase();
    var mul = (unit === 'juta' || unit === 'jt')
      ? 1000000
      : ((unit === 'ribu' || unit === 'rb' || unit === 'k') ? 1000 : 1);
    if (isFinite(num)) {
      amt = Math.round(num * mul);
      matchedSpans.push(unitMatch[0]);
    }
  } else {
    var plainMatch = low.match(/(?:\brp\.?\s*|\b)(\d{1,3}(?:[.,]\d{3})+|\d{3,})\b/i);
    if (plainMatch) {
      var digits = Number(plainMatch[1].replace(/[^\d]/g, ''));
      if (isFinite(digits)) {
        amt = Math.round(digits);
        matchedSpans.push(plainMatch[0]);
      }
    }
  }

  var SPOKEN_UNIT = {
    nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5,
    enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10,
    sebelas: 11, setengah: 0.5
  };
  if (!(amt > 0)) {
    var numWordRe = /\b(nol|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|setengah|belas|puluh|ratus|seratus|ribu|seribu|juta|sejuta|perak|rupiah)(?:\s+(nol|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|setengah|belas|puluh|ratus|seratus|ribu|seribu|juta|sejuta|perak|rupiah))*\b/gi;
    var swM;
    while ((swM = numWordRe.exec(low)) !== null) {
      var chunk = swM[0];
      if (!/\b(juta|sejuta|ribu|seribu|setengah|perak)\b/i.test(chunk)) continue;
      var parts = chunk.split(/\s+/);
      var tot = 0, grp = 0, last = 0, hasLast = false;
      for (var pi = 0; pi < parts.length; pi++) {
        var w = parts[pi];
        if (w === 'perak' || w === 'rupiah') continue;
        if (Object.prototype.hasOwnProperty.call(SPOKEN_UNIT, w)) {
          last = hasLast ? (last + SPOKEN_UNIT[w]) : SPOKEN_UNIT[w];
          hasLast = true;
        } else if (w === 'belas') {
          grp += (hasLast ? last : 1) + 10;
          last = 0; hasLast = false;
        } else if (w === 'puluh') {
          grp += (hasLast ? last : 1) * 10;
          last = 0; hasLast = false;
        } else if (w === 'seratus') {
          grp += 100;
          last = 0; hasLast = false;
        } else if (w === 'ratus') {
          grp += (hasLast ? last : 1) * 100;
          last = 0; hasLast = false;
        } else if (w === 'seribu') {
          tot += ((grp + (hasLast ? last : 0)) || 1) * 1000;
          grp = 0; last = 0; hasLast = false;
        } else if (w === 'ribu') {
          var rVal = (grp + (hasLast ? last : 0)) || 1;
          tot += rVal * 1000;
          grp = 0; last = 0; hasLast = false;
        } else if (w === 'sejuta') {
          tot += 1000000;
          grp = 0; last = 0; hasLast = false;
        } else if (w === 'juta') {
          var jVal = (grp + (hasLast ? last : 0)) || 1;
          tot += jVal * 1000000;
          grp = 0; last = 0; hasLast = false;
        }
      }
      tot += grp + (hasLast ? last : 0);
      if (tot > 0 && isFinite(tot)) {
        amt = Math.round(tot);
        matchedSpans.push(chunk);
        break;
      }
    }
  }

  var cleanForText = raw;
  matchedSpans.forEach(function (sp) {
    cleanForText = cleanForText.replace(new RegExp(sp.replace(/[.*+?^(){}|[\]\\$]/g, '\\$&'), 'gi'), ' ');
  });
  cleanForText = cleanForText.replace(/\s+/g, ' ').trim();
  var normClean = rkNormalizeIndoSlang(cleanForText);

  var dir = '-';
  var debtKind = 'utang';
  var debtName = '';
  var isDebtPhrase = /\b(piutang\w*|utang\w*|pinjam\w*|meminjam\w*|dipinjam\w*|pinjamin|talang\w*)\b/i.test(low) ||
    /\b(?:dilunasi|pelunasan|lunas)\s+(?:sama|oleh|dari)\b/i.test(low);
  if (isDebtPhrase) {
    dir = 'debt';
    var dCls = rkClassifyDebtPhrase(normClean, cleanForText);
    debtKind = dCls.debtKind;
    debtName = dCls.debtName;
  }

  var inList = typeof KAS_IN !== 'undefined' && Array.isArray(KAS_IN)
    ? KAS_IN
    : ['Gaji', 'Bonus', 'Freelance', 'Usaha', 'Investasi', 'Hadiah', 'Refund', 'Transfer', 'Lainnya'];
  var cat = 'Lainnya';

  if (dir !== 'debt') {
    var isOutboundPayVerb = /^(?:bayar(?:in)?|membayar|beli(?:in)?|membeli|belanja|traktir|mentraktir|kasih|ngasih|beri(?:kan)?|kirim(?:in)?|mengirim|top\s*up|checkout|sewa|servis|perpanjang|pesan|order|booking|nabung|setor|cicil(?:an)?|nyicil|donasi|sedekah|zakat|infak|kondangan|cetak|cuci|potong)\b/i.test(low) ||
      (/\b(?:bayar|beli|membayar|membeli|traktir|kasih|ngasih|kirim)\b/i.test(low) && !/\b(?:dapat|terima|dikasih|dikirimi|ditransfer\w*|klien\s+bayar|refund\w*|cashback\w*|reimburse?\w*|kompensasi)\b/i.test(low));
    var isTransferOut = /\b(?:transfer|tf|kirim)\b[\s\S]*\b(?:ke|buat|untuk|rekening|orang\s+tua|keponakan|ibu|ayah|adik|kakak|teman)\b/i.test(low) &&
      !/\b(?:transfer(?:an)?\s+(?:masuk|dari)|tf\s+(?:masuk|dari)|dikirimi|ditransfer\w*|terima\s+transfer)\b/i.test(low);
    var isRefundIn = /\b(?:refund\w*|cashback\w*|reimburse?\w*|pengembalian\s+dana|uang\s+kembali|kompensasi)\b/i.test(low) &&
      !/^(?:bayar|kasih|ngasih)\s+(?:refund|cashback|kompensasi)\b/i.test(low);
    var isInboundTransfer = /\b(?:transfer(?:an)?\s+(?:masuk|dari)|tf\s+(?:masuk|dari)|dikirimi|ditransfer\w*|terima\s+(?:transfer|kiriman)|kiriman\s+(?:uang|dana)\s+dari|masuk\s+rekening)\b/i.test(low) ||
      (!isTransferOut && /\b(?:orang\s+tua|ayah|ibu|mama|papa|bapak|adik|kakak|abang|om|tante|teman)\s+(?:transfer|tf|kirim)\b/i.test(low));
    var isExplicitInCue = /\b(?:pemasukan|gajian|digaji|slip\s+gaji|omzet|omset|penjualan|orderan|laba|dividen|kupon\s+(?:obligasi|sbn|ori|sukuk)|bunga\s+(?:deposito|tabungan|bank)|imbal\s+hasil|cuan|terima|dapat|dikasih|cair|menang|nemu\w*\s+uang|uang\s+kaget|uang\s+tambahan|hasil\s+jual\w*|penyesuaian\s+saldo|patungan|sisa\s+panitia|klien\s+bayar|pencairan|setoran\s+kasir|angpao|doorprize|giveaway|beasiswa|hadiah(?!\s+(?:anak|buat|untuk)))\b/i.test(low);
    var isInvestOut = /\b(?:investasi|saham|reksadana|obligasi|sukuk|deposito|emas|bitcoin|kripto|crypto)\b/i.test(low) &&
      (/\b(?:beli|nabung|top\s*up|dca|setor|cicil)\b/i.test(low) || isOutboundPayVerb) &&
      !/\b(?:dividen|kupon|bunga|imbal\s+hasil|yield|cuan|profit|pencairan|cair)\b/i.test(low);

    if (isRefundIn) {
      dir = '+';
    } else if (isTransferOut || isInvestOut || (isOutboundPayVerb && !isInboundTransfer && !/\b(?:klien\s+bayar)\b/i.test(low))) {
      dir = '-';
    } else if (isInboundTransfer || isExplicitInCue) {
      dir = '+';
    } else if (
      /\b(?:gaji\w*|upah\w*|lembur\w*|honor(?:arium)?|bonus\w*|thr|tunjangan|insentif|komisi|royalti|uang\s+tip|freelance\w*|proyek\w*|project|klien|invoice|fee\s+\w+|endorse\w*|jasa\s+\w+|jualan|dagang\w*|keuntungan|untung|jual\s+\w+|terjual|angpao|amplop\s+lebaran|doorprize|giveaway|beasiswa)\b/i.test(low) &&
      !/\b(?:belanja|makan|jajan|beli|bayar|kos|tiket)\b/i.test(low)
    ) {
      dir = '+';
    } else {
      dir = '-';
    }

    if (dir === '+') {
      var inScores = {
        Gaji: 0, Bonus: 0, Freelance: 0, Usaha: 0, Investasi: 0,
        Hadiah: 0, Refund: 0, Transfer: 0, Lainnya: 0
      };
      if (isRefundIn) inScores.Refund += 8;
      if (isInboundTransfer) inScores.Transfer += 6;
      if (/\b(?:gajian|digaji|slip\s+gaji|gaji\w*)\b/i.test(low)) inScores.Gaji += 6;
      if (/\b(?:upah\w*|lembur\w*|honor(?:arium)?)\b/i.test(low)) inScores.Gaji += 5;
      if (/\b(?:bonus\w*|thr|tunjangan|insentif|komisi|royalti|uang\s+tip)\b/i.test(low)) inScores.Bonus += 5;
      if (/\b(?:freelance\w*|proyek\w*|project|klien|invoice|fee\s+\w+|endorse\w*|jasa\s+\w+)\b/i.test(low)) inScores.Freelance += 4;
      if (/\b(?:omzet|omset|penjualan|hasil\s+(?:jualan|dagang|toko|warung|panen|usaha)|jualan|dagang\w*|orderan|laba|keuntungan|setoran\s+kasir)\b/i.test(low)) inScores.Usaha += 5;
      if (/\bjual\s+(?!saham|emas|reksadana|obligasi|kripto|crypto)\w+|\bterjual\b/i.test(low)) inScores.Usaha += 3;
      if (/\b(?:dividen\w*|kupon\s+(?:obligasi|sbn|ori|sukuk)|bunga\s+(?:deposito|tabungan|bank)|imbal\s+hasil|yield|cuan|profit|pencairan\s+profit)\b/i.test(low)) inScores.Investasi += 6;
      if (/\b(?:saham|reksadana|obligasi|emas|kripto|crypto|trading)\b/i.test(low)) inScores.Investasi += 2;
      if (/\b(?:angpao|amplop\s+lebaran|doorprize|giveaway|beasiswa|uang\s+saku|dikasih\b|menang\s+(?:lomba|undian|kuis|giveaway|doorprize)|hadiah)\b/i.test(low)) inScores.Hadiah += 5;
      if (/\b(?:uang\s+kaget|nemu\w*\s+uang|penyesuaian\s+saldo|patungan|sisa\s+panitia|pemasukan\s+lain)\b/i.test(low)) inScores.Lainnya += 6;

      var bestIn = 'Lainnya';
      var bestInScore = 0;
      Object.keys(inScores).forEach(function (kIn) {
        if (inScores[kIn] > bestInScore) {
          bestInScore = inScores[kIn];
          bestIn = kIn;
        }
      });
      var nbIn = scoreTxNaiveBayes('in', raw);
      var mlSourceIn = 'rule';
      var confIn = 0.85;
      if (bestInScore >= 3) {
        cat = bestIn;
        confIn = nbIn.cat === bestIn ? Math.min(0.99, 0.88 + nbIn.prob * 0.11) : Math.min(0.92, 0.74 + Math.min(bestInScore, 6) * 0.03);
        mlSourceIn = nbIn.cat === bestIn ? 'hybrid-rule+nb' : 'rule';
      } else if (nbIn.prob >= 0.42 && nbIn.margin >= 0.14) {
        cat = nbIn.cat;
        confIn = nbIn.prob;
        mlSourceIn = 'nb';
      } else {
        cat = 'Lainnya';
        confIn = 0.35;
        mlSourceIn = 'fallback';
      }
      if (cat === 'Dividen' && inList.indexOf('Dividen') < 0) cat = 'Investasi';
    } else {
      var outScores = {
        Makanan: 0, Transport: 0, Belanja: 0, 'Tagihan rutin': 0, Langganan: 0,
        Kesehatan: 0, Pendidikan: 0, Hiburan: 0, Investasi: 0, Penginapan: 0, Lainnya: 0
      };
      if (/\b(?:kopi|ngopi|makan\w*|geprek|bakso|baso|nasi|bubur|cilok|ramen|mie|mi\s+ayam|kwetiau|bihun|capcay|ayam|bebek|ikan|lele|nila|gurame|udang|cumi|daging|sapi|kambing|telur|tahu|tempe|sate|soto|rawon|rendang|gudeg|pecel|warteg|padang|seblak|siomay|batagor|pempek|martabak|gorengan|lontong|ketoprak|gado|dimsum|sushi|bento|burger|pizza|pasta|steak|roti|kue|donat|boba|matcha|jus|teh|susu|yogurt|yoghurt|keju|coklat|cokelat|sosis|nugget|beras|indomie|buah\w*|sayur\w*|es\s+krim|es\s+\w+|air\s+mineral|snack|cemilan|camilan|resto\w*|cafe|kafe|minum\w*|jajan\w*|sarapan|traktir|gofood|grabfood|shopeefood)\b/i.test(low)) outScores.Makanan += 4;
      if (/\b(?:transport\w*|gojek|grab(?!food)|maxim|ojol|ojek|taxi|taksi|angkot|damri|bensin|pertamax|pertalite|solar|dexlite|v-?power|spbu|shell|parkir|tol|e-?toll|kereta|commuter|krl|mrt|lrt|transjakarta|busway|tiket\s+(?:pesawat|kereta|bus|travel|kapal)|bandara|stasiun|ganti\s+oli|oli\s+(?:motor|mobil|matic)|tambal\s+ban|isi\s+angin|cuci\s+(?:steam\s+)?(?:mobil|motor)|steam\s+(?:mobil|motor)|bengkel|servis\s+(?:motor|mobil)|service\s+(?:motor|mobil))\b/i.test(low)) outScores.Transport += 4;
      if (/\b(?:belanja|indomaret|alfamart|alfamidi|superindo|aeon|hypermart|lottemart|transmart|tokopedia|shopee|lazada|blibli|checkout|supermarket|minimarket|mall|pasar\b(?!\s+uang)|di\s+toko|ke\s+toko)\b/i.test(low)) outScores.Belanja += 4;
      if (/\b(?:baju|kaos|kemeja|celana|jaket|hoodie|sepatu|sandal|sendal|tas|ransel|dompet|topi|panci|wajan|piring|gelas|sabun|sampo|deterjen|odol|pasta\s+gigi|tisu|tissue|skincare|parfum|kosmetik|charger|kabel|earphone|kado|souvenir|perlengkapan|peralatan|perabot|bahan\s+kue)\b/i.test(low)) outScores.Belanja += 4;
      if (/\b(?:listrik|pln|token|wifi|indihome|biznet|myrepublic|internet|kuota|pulsa|paket\s*data|telkomsel|indosat|im3|axis|by\.?u|smartfren|pdam|air\s+(?:pdam|bersih)|galon|gas\s+(?:elpiji|lpg)|elpiji|lpg|tagihan|iuran\s+(?:sampah|keamanan|rt|rw|ipl|warga|bulanan|air|listrik|internet|bpjs)|retribusi|bpjs|premi|asuransi|kpr|cicilan|pajak\s+(?:stnk|motor|mobil|pbb|bumi)|stnk|pbb|sewa\s+(?:rumah|kamar|apartemen|kos|kontrakan)|kos\b|kost\b)\b/i.test(low)) outScores['Tagihan rutin'] += 5;
      if (/\b(?:langganan|subscribe|subscription|membership|netflix|spotify|disney\+?|hotstar|youtube\s+premium|icloud|google\s+one|chatgpt|claude|gemini|canva|adobe|microsoft\s+365|vidio|viu|prime\s+video)\b/i.test(low)) outScores.Langganan += 5;
      if (/\b(?:obat\w*|dokter|apotek|apotik|klinik|puskesmas|rumah\s+sakit|rs\b|laboratorium|lab\b|cek\s+darah|vitamin|suplemen|kesehatan(?!\s|$)|(?:periksa|cek)\s+kesehatan|gigi|resep|kimia\s+farma|k-?24|guardian|watsons|salep|paracetamol|halodoc|fisioterapi|terapi|vaksin|kacamata|optik)\b/i.test(low) && !/\bbpjs\s+kesehatan\b/i.test(low)) outScores.Kesehatan += 5;
      if (/\b(?:buku|kursus|les\b|kuliah|ukt|spp|sekolah|kampus|ujian|sertifikasi|bootcamp|pelatihan|seminar|workshop|modul|toefl|ielts|tryout|alat\s+tulis|pendidikan)\b/i.test(low)) outScores.Pendidikan += 5;
      if (/\b(?:hiburan|bioskop|xxi|cgv|cinepolis|nonton|film|teater|game|steam\s+(?:wallet|game|diskon)|game\s+steam|mobile\s+legends|free\s+fire|diamond\s+(?:ff|ml|free\s+fire|mobile\s+legends)|konser|karaoke|rekreasi|wahana|kebun\s+binatang|taman\s+safari|dufan|waterpark)\b/i.test(low)) outScores.Hiburan += 5;
      if (/\b(?:investasi|saham|reksadana|obligasi|sukuk|deposito|emas|pegadaian|bitcoin|kripto|crypto)\b/i.test(low)) outScores.Investasi += 6;
      if (/\b(?:hotel|penginapan|villa|resort|homestay|guest\s*house|guesthouse|losmen|airbnb|booking\s+kamar|check\s*in)\b/i.test(low)) outScores.Penginapan += 6;
      if (isTransferOut || /\b(?:bayar\s+(?:gaji|bonus|lembur|komisi)|kasih\s+(?:thr|uang\s+saku)|barbershop|potong\s+rambut|salon|laundry|sedekah|zakat|infak|donasi|kondangan|fotokopi|acara\s+(?:komplek|rt|rw|warga|kantor)|mendadak|servis\s+(?!motor|mobil))\b/i.test(low)) outScores.Lainnya += 6;

      var bestOut = 'Lainnya';
      var bestOutScore = 0;
      Object.keys(outScores).forEach(function (kOut) {
        if (outScores[kOut] > bestOutScore) {
          bestOutScore = outScores[kOut];
          bestOut = kOut;
        }
      });
      var nbOut = scoreTxNaiveBayes('out', raw);
      var mlSourceOut = 'rule';
      var confOut = 0.85;
      if (bestOutScore >= 3) {
        cat = bestOut;
        confOut = nbOut.cat === bestOut ? Math.min(0.99, 0.88 + nbOut.prob * 0.11) : Math.min(0.92, 0.74 + Math.min(bestOutScore, 6) * 0.03);
        mlSourceOut = nbOut.cat === bestOut ? 'hybrid-rule+nb' : 'rule';
      } else if (nbOut.prob >= 0.40 && nbOut.margin >= 0.14) {
        cat = nbOut.cat;
        confOut = nbOut.prob;
        mlSourceOut = 'nb';
      } else {
        cat = 'Lainnya';
        confOut = 0.35;
        mlSourceOut = 'fallback';
      }
    }
  }

  var noteClean = cleanForText
    .replace(/\b(?:rupiah|sebesar|senilai|perak)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  if (noteClean) noteClean = noteClean.charAt(0).toUpperCase() + noteClean.slice(1);

  var debtLblMap = {
    utang: 'Terima Utang',
    piutang: 'Beri Piutang',
    'bayar-utang': 'Bayar Utang',
    'bayar-piutang': 'Terima Piutang'
  };
  var resConf = dir === 'debt' ? 0.94 : (dir === '+' ? (typeof confIn === 'number' ? confIn : 0.85) : (typeof confOut === 'number' ? confOut : 0.85));
  var resSrc = dir === 'debt' ? 'rule' : (dir === '+' ? (typeof mlSourceIn === 'string' ? mlSourceIn : 'rule') : (typeof mlSourceOut === 'string' ? mlSourceOut : 'rule'));
  var domInfo = (dir !== 'debt' && typeof rkStripBrandDomain === 'function')
    ? rkStripBrandDomain(noteClean)
    : { cleanName: noteClean, brandOnlineDomain: '' };
  var finalName = (dir === 'debt' && debtName) ? debtName : (domInfo.cleanName || noteClean);
  var txSign = dir === '+' ? '+' : (dir === 'debt' ? ((debtKind === 'utang' || debtKind === 'bayar-piutang') ? '+' : '-') : '-');
  return {
    raw: raw,
    dir: dir,
    t: txSign,
    amt: amt,
    name: finalName,
    note: finalName,
    cat: dir === 'debt' ? (debtLblMap[debtKind] || 'Utang') : cat,
    isDebt: dir === 'debt',
    debtKind: debtKind,
    debtName: debtName,
    brandOnlineDomain: domInfo.brandOnlineDomain || '',
    confidence: Math.round(resConf * 1000) / 1000,
    mlSource: resSrc
  };
}

function rkParseQuickTxMulti(text, opts) {
  var chunks = rkSplitQuickMultiEntries(text);
  if (!chunks.length) return [];
  return chunks.map(function (ch) {
    return rkParseQuickTxSingle(ch, opts);
  });
}

var RK_RECEIPT_ADDR_LINE_RE = /^\s*(?:jl\.?|jln\.?|jalan|j1\.?|31\.?|il\.?|ji\.?|ruko|blok|rt\.?\s*\d|rw\.?\s*\d|kel\.?|kec\.?|desa|kab\.?|kota|telp|telepon|tlp|wa\b|hp\b|no\.?\s*rek|rekening|terbilang|hormat\s+kami|transfer\s+rekening)\b/i;

function rkIsReceiptAddressLine(rawLn) {
  var ln = String(rawLn || '').trim();
  if (!ln) return false;
  if (RK_RECEIPT_ADDR_LINE_RE.test(ln)) return true;
  if (/^\d{1,2}\.\s*(?:villa|kenangan|mutiara|raya|sudirman|thamrin|diponegoro|gajah|malioboro|gatot|ahmad|soekarno|hatta)\b/i.test(ln)) return true;
  if (/^\d{1,2}\.\s+[a-z]+\s+[a-z]+.*(?:\bruko\b|\bblok\b|\bmansion\b|\bno\.?\s*\d|\b\d{5}\b)/i.test(ln)) return true;
  return false;
}

function rkParseIndoReceiptText(rawText, opts) {
  opts = opts || {};
  var src = String(rawText || '').replace(/\r\n?/g, '\n');
  var lines = src.split('\n').map(function (ln) { return ln.trim(); }).filter(Boolean);
  var fullLow = src.toLowerCase();
  var nonAddrLines = lines.filter(function (ln) { return !rkIsReceiptAddressLine(ln); });
  var brandScanLow = nonAddrLines.join('\n').replace(/\b(?:jl\.?|jln\.?|jalan|j1\.?|31\.?)\s+[^\n,;|]{2,45}/gi, ' ').toLowerCase();
  var brandScanCompact = brandScanLow.replace(/\s+/g, '');

  function normLabelStr(s) {
    var t = String(s || '').toLowerCase();
    for (var pass = 0; pass < 3; pass++) {
t = t
  .replace(/([a-z])0/g, '$1o').replace(/0([a-z])/g, 'o$1')
  .replace(/([a-z])1/g, '$1l').replace(/1([a-z])/g, 'l$1')
  .replace(/([a-z])3/g, '$1e').replace(/3([a-z])/g, 'e$1')
  .replace(/([a-z])4/g, '$1a').replace(/4([a-z])/g, 'a$1')
  .replace(/([a-z])5/g, '$1s').replace(/5([a-z])/g, 's$1')
  .replace(/([a-z])8/g, '$1b').replace(/8([a-z])/g, 'b$1');
    }
    return t;
  }

  function titleCaseWord(w) {
    return w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : '';
  }

  var BRAND_RULES = [
    { re: /\b(?:[diltf1][nrda]?d[o0g]m[ae]r[ae][tl1i]|nd[o0]m[ae]r[ae][tl1i]|[iltf1]nd[o0][mn]arc[o0]|f?erismatat|prismatama|kl[i1]k\s*ind[o0]maret)\b/i, compactRe: /nd[o0]m[ae]r[ae][tl1i!]|d[ae]d[ae]mar[ae][tl1i!]|fr?d[o0]m[ae]r[ae][tl1i!]|1nd[o0]m[ae]r[ae][tl1i!]|ind[o0][mn]arc[o0]|prismatama/, name: 'Indomaret', cat: 'Belanja' },
    { re: /\b(?:alfa[mn][i1l]d[i1l!]|midi\s+utama\s+indonesia)\b/i, compactRe: /alfa[mn][i1l]d[i1l]|alfacare@mu\.co\.id/, name: 'Alfamidi', cat: 'Belanja' },
    { re: /\b(alfamart|sumber\s+alfaria\s+trijaya)\b/i, compactRe: /alfamart|alfaria/, name: 'Alfamart', cat: 'Belanja' },
    { re: /\b(?:ae[o0]n|[a4][ef][o0]n\s+(?:indonesia|store|supermarket|department|dept|mall|pvj|paris|bsd|jgc|sentul|tanjung|deltam)|03[.\s]?220[.\s]?091[.\s]?7)\b/i, compactRe: /ae[o0]n[i1l]nd[o0]nes[i1l]a|@[a4e][efo0]{1,2}n[i1l]nd|ae[o0]nmall|032200917|03220091/, name: 'AEON', cat: 'Belanja' },
    { re: /\bsuper\s*indo\b/i, compactRe: /superindo/, name: 'Superindo', cat: 'Belanja' },
    { re: /\blawson\b/i, compactRe: /lawson/, name: 'Lawson', cat: 'Belanja' },
    { re: /\bfamily\s*mart\b/i, compactRe: /familymart/, name: 'FamilyMart', cat: 'Belanja' },
    { re: /\bcircle\s*k\b/i, compactRe: /circlek/, name: 'Circle K', cat: 'Belanja' },
    { re: /\bmr\.?\s*diy\b/i, compactRe: /mr\.?diy/, name: 'MR.DIY', cat: 'Belanja' },
    { re: /\b(?:hyper[mn]a[rn]t|matahari\s+putra\s+prima|h[il1]c[ao]rd|v[o0]ucher\s*wb)\b|\b\d{4,}\s+hpm\b/i, compactRe: /hyper[mn]a[rn]t|h[il1]card|voucherwb/, name: 'Hypermart', cat: 'Belanja' },
    { re: /\b(transmart|lottemart|ranch\s+market|grand\s+lucky)\b/i, name: null, cat: 'Belanja' },
    { re: /\b(tokopedia|shopee(?!pay)|blibli|lazada|uniqlo|miniso|gramedia)\b/i, name: null, cat: 'Belanja' },
    { re: /\bkopi\s+kenangan\b/i, name: 'Kopi Kenangan', cat: 'Makanan' },
    { re: /\bstarbucks\b/i, name: 'Starbucks', cat: 'Makanan' },
    { re: /\bpoint\s+coffee\b/i, name: 'Point Coffee', cat: 'Makanan' },
    { re: /\bfore+\s+coffee\b/i, name: 'Fore Coffee', cat: 'Makanan' },
    { re: /\bjanji\s+jiwa\b/i, name: 'Janji Jiwa', cat: 'Makanan' },
    { re: /\btomoro(?:\s+coffee)?\b/i, name: 'Tomoro Coffee', cat: 'Makanan' },
    { re: /\broti\s*'?o\b/i, name: 'Roti O', cat: 'Makanan' },
    { re: /\bsushi\s*tei\b/i, name: 'Sushi Tei', cat: 'Makanan' },
    { re: /\bmie\s+gacoan\b/i, name: 'Mie Gacoan', cat: 'Makanan' },
    { re: /\bmcdonald'?s?\b/i, name: "McDonald's", cat: 'Makanan' },
    { re: /\b(kfc|hokben|solaria|mixue|gacoan|marugame|yoshinoya|chatime)\b/i, name: null, cat: 'Makanan' },
    { re: /\b(gofood|grabfood|shopeefood)\b/i, name: null, cat: 'Makanan' },
    { re: /\b(pertamina|spbu|shell|bp\s+akr)\b/i, name: 'SPBU / BBM', cat: 'Transport' },
    { re: /\b(gojek|grab(?!food)|maxim|bluebird|kai|commuter|mrt|lrt|transjakarta|parkir|e-?toll|jasa\s+marga)\b/i, name: null, cat: 'Transport' },
    { re: /\bkimia\s+farma\b/i, name: 'Kimia Farma', cat: 'Kesehatan' },
    { re: /\b(?:k-?24|guardian|watsons|halodoc|apotek|klinik|hospital|rumah\s+sakit)\b/i, name: null, cat: 'Kesehatan' },
    { re: /\b(?:indihome|biznet|pdam|bpjs|pln|listrik|telkom)\b/i, name: null, cat: 'Tagihan rutin' },
    { re: /\b(netflix|spotify|youtube)\b/i, name: null, cat: 'Langganan' },
    { re: /\b(cinema\s*21|xxi|cgv|cinepolis)\b/i, name: null, cat: 'Hiburan' },
    { re: /\b(hotel|penginapan|villa|resort|homestay)\b/i, name: null, cat: 'Penginapan' },
    { re: /\b(?:m[\s\-]?b[co0]a|mybca|bca\s+mobile)\b/i, name: 'm-BCA', cat: 'Lainnya', payApp: true },
    { re: /\b(?:liv[i1]n'?|bank\s+mand[i1]r[i1])\b/i, name: "Livin' Mandiri", cat: 'Lainnya', payApp: true },
    { re: /\b(?:brimo|bank\s+bri)\b/i, name: 'BRImo BRI', cat: 'Lainnya', payApp: true },
    { re: /\b(?:bni\s+mobile|bank\s+bni)\b/i, name: 'BNI Mobile', cat: 'Lainnya', payApp: true },
    { re: /\b(?:bsi\s+mobile|bank\s+syariah)\b/i, name: 'BSI Mobile', cat: 'Lainnya', payApp: true },
    { re: /\bbank\s+jago\b/i, name: 'Bank Jago', cat: 'Lainnya', payApp: true },
    { re: /\bseabank\b/i, name: 'SeaBank', cat: 'Lainnya', payApp: true },
    { re: /\bshopeepay\b/i, name: 'ShopeePay', cat: 'Belanja', payApp: true },
    { re: /\bg[o0][\s\-]?pay\b/i, name: 'GoPay', cat: 'Belanja', payApp: true },
    { re: /\bovo(?:\s+cash)?\b/i, name: 'OVO', cat: 'Belanja', payApp: true },
    { re: /(?:^|\n)\s*dana\s*(?:\n|$)|\bdana\s+(?:indonesia|dompet|saldo|transaksi|berhasil|sukses|qris)\b|\bpembayaran\s+dana\b/i, name: 'DANA', cat: 'Belanja', payApp: true }
  ];

  var hasPhysicalPosCues = /\b(?:items?\s+[tl1i][o0]tal|[tl1i][o0]tal\s*item|sub\s*[tl1i][o0]tal|harga\s*jual|termasuk\s+ppn|dpp\b|ppn\b|tunai\b|kembalian\b|change\b|pembayaran[\s\-]*(?:bca|bni|bri|mandiri)|other\s*debit|kartu\s+no|deskripsi\s+qty|harga\s+[tl1i][o0]tal|kasir|cashier|npwp|voucher)\b/i.test(fullLow);
  function matchBrandRule(txt, comp) {
    for (var b = 0; b < BRAND_RULES.length; b++) {
var r = BRAND_RULES[b];
if (r.payApp && hasPhysicalPosCues) continue;
var mB = txt.match(r.re);
if (!mB && r.compactRe && comp.match(r.compactRe)) mB = [r.name || ''];
if (mB) {
  var nm = r.name || String(mB[0] || '').trim().split(/\s+/).map(titleCaseWord).join(' ');
  if (/^Matahari Putra Prima$/i.test(nm)) nm = 'Hypermart';
  if (/^(?:Pln|Listrik)$/i.test(nm)) nm = 'Listrik PLN';
  return { name: nm, cat: r.cat };
}
    }
    return null;
  }

  function inferCatFromHeaderText(txt, curCat) {
    if (curCat && curCat !== 'Belanja') return curCat;
    if (/\b(sushi|ramen|udon|cafe|kafe|coffee|resto|restoran|bakery|roti|bistro|grill|kitchen|warung\s+makan|kedai\s+kopi|mie|bakso|ayam)\b/i.test(txt)) return 'Makanan';
    if (/\b(hotel|villa|resort|penginapan)\b/i.test(txt)) return 'Penginapan';
    if (/\b(apotek|klinik|farma|hospital)\b/i.test(txt)) return 'Kesehatan';
    if (/\b(listrik|pln|pdam|token|internet|indihome|bpjs)\b/i.test(txt)) return 'Tagihan rutin';
    if (/\b(spbu|bbm|bensin|parkir|tol|tiket|bengkel|motor|mobil|service|servis|spare\s*part|oli|ban|aki|injektor|seal)\b/i.test(txt)) return 'Transport';
    if (/\b(cinema|xxi|cgv|bioskop)\b/i.test(txt)) return 'Hiburan';
    return curCat || 'Belanja';
  }

  function isNoiseMerchantCandidate(rawLn, cleanedLn) {
    var s = String(rawLn || '');
    var c = String(cleanedLn || '');
    if (c.length < 3 || !/[a-zA-Z]{3,}/.test(c)) return true;
    if (/^qris$/i.test(c)) return true;
    if (/^[\d\W]+$/.test(s)) return true;
    if (/\b(selamat\s+datang|struk|nota|bon|receipt|npwp|jl|jln|jalan|telp|telepon|hp|sms|wa|fax|kasir|cashier|tgl|tanggal|jam|no|member|total|harga\s*jual|nominal|jumlah|saldo|ref\s*no|id\s*transaksi|pembayaran|transfer\s*berhasil|tujuan|penerima|pengirim|sumber|berita|catatan|biaya\s*admin|status|rincian|detail|penjualan|pembelian|deskripsi|qty|terima\s+kasih|kartu\s+no|other\s*debit|voucher|discount|sub\s*total)\b/i.test(s)) return true;
    if (/\b\d+\s+\d{1,3}(?:[.,]\d{3})+\b|\b\d{1,3}(?:[.,]\d{3})+\s*$/.test(s.trim())) return true;
    var words = c.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.some(function (w) { return w.length === 1; }) && c.length <= 9) return true;
    if (words.length >= 1 && /^(.)\1+$/.test(words[0])) return true;
    if (/^(?:ores|oras|oresa|pt\s*[a-z]{1,2})$/i.test(c)) return true;
    var hasStoreWord = /\b(?:toko|swalayan|warung|restoran|resto|kedai|cafe|kafe|apotek|klinik|hotel|resort|cinema|xxi|cgv|spbu|market|mart|bakery|salon|barbershop|mall|serba|bengkel|motor|mobil|garage|auto)\b/i.test(c);
    if (!hasStoreWord) {
if (/^[a-z]{2,5}\s+\d{1,2}$/i.test(c)) return true;
if (/\b(?:timur|barat|selatan|utara|pusat)\b/i.test(c)) return true;
if (/^(?:kota|kab\.?|kabupaten|kec\.?|kecamatan|kel\.?|kelurahan)\s+[a-z\s]+$/i.test(c)) return true;
if (/\b(?:bundaran\s*pu|kota\s+legenda|bekasi\s+(?:timur|barat|selatan|utara)|tangerang\s+selatan|jakarta\s+(?:timur|barat|selatan|utara|pusat)|boulevard\s+(?:barat|timur)|bintaro\s+(?:jaya|sektor)|graha\s+raya|cikampek\s+(?:barat|timur)|mustika\s+jaya|karan\s*ta|raya\s+\w+)\b/i.test(c)) return true;
    }
    return false;
  }

  var merchant = '';
  var cat = 'Belanja';
  var brandHit = matchBrandRule(brandScanLow, brandScanCompact);
  if (brandHit) {
    merchant = brandHit.name;
    cat = brandHit.cat;
    if (merchant === 'Hypermart' || merchant === 'Tokopedia') cat = 'Belanja';
  }
  if (!merchant) {
    for (var h = 0; h < Math.min(lines.length, 6); h++) {
var lnH = lines[h];
if (/\b(?:telp?|telepon|npwp|tgl\s*pengukuhan|deskripsi\s+qty|qty\s+harga|harga\s+total)\b/i.test(lnH) ||
    /\b(?:0\d{2,3}[\s\-]?\d{5,}|\d{7,}\s*\/\s*\d{6,})\b/.test(lnH) ||
    /^\s*00[1-9]\b/.test(lnH) ||
    /\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/.test(lnH)) {
  break;
}
var strippedH = lnH.replace(/^\s*(?:merchant|outlet|nama\s*toko|nama\s*merchant)\s*[:\-]?\s*/i, '').replace(/^\s*toko\s*[:\-]\s*/i, '');
var cleanedH = strippedH.replace(/[^a-zA-Z0-9\s.&'-]/g, ' ').replace(/\s+/g, ' ').trim();
if (!isNoiseMerchantCandidate(lnH, cleanedH)) {
  var hasStoreSelf = /\b(?:toko|swalayan|warung|restoran|resto|kedai|cafe|kafe|apotek|klinik|hotel|resort|cinema|xxi|cgv|spbu|market|mart|bakery|salon|barbershop|mall|serba|bengkel|motor|mobil|garage|auto)\b/i.test(cleanedH);
  var nextBlock = ((lines[h + 1] || '') + ' ' + (lines[h + 2] || '')).toLowerCase();
  var nextIsAddrLoc = /\b(?:kota|bekasi|tangerang|jakarta|bandung|surabaya|depok|bogor|semarang|timur|barat|selatan|utara|telp|legenda|deskripsi|qty)\b/i.test(nextBlock) || /\b\d{6,}\b/.test(nextBlock);
  if (!hasStoreSelf && (nextIsAddrLoc || /\b\d{1,3}[.,]\d{3}\b/.test(lines[h + 1] || ''))) continue;
  merchant = cleanedH.split(/\s+/).map(titleCaseWord).join(' ').slice(0, 40);
  cat = inferCatFromHeaderText(cleanedH, cat);
  break;
}
    }
  }
  if (!merchant && /\bqris\b/i.test(fullLow)) merchant = 'QRIS Payment';
  if (!merchant) merchant = 'Struk Belanja';
  if (cat === 'Belanja' && !brandHit) cat = inferCatFromHeaderText(nonAddrLines.slice(0, 12).join(' ').replace(/\b(?:jl\.?|jln\.?|jalan)\s+[^\n,;|]{2,45}/gi, ' '), cat);

  function stripNoiseForNumbers(line) {
    return String(line || '')
.replace(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/g, ' ')
.replace(/\b\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2}\b/g, ' ')
.replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ')
.replace(/\b(?:0\d{7,}|62\d{8,})\b/g, ' ')
.replace(/\bv\.\d+(?:\.\d+)*/gi, ' ')
.replace(/\b\d+\s*%/g, ' ');
  }

  function normalizeOcrAmountToken(tok) {
    var s = String(tok || '')
.replace(/\s*([.,])\s*/g, '$1')
.replace(/\s+/g, '')
.replace(/[.,][-–—]+$/, '')
.replace(/[-–—]+$/, '');
    if (!s) return 0;
    var hasSep = /[.,]/.test(s);
    var digCnt = (s.match(/\d/g) || []).length;
    var letterCnt = (s.match(/[a-zA-Z\u00A3]/g) || []).length;
    var lookalikeOnly = /^[0-9OoDQlISB|\u00A3.,]+$/.test(s);
    var allowLookalike = hasSep && lookalikeOnly && letterCnt <= 5 && digCnt >= 1;
    if (!digCnt || (!allowLookalike && letterCnt > digCnt + 3)) return 0;
    if (!/^[0-9.,]+$/.test(s)) {
if (!hasSep && letterCnt > 3) return 0;
var fixed = s.replace(/[oODQ]/g, '0').replace(/[lI|]/g, '1');
if (hasSep) fixed = fixed.replace(/S/g, '5').replace(/B/g, '8').replace(/\u00A3/g, '6');
if (!/^[0-9.,]+$/.test(fixed)) return 0;
s = fixed;
    }
    if (/^[0-9]+(?:[.,]\d{3})+[.,]00$/.test(s)) {
s = s.slice(0, -3);
    } else if (/[.,]\d{3}$/.test(s) === false && /[.,]00$/.test(s)) {
s = s.slice(0, -3);
    }
    var rawDigits = s.replace(/[^\d]/g, '');
    if (!rawDigits || rawDigits.length > 8) return 0;
    if (/^0/.test(rawDigits) && rawDigits.length >= 4) return 0;
    var n = parseInt(rawDigits, 10);
    return (isFinite(n) && n >= 100 && n <= 50000000) ? n : 0;
  }

  function extractAmountsFromLine(line) {
    if (/\b(npwp|telp?|telepon|phone|sms|wa\b|fax|call\s*center|hotline|kritik|saran|plu|barcode|ref\s*no|id\s*transaksi|trace|trans\s*no|cashier|kasir|v\.\d|pos\s*:)\b/i.test(line)) {
return [];
    }
    var clean = stripNoiseForNumbers(line).replace(/\)\(/g, ') (');
    var re = /(?:^|[\s:=+\/)|])([(\-]?\s*(?:[Rr][Pp]\.?\s*)?)([0-9OoDQlISB|£](?:[0-9OoDQlISB|£]|\s*[.,]\s*){1,18}[0-9OoDQlI|](?:\s*[.,]\s*[0Oo]{2})?)(\s*\))?/g;
    var found = [];
    var m;
    while ((m = re.exec(clean)) !== null) {
var body = m[2] || '';
if (/^0\d{2}$/.test(body.replace(/\s+/g, ''))) continue;
var after = clean.slice(m.index + m[0].length);
if (/^\s*(?:gr|gram|g|kg|ml|l|pcs|x|%|buah|btl|pack|oz|trx)\b/i.test(after)) continue;
var val = normalizeOcrAmountToken(body);
if (!(val > 0)) continue;
var pre = m[1] || '';
var post = m[3] || '';
var isNeg = pre.indexOf('(') >= 0 || pre.indexOf('-') >= 0 || post.indexOf(')') >= 0;
found.push({ val: val, isNeg: isNeg });
    }
    return found;
  }

  function lineIsOnlyAmounts(ln) {
    var s = String(ln || '').trim();
    if (!s) return false;
    var stripped = s.replace(/[(\-rpRp.,\s\dOoDQlI|SB)]/g, '');
    return stripped.length === 0 && extractAmountsFromLine(s).length > 0;
  }

  function classifyLineRole(lnRaw) {
    var n = normLabelStr(lnRaw);
    if (/\b(npwp|telp?|telepon|sms|fax|dpp|tariff|anda\s*hemat|[tl1i][o0]tal\s*(?:hemat|saving|qty)|saldo\s*akhir|ref\s*no|id\s*transaksi)\b/i.test(n)) {
return 'IGNORE';
    }
    if (/\(\s*\d{1,2}[;:.,]\d{2}(?:[:;.,]\d{2})?\s*\)/.test(lnRaw) && /\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/.test(lnRaw)) {
return 'IGNORE';
    }
    if (/\bpajak\b/i.test(n) && /\b(?:price|dpp|tariff)\b/i.test(n)) return 'IGNORE';
    if (/\b(?:change|c[ah]n?ge|k[ef][mnrsdt]{0,2}[bd][ae][li1]?\s*[i1l]?(?:an)?|uang\s*kembali)\b/i.test(n)) return 'CHANGE';
    if (/\b(?:[tl1i][o0]tal\s*payment|bayar\s*tunai|uang\s*tunai|tunal|tunai|tuna|cash(?!back)|tender(?:ed)?|dibayar(?:\s*tunai)?)\b/i.test(n) || /\b[tl]una[i1l]?(?=\s*[:=|\s]\s*(?:rp|[0-9]))/i.test(n) || /\bcah(?=\s*[:=])/i.test(n)) {
return 'TENDER';
    }
    if (/\b(?:grand\s*[tl1i][o0]tal|[tl1i][o0]tal\s*belanja|[tl1i][o0]tal\s*tagihan|[tl1i][o0]tal\s*transaksi|[tl1i][o0]tal\s*amount|net\s*amount|amount\s*due|jumlah\s*harus\s*dibayar|harus\s*dibayar|jumlah\s*(?:bayar|transfer|tagihan|pembayaran)|[tl1i][o0]tal\s*(?:bayar|pembayaran|akhir|debet)|net\s*[tl1i][o0]tal|belanja\s*nett?)\b/i.test(n)) {
return 'TOTAL_STRONG';
    }
    if (/\b(?:\d+\s*)?items\s*[tl1i][o0][rtd][a4][l1i]\b|\b\d+\s*item\s*[tl1i][o0][rtd][a4][l1i]\b/i.test(n)) return 'TOTAL_STRONG';
    if (/\b(harga\s*jual|(?:sub|sup|sp|5ub|5up)\s*[tl1i][o0][rtd][a4e][l1i!]|sub[tl1i][o0][rtd][a4][l1i]|jumlah\s*harga)\b/i.test(n) || (/\b[tl1i][o0][rtd][a4e][l1i!]\b/i.test(n) && /\b(?:ppn|termasu?k|tormask|clean)\b/i.test(n))) return 'SUBTOTAL';
    if (/\b[tl1i][o0]tal\s*item\b/i.test(n)) return 'TOTAL_ITEM';
    if (/\b(diskon|discount|disc|[tl1i][o0]tal\s*disc|potongan|hemat|[vdjp][o0]u?cher|promo|rounddown)\b/i.test(n)) return 'DISCOUNT';
    if (/\b(biaya\s*(?:admin|layanan|transaksi)|service(?:\s*charge)?|svc|pb1|ongkir|admin)\b/i.test(n) || /\bpb1\b/i.test(lnRaw)) return 'FEE';
    if (/\b(?:tax|vat|ppn|pajak)\b/i.test(n)) return 'FEE';
    if (/\b(?:nominal|jumlah)\b/i.test(n) && !/\b(?:item|barang|qty)\b/i.test(n)) return 'DIGITAL_NOMINAL';
    if (/(?:^|[\s\[(|])(?:[tl1i][o0][rtd][a4][l1i]\b|[tl1i][o0][rtd][a4]\)(?=\s|$))/i.test(n) && !/\b[tl1i][o0][rtd][a4][l1i]\s*(?:item|qty|kuantitas|barang|produk|pcs|disc|diskon|hemat|saving|payment|pament|parent|pajak|ppn)\b/i.test(n)) {
return 'TOTAL_PLAIN';
    }
    if (/\btagihan\b/i.test(n) && !/\b(?:no|nomor|id|kode)\s*\.?\s*tagihan\b/i.test(n)) {
return 'TOTAL_PLAIN';
    }
    if (/\bamount\b/i.test(n) && !/\b(?:tax|disc|discount|change|tender|paid|cash|vat|ppn)\s+amount\b/i.test(n)) {
return 'TOTAL_PLAIN';
    }
    if (/\b(?:qris|debit|kredit|non\s*tunai|transfer)\b/i.test(n)) return 'ALT_PAY';
    return 'OTHER';
  }

  var seenSubOrDisc = false;
  var parsedLines = lines.map(function (ln, idx) {
    var role = classifyLineRole(ln);
    if (role === 'SUBTOTAL' || role === 'DISCOUNT') seenSubOrDisc = true;
    var lnForAmt = (role !== 'OTHER' && role !== 'IGNORE' && role !== 'TOTAL_ITEM')
? ln.replace(/(^|[^.,\d])(\d{1,3})\s+(\d{3})(?=$|[^\d.,])/g, '$1$2.$3').replace(/(\d\.\d{3})\s+(\d{3})(?=$|[^\d.,])/g, '$1.$2')
: ln;
    var amts = extractAmountsFromLine(lnForAmt);
    if (!amts.length && (role === 'DISCOUNT' || (seenSubOrDisc && /:\s*\(/.test(lnForAmt)))) {
var fixedDisc = lnForAmt.replace(/([(\-:\s])([1-9SBoO])[oOa0]?[mn]\s*(\)?)$/i, function (_, pre, d1, post) {
  var ch = d1.toUpperCase();
  if (ch === 'S') ch = '5';
  else if (ch === 'B') ch = '8';
  else if (ch === 'O') ch = '0';
  return pre + (/^\d$/.test(ch) && ch !== '0' ? ch : '5') + '00' + (post || ')');
});
if (fixedDisc !== lnForAmt) amts = extractAmountsFromLine(fixedDisc);
    }
    return {
idx: idx,
raw: ln,
role: role,
amts: amts
    };
  });

  // Recover split-column blocks (2+ consecutive label-only summary lines followed by pure amount lines)
  var summaryRoles = { SUBTOTAL: 1, TOTAL_ITEM: 1, DISCOUNT: 1, FEE: 1, TOTAL_STRONG: 1, TOTAL_PLAIN: 1, TENDER: 1, CHANGE: 1, DIGITAL_NOMINAL: 1 };
  for (var si = 0; si < parsedLines.length; si++) {
    if (!summaryRoles[parsedLines[si].role] || parsedLines[si].amts.length) continue;
    var runEnd = si;
    while (runEnd + 1 < parsedLines.length && summaryRoles[parsedLines[runEnd + 1].role] && !parsedLines[runEnd + 1].amts.length) {
runEnd++;
    }
    var labelCount = runEnd - si + 1;
    if (labelCount >= 2) {
var valIdx = runEnd + 1;
var allVals = [];
while (valIdx < parsedLines.length && allVals.length < labelCount && lineIsOnlyAmounts(parsedLines[valIdx].raw)) {
  allVals.push(parsedLines[valIdx].amts);
  valIdx++;
}
if (allVals.length >= 2) {
  for (var kPair = 0; kPair < Math.min(labelCount, allVals.length); kPair++) {
    parsedLines[si + kPair].amts = allVals[kPair];
  }
  si = valIdx - 1;
  continue;
}
    }
    // Single label followed by pure amount line right below it
    if (si + 1 < parsedLines.length && lineIsOnlyAmounts(parsedLines[si + 1].raw) && !summaryRoles[parsedLines[si + 1].role]) {
parsedLines[si].amts = parsedLines[si + 1].amts;
    }
  }

  var tenderAmt = 0;
  var tenderIdx = -1;
  var changeAmt = 0;
  var hasChange = false;
  var changeIdx = -1;
  var subtotalAmt = 0;
  var subtotalIdx = -1;
  var totalItemAmt = 0;
  var totalItemIdx = -1;
  var digitalNomAmt = 0;
  var digitalFeeAmt = 0;
  var totalCandidates = [];
  var altPayCandidates = [];

  for (var i = 0; i < parsedLines.length; i++) {
    var pl = parsedLines[i];
    var posAmts = pl.amts.filter(function (a) { return !a.isNeg; });
    var lastPos = posAmts.length ? posAmts[posAmts.length - 1].val : 0;

    if (pl.role === 'TENDER' && lastPos > 0) {
tenderAmt = Math.max(tenderAmt, lastPos);
tenderIdx = i;
    } else if (pl.role === 'CHANGE') {
hasChange = true;
changeIdx = i;
if (lastPos > 0) changeAmt = lastPos;
    } else if (pl.role === 'SUBTOTAL' && lastPos > 0) {
subtotalAmt = lastPos;
subtotalIdx = i;
    } else if (pl.role === 'TOTAL_ITEM' && lastPos >= 1000) {
totalItemAmt = lastPos;
totalItemIdx = i;
    } else if (pl.role === 'TOTAL_STRONG' && lastPos > 0) {
totalCandidates.push({ idx: i, val: lastPos, strength: 30, raw: pl.raw });
    } else if (pl.role === 'TOTAL_PLAIN' && lastPos > 0) {
totalCandidates.push({ idx: i, val: lastPos, strength: 10, raw: pl.raw });
    } else if (pl.role === 'DIGITAL_NOMINAL' && lastPos > 0) {
digitalNomAmt = lastPos;
    } else if (pl.role === 'FEE' && lastPos > 0 && /admin/i.test(pl.raw)) {
digitalFeeAmt = lastPos;
    } else if (pl.role === 'ALT_PAY' && lastPos > 0) {
if (lastPos < 10000 && i + 1 < parsedLines.length) {
  var nxtAmts = parsedLines[i + 1].amts.filter(function (ax) { return !ax.isNeg && ax.val > lastPos * 10; });
  for (var nxA = nxtAmts.length - 1; nxA >= 0; nxA--) {
    if (String(nxtAmts[nxA].val).slice(-String(lastPos).length) === String(lastPos)) {
      lastPos = nxtAmts[nxA].val;
      break;
    }
  }
}
altPayCandidates.push({ idx: i, val: lastPos, raw: pl.raw });
    }
  }

  var effectiveSubIdx = subtotalIdx >= 0 ? subtotalIdx : totalItemIdx;
  var effectiveSubAmt = subtotalAmt > 0 ? subtotalAmt : totalItemAmt;
  var postSubDisc = 0;
  var postSubFee = 0;
  if (effectiveSubIdx >= 0) {
    var stopSumIdx = parsedLines.length;
    if (tenderIdx > effectiveSubIdx) stopSumIdx = Math.min(stopSumIdx, tenderIdx);
    if (changeIdx > effectiveSubIdx) stopSumIdx = Math.min(stopSumIdx, changeIdx);
    for (var ksIdx = effectiveSubIdx + 1; ksIdx < parsedLines.length; ksIdx++) {
var pks = parsedLines[ksIdx];
if (pks.role === 'TOTAL_STRONG' || pks.role === 'TOTAL_PLAIN' || pks.role === 'ALT_PAY' || /\b(?:dpp|other\s*debit|pembayaran)\b/i.test(pks.raw)) {
  stopSumIdx = Math.min(stopSumIdx, ksIdx);
  break;
}
    }
    for (var j = effectiveSubIdx + 1; j < stopSumIdx; j++) {
var pj = parsedLines[j];
if (pj.role === 'IGNORE' || pj.role === 'TOTAL_STRONG' || pj.role === 'TOTAL_PLAIN') continue;
if (!pj.amts.length) continue;
var negs = pj.amts.filter(function (a) { return a.isNeg; });
var pos = pj.amts.filter(function (a) { return !a.isNeg; });
if (negs.length) {
  negs.forEach(function (t) { postSubDisc += t.val; });
} else if (pj.role === 'DISCOUNT' && pos.length) {
  var posVal = pos[pos.length - 1].val;
  var isRoundDownPos = /round\s*down|rounc/i.test(pj.raw) && posVal >= 1000;
  if (posVal < effectiveSubAmt * 0.9 && !isRoundDownPos) {
    postSubDisc += posVal;
  }
} else if (pj.role === 'FEE' && pos.length) {
  postSubFee += pos[pos.length - 1].val;
}
    }
  }

  var calcFromCash = (tenderAmt > 0 && hasChange && tenderAmt >= changeAmt) ? (tenderAmt - changeAmt) : 0;
  var calcFromSub = (effectiveSubAmt > 0) ? (effectiveSubAmt - postSubDisc + postSubFee) : 0;

  // Recover skew-shifted change amount (e.g. CHANGE value shifted onto adjacent TOTAL PAYMENT line leaving CHANGE line empty)
  if (tenderAmt > 0 && hasChange && changeAmt === 0 && changeIdx >= 0) {
    var shiftStart = Math.max(0, changeIdx - 2);
    var shiftEnd = Math.min(parsedLines.length - 1, changeIdx + 1);
    for (var shI = shiftStart; shI <= shiftEnd && !changeAmt; shI++) {
if (shI === changeIdx) continue;
var psSh = parsedLines[shI];
if (psSh.role === 'IGNORE' || psSh.role === 'TOTAL_STRONG' || psSh.role === 'SUBTOTAL') continue;
for (var aiS = 0; aiS < psSh.amts.length; aiS++) {
  var candShift = psSh.amts[aiS].val;
  if (psSh.amts[aiS].isNeg || !(candShift >= 100 && candShift < tenderAmt * 0.85)) continue;
  var testTotal = tenderAmt - candShift;
  if (testTotal < 100) continue;
  var agreesSub = calcFromSub > 0 && Math.abs(testTotal - calcFromSub) <= 100;
  var agreesLine = parsedLines.some(function (plChk, idxChk) {
    return idxChk !== shI && plChk.role !== 'IGNORE' && plChk.amts.some(function (ax) {
      return !ax.isNeg && Math.abs(ax.val - testTotal) <= 100;
    });
  });
  if (agreesSub || agreesLine) {
    changeAmt = candShift;
    calcFromCash = testTotal;
    break;
  }
}
    }
  }

  // Filter out candidates equal to tender when non-zero change proves tender > total, or header <500 noise when >=1000 summary exists
  var hasLargerSummary = effectiveSubAmt >= 1000 || altPayCandidates.some(function (a) { return a.val >= 1000; });
  var filteredCandidates = totalCandidates.filter(function (c) {
    if (tenderAmt > 0 && hasChange && changeAmt > 0 && c.val === tenderAmt) return false;
    if (hasLargerSummary && c.val < 500 && c.idx < Math.floor(parsedLines.length * 0.45)) return false;
    return true;
  });

  var totalAmt = 0;
  var matchedLine = '';
  var isEstimate = false;
  var arithVerified = false;

  if (filteredCandidates.length) {
    var bestScore = -1;
    var bestCand = null;
    filteredCandidates.forEach(function (c) {
var sc = c.strength + (c.idx * 0.01);
if (calcFromCash > 0 && Math.abs(c.val - calcFromCash) <= 100) sc += 100;
if (calcFromSub > 0 && Math.abs(c.val - calcFromSub) <= 100) sc += 80;
if (sc > bestScore) {
  bestScore = sc;
  bestCand = c;
}
    });
    if (bestCand) {
totalAmt = bestCand.val;
matchedLine = bestCand.raw;
if ((calcFromCash > 0 && Math.abs(totalAmt - calcFromCash) <= 100) || (calcFromSub > 0 && Math.abs(totalAmt - calcFromSub) <= 100)) {
  arithVerified = true;
}
    }
  }

  function isDigitSubseq(subS, fullS) {
    var iS = 0;
    for (var ks = 0; ks < fullS.length && iS < subS.length; ks++) {
if (fullS.charAt(ks) === subS.charAt(iS)) iS++;
    }
    return iS === subS.length;
  }

  // Cross-check if candidate contradicted cash math cleanly (e.g. garbled/dropped digit on TOTAL while Tunai - Kembalian agrees or proves truncated total)
  if (calcFromCash >= 100 && hasChange && changeAmt > 0 && tenderAmt > changeAmt) {
    if (calcFromSub > 0 && Math.abs(calcFromCash - calcFromSub) <= 100) {
if (!totalAmt || Math.abs(totalAmt - calcFromCash) > 100) {
  totalAmt = calcFromCash;
  matchedLine = 'Verifikasi Tunai - Kembalian';
  isEstimate = false;
}
arithVerified = true;
    } else if (totalAmt > 0 && Math.abs(totalAmt - calcFromCash) > 100 && (totalAmt < calcFromCash * 0.5 || isDigitSubseq(String(totalAmt), String(calcFromCash)))) {
totalAmt = calcFromCash;
matchedLine = 'Verifikasi Tunai - Kembalian';
isEstimate = false;
arithVerified = true;
    }
  }
  if (calcFromSub >= 100 && effectiveSubAmt > 0 && postSubDisc > 0 && totalAmt > 0 && totalAmt < 5000 && totalAmt < calcFromSub * 0.5 && isDigitSubseq(String(totalAmt), String(calcFromSub))) {
    totalAmt = calcFromSub;
    matchedLine = 'Verifikasi Subtotal - Diskon';
    isEstimate = false;
    arithVerified = true;
  }

  // Garbled label recovery when no TOTAL line matched but Tunai - Kembalian is coherent on a summary line
  if (!(totalAmt > 0) && calcFromCash >= 100) {
    var matchInSummary = false;
    for (var si2 = 0; si2 < parsedLines.length; si2++) {
var ps2 = parsedLines[si2];
if (ps2.role === 'TENDER' || ps2.role === 'CHANGE' || ps2.role === 'IGNORE') continue;
if (ps2.amts.some(function (a) { return !a.isNeg && Math.abs(a.val - calcFromCash) <= 100; })) {
  matchInSummary = true;
  matchedLine = ps2.raw;
  break;
}
    }
    if (matchInSummary || (effectiveSubAmt > 0 && calcFromCash <= effectiveSubAmt + postSubFee + 100)) {
totalAmt = calcFromCash;
if (!matchedLine) matchedLine = 'Tunai - Kembalian';
isEstimate = false;
arithVerified = true;
    }
  }

  // Payment-block triple invariant (B - C = A) when TOTAL label is missing/garbled
  if (!(totalAmt > 0) && tenderAmt > 0 && tenderIdx >= 0) {
    var pbStart = Math.max(0, tenderIdx - 1);
    var pbEnd = Math.min(parsedLines.length - 1, tenderIdx + 3);
    for (var pbI = pbStart; pbI <= pbEnd && !(totalAmt > 0); pbI++) {
if (pbI === tenderIdx) continue;
var psPb = parsedLines[pbI];
if (psPb.role === 'IGNORE' || psPb.role === 'SUBTOTAL') continue;
for (var aiP = 0; aiP < psPb.amts.length && !(totalAmt > 0); aiP++) {
  var cPb = psPb.amts[aiP].val;
  if (psPb.amts[aiP].isNeg || !(cPb >= 100 && cPb < tenderAmt * 0.85)) continue;
  var tCand = tenderAmt - cPb;
  if (tCand < 1000) continue;
  var hitBefore = parsedLines.some(function (plB, idxB) {
    return idxB < tenderIdx && plB.role !== 'IGNORE' && plB.amts.some(function (ab) {
      return !ab.isNeg && Math.abs(ab.val - tCand) <= 100;
    });
  });
  if (hitBefore) {
    totalAmt = tCand;
    matchedLine = 'Verifikasi Pembayaran';
    isEstimate = false;
    arithVerified = true;
  }
}
    }
  }

  if (!(totalAmt > 0) && tenderAmt === 0) {
    var sumAmts = [];
    for (var saI = 0; saI < parsedLines.length; saI++) {
var plSa = parsedLines[saI];
if (plSa.role === 'IGNORE') continue;
var posSa = plSa.amts.filter(function (a) { return !a.isNeg && a.val >= 100; });
if (posSa.length === 1) sumAmts.push({ idx: saI, val: posSa[0].val });
    }
    var tailAmts = sumAmts.slice(-8);
    for (var iA = 0; iA < tailAmts.length && !(totalAmt > 0); iA++) {
var pA = tailAmts[iA];
if (pA.val < 1000) continue;
for (var iB = iA + 1; iB < tailAmts.length && !(totalAmt > 0); iB++) {
  var pB = tailAmts[iB];
  if (pB.val <= pA.val) continue;
  for (var iC = iB + 1; iC < tailAmts.length && !(totalAmt > 0); iC++) {
    var pC = tailAmts[iC];
    if (pC.idx - pA.idx <= 4 && pC.val >= 100 && Math.abs((pB.val - pC.val) - pA.val) <= 100) {
      totalAmt = pA.val;
      matchedLine = 'Verifikasi Ringkasan Pembayaran';
      isEstimate = false;
      arithVerified = true;
    }
  }
}
    }
  }

  // Digital transfer receipt (Nominal + Admin, no explicit Total Transaksi line)
  if (!(totalAmt > 0) && digitalNomAmt > 0) {
    totalAmt = digitalNomAmt + digitalFeeAmt;
    matchedLine = 'Nominal + Biaya Admin';
    isEstimate = false;
  }

  // Cut-off receipt estimate (or confirmed when payment line / OtherDebit agrees)
  if (!(totalAmt > 0) && effectiveSubAmt > 0) {
    var targetSub = calcFromSub > 0 ? calcFromSub : effectiveSubAmt;
    var confirmedAp = null;
    for (var apI = 0; apI < altPayCandidates.length; apI++) {
if (Math.abs(altPayCandidates[apI].val - targetSub) <= 100) {
  confirmedAp = altPayCandidates[apI];
  break;
}
    }
    totalAmt = confirmedAp ? confirmedAp.val : targetSub;
    if (confirmedAp) {
matchedLine = confirmedAp.raw;
isEstimate = false;
arithVerified = true;
    } else {
matchedLine = parsedLines[effectiveSubIdx] ? parsedLines[effectiveSubIdx].raw : 'Subtotal / Harga Jual';
isEstimate = true;
    }
  }

  // Pre-DPP summary recovery (for blurred Hypermart/POS totals immediately above DPP line when label is garbled)
  if (!(totalAmt > 0)) {
    var dppIdx = -1;
    for (var dpI = parsedLines.length - 1; dpI >= 2; dpI--) {
if (/\bdpp\b/i.test(parsedLines[dpI].raw)) { dppIdx = dpI; break; }
    }
    if (dppIdx >= 2) {
for (var bk = dppIdx - 1; bk >= Math.max(0, dppIdx - 3); bk--) {
  var pBk = parsedLines[bk];
  if (pBk.role === 'IGNORE' || pBk.role === 'DISCOUNT' || /^\s*\d{6,}\s+/.test(pBk.raw)) continue;
  var bkPos = pBk.amts.filter(function (a) { return !a.isNeg && a.val >= 1000; });
  if (bkPos.length) {
    totalAmt = bkPos[bkPos.length - 1].val;
    matchedLine = pBk.raw;
    isEstimate = false;
    break;
  }
}
    }
  }

  // Last resort alternate payment line (QRIS/Debit/Transfer)
  if (!(totalAmt > 0) && altPayCandidates.length) {
    var ap = altPayCandidates[altPayCandidates.length - 1];
    totalAmt = ap.val;
    matchedLine = ap.raw;
    isEstimate = true;
  }

  var _baseToday = opts.today || (typeof todayISO === 'function' ? todayISO() : new Date().toISOString().slice(0, 10));
  var dateIso = _baseToday;
  var dateM = src.match(/\b(\d{2})[\/.\-](\d{2})[\/.\-](\d{2,4})\b/);
  if (dateM) {
    var dd = parseInt(dateM[1], 10);
    var mm = parseInt(dateM[2], 10);
    var yy = parseInt(dateM[3], 10);
    if (yy < 100) yy += 2000;
    if (yy >= 2020 && yy <= 2100 && mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
var candIso = yy + '-' + String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
if (candIso.slice(0, 4) === _baseToday.slice(0, 4)) dateIso = candIso;
    }
  }

  var parsedItems = rkExtractReceiptItemsFromText(src, totalAmt);
  var adj = rkExtractReceiptAdjustments(parsedLines, postSubDisc, postSubFee, parsedItems, totalAmt);
  if (parsedItems.length >= 2 && totalAmt > 0 && adj.discount === 0 && adj.tax === 0) {
    var itemsSum = parsedItems.reduce(function (acc, it) { return acc + (Number(it.amt) || 0); }, 0);
    if (itemsSum > 0 && itemsSum !== totalAmt && !hasChange && Math.abs(totalAmt - itemsSum) / itemsSum <= 0.15) {
      if (tenderAmt === 0 || Math.abs(tenderAmt - itemsSum) / itemsSum <= 0.05) {
        totalAmt = itemsSum;
        arithVerified = true;
      }
    }
  }

  return {
    total: totalAmt,
    amt: totalAmt,
    discount: adj.discount,
    tax: adj.tax,
    merchant: merchant.slice(0, 40),
    cat: cat,
    dir: '-',
    date: dateIso,
    isEstimate: isEstimate,
    brandMatched: Boolean(brandHit),
    arithVerified: Boolean(arithVerified),
    matchedLine: matchedLine,
    paymentHint: rkExtractReceiptPaymentHint(src),
    items: parsedItems,
    sub: totalAmt > 0
      ? (isEstimate ? 'Estimasi dari Harga Jual · cek ulang' : 'Hasil baca struk')
      : 'Nominal belum terbaca otomatis'
  };
}

function rkExtractReceiptAdjustments(parsedLines, postSubDisc, postSubFee, parsedItems, totalAmt) {
  var disc = Math.max(0, Number(postSubDisc) || 0);
  var tax = Math.max(0, Number(postSubFee) || 0);
  if (disc === 0) {
    var totalDiscVal = 0;
    var sumDiscVal = 0;
    for (var i = 0; i < parsedLines.length; i++) {
      var pl = parsedLines[i];
      if (pl.role !== 'DISCOUNT' || !pl.amts || !pl.amts.length) continue;
      var negs = pl.amts.filter(function (a) { return a.isNeg; });
      var pos = pl.amts.filter(function (a) { return !a.isNeg; });
      var val = negs.length ? negs[negs.length - 1].val : (pos.length ? pos[pos.length - 1].val : 0);
      if (!(val > 0) || (/round\s*down|rounc/i.test(pl.raw) && val >= 1000)) continue;
      if (/\b(?:total\s*disc(?:ount)?|total\s*diskon|total\s*potongan)\b/i.test(pl.raw)) totalDiscVal = val;
      else sumDiscVal += val;
    }
    disc = totalDiscVal > 0 ? totalDiscVal : sumDiscVal;
  }
  if (tax === 0) {
    for (var j = 0; j < parsedLines.length; j++) {
      var pf = parsedLines[j];
      if (pf.role !== 'FEE' || !pf.amts || !pf.amts.length) continue;
      if (/\b(?:termasuk|incl|included|dpp)\b/i.test(pf.raw)) continue;
      var fPos = pf.amts.filter(function (a) { return !a.isNeg && a.val > 0; });
      if (fPos.length) tax += fPos[fPos.length - 1].val;
    }
  }
  if (tax > 0 && Array.isArray(parsedItems) && parsedItems.length > 0 && totalAmt > 0) {
    var itemsSum = parsedItems.reduce(function (acc, it) { return acc + (Number(it.amt) || 0); }, 0);
    if (itemsSum === totalAmt) tax = 0;
  }
  return { discount: Math.max(0, Math.round(disc)), tax: Math.max(0, Math.round(tax)) };
}

function rkFormatPaymentHint(raw) {
  var low = String(raw || '').trim().toLowerCase();
  var map = {
    cash: 'Tunai', tunai: 'Tunai', bca: 'BCA', bri: 'BRI', bni: 'BNI',
    mandiri: 'Mandiri', bsi: 'BSI', cimb: 'CIMB', danamon: 'Danamon',
    permata: 'Permata', ocbc: 'OCBC', jago: 'Jago', jenius: 'Jenius',
    blu: 'blu', seabank: 'SeaBank', ovo: 'OVO', gopay: 'GoPay',
    dana: 'DANA', shopeepay: 'ShopeePay', linkaja: 'LinkAja', qris: 'QRIS'
  };
  return map[low] || String(raw || '').trim();
}

function rkExtractReceiptPaymentHint(rawText) {
  var src = String(rawText || '');
  var payNames = '(bca|bri|bni|mandiri|bsi|cimb|danamon|permata|ocbc|jago|jenius|blu|seabank|ovo|gopay|dana|shopeepay|linkaja|qris|tunai|cash)';
  var m = src.match(new RegExp('\\b(?:transfer(?:\\s+(?:ke|via|rekening|bank))?|rekening|rek\\.?|bank|debit|kredit|kartu|via|pakai|bayar|metode(?:\\s+bayar)?)\\s*[:\\-]?\\s*' + payNames + '\\b', 'i'));
  if (m) return rkFormatPaymentHint(m[1]);
  var mFrag = src.match(new RegExp('(?:ansfer|ening|rekening|transfer|debit|kredit|bank|kartu)\\b[^\\n]{0,18}\\b' + payNames + '\\b', 'i'));
  if (mFrag) return rkFormatPaymentHint(mFrag[1]);
  if (/\b(?:uang\s+tunai|tunai|tuna)\b/i.test(src)) return 'Tunai';
  return '';
}

function rkParseQtyPriceLine(ln) {
  var s = String(ln || '').trim();
  if (!s) return null;
  var m = s.match(/^(?:[0-9]{1,2}\s*[xX×%]|[iItT1l|][xX×%]|[xX×]|[1][4]|[0-9]{1,2})\s*(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{4,7})(?:\s+(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{4,7}))?$/i);
  if (!m) return null;
  var n1 = Math.round(parseInt(m[1].replace(/[^\d]/g, ''), 10) || 0);
  var n2 = m[2] ? Math.round(parseInt(m[2].replace(/[^\d]/g, ''), 10) || 0) : n1;
  if (!(n2 > 0)) return null;
  var qRaw = s.split(/\s+/)[0];
  var qty = /^[0-9]+[xX×]$/.test(qRaw) ? qRaw.toLowerCase() : '1x';
  return { qty: qty, unitPrice: n1 > 0 ? n1 : n2, amt: n2 };
}

function rkIsReceiptProductNameLine(ln, skipRe) {
  var s = String(ln || '').trim();
  if (s.length < 3 || !/[a-zA-Z]{2,}/.test(s)) return false;
  if (skipRe.test(s) || rkIsReceiptAddressLine(s)) return false;
  if (/\b\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\b/.test(s)) return false;
  if (/^(?:alfamart|alfamidi|indomaret|superindo|belanja\s+puas|harga\s+pas|barang\s+yang\s+sudah|b?isa\s+dikembalikan|tidak\s+b|lunas|nama\s+barang|service\s*&|bengkel|nota\b|merk\s*\/|no\.?\s*pol|kepada\s+yth|banyak\s*nya)/i.test(s)) return false;
  if (/[-=_*]{4,}/.test(s) || /(?:rp\.?\s*)?(?:\d{1,3}(?:[.,]\d{3})+|\d{4,7})$/i.test(s)) return false;
  if (rkParseQtyPriceLine(s)) return false;
  return true;
}

function rkExtractReceiptItemsFromText(rawText, totalAmt) {
  var skipRe = /^(?:total|tota[)\]]|grand\s*total|sub\s*total|subtotal|tunai|tuna|cash|kembalian|change|kembali|ppn|dpp|pajak|tax|pb1|service\s*charge|svc|ongkir|biaya\s*(?:admin|layanan|transaksi)|diskon|discount|voucher|hemat|bayar|pembayaran|kartu|qris|debit|transfer|saldo|tanggal|tgl|kasir|no\.?\s*nota|nota|invoice|order|terima\s*kasih|thank\s*you)(?:\b|\s|$)/i;
  var stopRe = /^(?:total|tota[)\]]|grand\s*total|tunai|tuna|cash|kembalian|pembayaran)(?:\b|\s|$)/i;
  var lines = String(rawText || '').replace(/\r\n?/g, '\n').split('\n').map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  var out = [];
  for (var i = 0; i < lines.length && out.length < 30; i++) {
    var ln = lines[i].replace(/\s+[|Il]\s*$/, '').trim();
    if (out.length > 0 && stopRe.test(ln)) break;
    if (ln.length < 3 || skipRe.test(ln) || rkIsReceiptAddressLine(ln)) continue;
    if (/\b\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\b/.test(ln)) continue;
    if (rkIsReceiptProductNameLine(ln, skipRe) && i + 1 < lines.length) {
      var qp = rkParseQtyPriceLine(lines[i + 1].replace(/\s+[|Il]\s*$/, '').trim());
      if (qp && (!(totalAmt > 0) || qp.amt <= totalAmt * 1.05)) {
        out.push({ name: ln.slice(0, 40), qty: qp.qty, unitPrice: qp.unitPrice, amt: qp.amt });
        i += 1;
        continue;
      }
    }
    if (rkParseQtyPriceLine(ln)) continue;
    var rowM = ln.match(/^(.{2,38}?)\s+(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{4,7})$/i);
    if (!rowM) continue;
    var nameRaw = rowM[1].replace(/[:\-]+$/, '').trim();
    if (!nameRaw || skipRe.test(nameRaw) || !/[a-zA-Z]{2,}/.test(nameRaw) || /^(?:[0-9]{1,2}|[it1l]?[x×%]|x)$/i.test(nameRaw)) continue;
    var amt = Math.round(parseInt(rowM[2].replace(/[^\d]/g, ''), 10) || 0);
    if (!(amt > 0) || (totalAmt > 0 && amt > totalAmt * 1.05)) continue;
    var qtyM = nameRaw.match(/^(\d+)\s*[xX×]\s*(.+)$/);
    var qty = qtyM ? (qtyM[1] + 'x') : '1x';
    var cleanName = (qtyM ? qtyM[2] : nameRaw).trim().slice(0, 40);
    if (cleanName) out.push({ name: cleanName, qty: qty, unitPrice: amt, amt: amt });
  }
  return out;
}

function rkReconcileReceiptItems(rawItems, total, opts) {
  opts = opts || {};
  var list = (Array.isArray(rawItems) ? rawItems : [])
    .map(function (it) {
      return {
        name: String((it && it.name) || '').trim().slice(0, 40),
        amt: Math.max(0, Math.round(Number(it && it.amt) || 0)),
      };
    })
    .filter(function (it) { return it.name && it.amt > 0; });
  if (list.length < 2) return list;
  var sum = list.reduce(function (acc, it) { return acc + it.amt; }, 0);
  var diff = total - sum;
  if (diff > 0) {
    list.push({ name: Number(opts.tax) > 0 ? 'Pajak / Layanan' : 'Biaya Lain / Ongkir', amt: diff });
    return list;
  }
  if (diff < 0 && sum > 0) {
    var scaled = list.map(function (it) {
      var exact = (it.amt * total) / sum;
      var floored = Math.max(1, Math.floor(exact));
      return { name: it.name, amt: floored, frac: exact - Math.floor(exact) };
    });
    var rem = total - scaled.reduce(function (acc, it) { return acc + it.amt; }, 0);
    var idxs = scaled.map(function (_, i) { return i; });
    idxs.sort(function (a, b) { return rem >= 0 ? (scaled[b].frac - scaled[a].frac) : (scaled[a].frac - scaled[b].frac); });
    for (var k = 0; k < idxs.length && rem !== 0; k++) {
      var idx = idxs[k];
      if (rem > 0) { scaled[idx].amt += 1; rem -= 1; }
      else if (scaled[idx].amt > 1) { scaled[idx].amt -= 1; rem += 1; }
    }
    return scaled.map(function (it) { return { name: it.name, amt: it.amt }; });
  }
  return list;
}

function rkBuildReceiptSavedTransactions(receipt, opts) {
  opts = opts || {};
  var rc = receipt || {};
  var total = Math.max(0, Math.round(Number(rc.total != null ? rc.total : rc.amt) || 0));
  if (!(total > 0)) return [];
  var dir = rc.dir === '+' ? '+' : '-';
  var cat = String(rc.cat || (dir === '+' ? 'Lainnya' : 'Belanja')).trim() || 'Belanja';
  var merchant = String(rc.merchant || rc.note || 'Struk Belanja').trim().slice(0, 40) || 'Struk Belanja';
  var dIso = String(rc.date || '').slice(0, 10);
  var cardId = String(opts.cardId || '');
  var nowTs = Number(opts.nowTs) || Date.now();
  var items = rkReconcileReceiptItems(rc.items, total, { tax: Number(rc.tax) || 0 });

  if (items.length <= 1) {
    return [{
      id: 't' + nowTs.toString(36) + Math.random().toString(36).slice(2, 5),
      d: dIso,
      t: dir,
      amt: total,
      cat: cat,
      note: merchant,
      brandMode: 'auto',
      cardId: cardId,
      apkCardSource: true,
      realized: true,
      apkRecordedAt: nowTs,
    }];
  }
  var gid = String(opts.gidPrefix || 'bg-rcp-') + nowTs.toString(36);
  return items.map(function (it, idx) {
    return {
      id: 't' + (nowTs + idx).toString(36) + Math.random().toString(36).slice(2, 5),
      d: dIso,
      t: dir,
      amt: it.amt,
      cat: cat,
      note: it.name,
      brandMode: 'auto',
      cardId: cardId,
      batchGroupId: gid,
      apkCardSource: true,
      realized: true,
      apkRecordedAt: nowTs + (items.length - idx),
    };
  });
}

function rkEscRe(s) {
  return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function rkCardBankMeta(card) {
  var c = card || {};
  var rawBank = String(c.bank || c.bankId || '').trim();
  var bankKey = String(c.bankId || rawBank || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  var isCash = !!(c.isCash || c.kind === 'cash' || bankKey === 'tunai' || bankKey === 'cash');
  var bankLabel = rawBank ? (rawBank.length <= 4 ? rawBank.toUpperCase() : rawBank) : (bankKey ? bankKey.toUpperCase() : 'Kartu');
  if (bankKey === 'bca' || bankKey === 'bri' || bankKey === 'bni' || bankKey === 'bsi' || bankKey === 'btn' || bankKey === 'cimb' || bankKey === 'ocbc') {
    bankLabel = bankKey.toUpperCase();
  }
  var aliasLow = String(c.alias || '').trim().toLowerCase().replace(/\s+/g, ' ');
  var genericTier = { debit: 1, gpn: 1, visa: 1, mastercard: 1, kartu: 1, tahapan: 1, bank: 1, bca: 1, bri: 1, bni: 1, mandiri: 1, bsi: 1, cimb: 1 };
  var rawTier = [c.tierName, c.tierId, c.label].filter(Boolean).join(' ').toLowerCase().replace(/[-_]+/g, ' ');
  var tierTokens = [];
  rawTier.split(/\s+/).forEach(function (tok) {
    if (tok.length >= 3 && !genericTier[tok] && tierTokens.indexOf(tok) < 0) tierTokens.push(tok);
  });
  return {
    isCash: isCash,
    bankKey: isCash ? 'tunai' : bankKey,
    bankLabel: isCash ? 'Tunai' : bankLabel,
    aliasLow: aliasLow,
    tierTokens: tierTokens,
    last4: String(c.last4 || '').replace(/\D/g, '').slice(-4)
  };
}

var RK_CARD_PREP_PAT = '(?:(?:(?:bayar|byr|dibayar|beli|bl|transfer|tf)\\s+)?(?:via|pakai|pake|make|dari|lewat|menggunakan|kartu|debit|rek|rekening)(?:\\s+(?:bank|kartu|debit|rek|rekening))?|(?:bank|kartu|debit|rek|rekening))';

function rkStripCardSpan(seg, start, end) {
  var left = String(seg || '').slice(0, start)
    .replace(/\s+(?:(?:bayar|byr|dibayar|beli|bl|transfer|tf)\s+)?(?:via|pakai|pake|make|dari|lewat|menggunakan|kartu|debit|rek|rekening)(?:\s+(?:bank|kartu|debit|rek|rekening))?\s*$/i, '')
    .replace(/\s+(?:bank|kartu|debit|rek|rekening)\s*$/i, '');
  var right = String(seg || '').slice(end);
  var out = (left + ' ' + right).replace(/\s+/g, ' ').trim();
  return out.replace(/\s+(?:(?:bayar|byr|dibayar|beli|bl|transfer|tf)\s+)?(?:via|pakai|pake|make|dari|lewat|menggunakan)$/i, '').replace(/^[,.;:\s]+|[,.;:\s]+$/g, '').trim();
}

function rkTryMatchLast4(seg, metas) {
  for (var i = 0; i < metas.length; i++) {
    var m = metas[i];
    if (!m.last4 || m.last4.length !== 4) continue;
    var parts = ['(?:' + RK_CARD_PREP_PAT + '\\s+)?'];
    if (m.bankKey && !m.isCash) parts.push('(?:' + rkEscRe(m.bankKey) + '\\s+)?');
    if (m.aliasLow) parts.push('(?:' + rkEscRe(m.aliasLow) + '\\s+)?');
    parts.push(rkEscRe(m.last4));
    var re = new RegExp('(?:^|[\\s,(])(' + parts.join('') + ')(?![.,]\\d|\\s*(?:rb|ribu|k|jt|juta|perak|rupiah)\\b)(?=$|[\\s,.)])', 'i');
    var hit = seg.match(re);
    if (!hit) continue;
    var rawPos = seg.toLowerCase().indexOf(hit[1].toLowerCase(), Math.max(0, hit.index || 0));
    var before = rawPos > 0 ? seg.slice(Math.max(0, rawPos - 4), rawPos).toLowerCase() : '';
    if (/(?:rp\.?\s*|[.,])$/.test(before)) continue;
    return { status: 'resolved', card: m.card, matchedBy: 'last4', stripped: rkStripCardSpan(seg, rawPos, rawPos + hit[1].length) };
  }
  return null;
}

function rkTryMatchAliasOrCash(seg, metas) {
  var cashMeta = metas.find(function (m) { return m.isCash; });
  if (cashMeta) {
    var cashPhrases = ['dompet utama', 'dompet tunai', 'uang tunai', 'tunai', 'cash'];
    for (var ci = 0; ci < cashPhrases.length; ci++) {
      var cp = cashPhrases[ci];
      var cre = new RegExp('(?:^|[\\s,(])((?:(?:' + RK_CARD_PREP_PAT + '|bayar|byr|dibayar)\\s+)?' + rkEscRe(cp) + ')(?=$|[\\s,.)])', 'i');
      var cm = seg.match(cre);
      if (cm) {
        var cPos = seg.toLowerCase().indexOf(cm[1].toLowerCase(), Math.max(0, cm.index || 0));
        return { status: 'resolved', card: cashMeta.card, matchedBy: 'alias', stripped: rkStripCardSpan(seg, cPos, cPos + cm[1].length) };
      }
    }
    var domRe = new RegExp('(?:^|[\\s,(])(' + RK_CARD_PREP_PAT + '\\s+dompet|dompet\\s*$)', 'i');
    var dm = seg.match(domRe);
    if (dm) {
      var dPos = seg.toLowerCase().indexOf(dm[1].toLowerCase(), Math.max(0, dm.index || 0));
      return { status: 'resolved', card: cashMeta.card, matchedBy: 'alias', stripped: rkStripCardSpan(seg, dPos, dPos + dm[1].length) };
    }
  }
  var sorted = metas.filter(function (m) { return m.aliasLow.length >= 2; }).sort(function (a, b) {
    return b.aliasLow.length - a.aliasLow.length;
  });
  for (var ai = 0; ai < sorted.length; ai++) {
    var am = sorted[ai];
    var isMulti = /\s/.test(am.aliasLow);
    var pat = isMulti
      ? '(?:^|[\\s,(])((?:' + RK_CARD_PREP_PAT + '\\s+)?' + rkEscRe(am.aliasLow) + ')(?=$|[\\s,.)])'
      : '(?:^|[\\s,(])(' + RK_CARD_PREP_PAT + '\\s+' + rkEscRe(am.aliasLow) + '|' + rkEscRe(am.aliasLow) + '$)';
    var are = new RegExp(pat, 'i');
    var ahit = seg.match(are);
    if (!ahit) continue;
    var aPos = seg.toLowerCase().indexOf(ahit[1].toLowerCase(), Math.max(0, ahit.index || 0));
    return { status: 'resolved', card: am.card, matchedBy: 'alias', stripped: rkStripCardSpan(seg, aPos, aPos + ahit[1].length) };
  }
  return null;
}

function rkTryMatchBankAndTier(seg, metas) {
  var nonCash = metas.filter(function (m) { return !m.isCash && m.bankKey.length >= 2; });
  for (var ti = 0; ti < nonCash.length; ti++) {
    var meta = nonCash[ti];
    for (var tj = 0; tj < meta.tierTokens.length; tj++) {
      var tok = meta.tierTokens[tj];
      var tre = new RegExp('(?:^|[\\s,(])((?:' + RK_CARD_PREP_PAT + '\\s+)?' + rkEscRe(meta.bankKey) + '\\s+' + rkEscRe(tok) + ')(?=$|[\\s,.)])', 'i');
      var thit = seg.match(tre);
      if (!thit) continue;
      var uniq = nonCash.filter(function (o) { return o.bankKey === meta.bankKey && o.tierTokens.indexOf(tok) >= 0; });
      if (uniq.length === 1) {
        var tPos = seg.toLowerCase().indexOf(thit[1].toLowerCase(), Math.max(0, thit.index || 0));
        return { status: 'resolved', card: uniq[0].card, matchedBy: 'bank-tier', stripped: rkStripCardSpan(seg, tPos, tPos + thit[1].length) };
      }
    }
  }
  var groups = {};
  nonCash.forEach(function (m) {
    if (!groups[m.bankKey]) groups[m.bankKey] = { bankKey: m.bankKey, bankLabel: m.bankLabel, cards: [] };
    groups[m.bankKey].cards.push(m.card);
  });
  var keys = Object.keys(groups).sort(function (a, b) { return b.length - a.length; });
  for (var ki = 0; ki < keys.length; ki++) {
    var g = groups[keys[ki]];
    var bre = new RegExp('(?:^|[\\s,(])((?:' + RK_CARD_PREP_PAT + '\\s+)?' + rkEscRe(g.bankKey) + ')(?=$|[\\s,.)])', 'i');
    var bhit = seg.match(bre);
    if (!bhit) continue;
    var bPos = seg.toLowerCase().indexOf(bhit[1].toLowerCase(), Math.max(0, bhit.index || 0));
    var stripped = rkStripCardSpan(seg, bPos, bPos + bhit[1].length);
    if (g.cards.length === 1) {
      return { status: 'resolved', card: g.cards[0], matchedBy: 'bank', stripped: stripped };
    }
    return { status: 'ambiguous', query: g.bankLabel, bankKey: g.bankKey, candidates: g.cards.slice(), stripped: stripped };
  }
  return null;
}

function rkMatchCardFromText(seg, activeCards, defaultCardId) {
  var s = String(seg || '').trim();
  var list = Array.isArray(activeCards) ? activeCards.filter(Boolean) : [];
  var defCard = list.find(function (c) { return String(c.id) === String(defaultCardId || ''); }) || list[0] || null;
  if (!s || !list.length) return { status: 'default', card: defCard, matchedBy: 'default', stripped: s };
  var metas = list.map(function (c) {
    var info = rkCardBankMeta(c);
    info.card = c;
    return info;
  });
  var hit = rkTryMatchLast4(s, metas) || rkTryMatchAliasOrCash(s, metas) || rkTryMatchBankAndTier(s, metas);
  if (hit) return hit;
  return { status: 'default', card: defCard, matchedBy: 'default', stripped: s };
}

function rkComputePerCardNetDeltas(items, defaultCardId) {
  var deltas = {};
  var list = Array.isArray(items) ? items : [];
  list.forEach(function (it) {
    if (!it) return;
    var cid = String(it.cardId || (it.card && it.card.id) || defaultCardId || '');
    if (!cid) return;
    var amt = Math.max(0, Math.round(Number(it.amt) || 0));
    if (!amt) return;
    var sign = -1;
    if (it.dir === '+') sign = 1;
    else if (it.dir === 'debt') {
      var dk = String(it.debtKind || 'utang');
      sign = (dk === 'utang' || dk === 'bayar-piutang') ? 1 : -1;
    }
    deltas[cid] = (deltas[cid] || 0) + sign * amt;
  });
  return deltas;
}

if (typeof window !== 'undefined') {
  window.RK_TX_ML_WEIGHTS = RK_TX_ML_WEIGHTS;
  window.rkNormalizeSpokenQuickText = rkNormalizeSpokenQuickText;
  window.rkNormalizeIndoSlang = rkNormalizeIndoSlang;
  window.rkSplitQuickMultiEntries = rkSplitQuickMultiEntries;
  window.rkParseQuickTxSingle = rkParseQuickTxSingle;
  window.rkParseQuickTxMulti = rkParseQuickTxMulti;
  window.rkMatchCardFromText = rkMatchCardFromText;
  window.rkComputePerCardNetDeltas = rkComputePerCardNetDeltas;
  window.rkParseIndoReceiptText = rkParseIndoReceiptText;
  window.rkBuildReceiptSavedTransactions = rkBuildReceiptSavedTransactions;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    RK_TX_ML_WEIGHTS: RK_TX_ML_WEIGHTS,
    rkNormalizeSpokenQuickText: rkNormalizeSpokenQuickText,
    rkNormalizeIndoSlang: rkNormalizeIndoSlang,
    rkSplitQuickMultiEntries: rkSplitQuickMultiEntries,
    rkParseQuickTxSingle: rkParseQuickTxSingle,
    rkParseQuickTxMulti: rkParseQuickTxMulti,
    rkMatchCardFromText: rkMatchCardFromText,
    rkComputePerCardNetDeltas: rkComputePerCardNetDeltas,
    rkParseIndoReceiptText: rkParseIndoReceiptText,
    rkBuildReceiptSavedTransactions: rkBuildReceiptSavedTransactions
  };
}
