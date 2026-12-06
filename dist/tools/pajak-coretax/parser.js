(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  }
  root.PajakParser = factory();
}(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function parseIndoNumber(raw) {
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
    var s = String(raw || '').trim();
    if (!s) return 0;
    var neg = /^-/.test(s) || /^\(.*\)$/.test(s);
    s = s.replace(/rp\.?/gi, '').replace(/[()\s+-]/g, '');
    if (!s) return 0;
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^\d+,\d+$/.test(s)) {
      s = s.replace(',', '.');
    } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
      s = s.replace(/,/g, '');
    } else {
      s = s.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
    }
    var n = parseFloat(s);
    if (!Number.isFinite(n)) return 0;
    return neg ? -n : n;
  }

  function parseUsNumber(raw) {
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
    var s = String(raw || '').trim();
    if (!s) return 0;
    var neg = /^-/.test(s) || /^\(.*\)$/.test(s);
    s = s.replace(/us\$|\$/gi, '').replace(/[()\s+]/g, '');
    if (!s) return 0;
    s = s.replace(/^-/, '');
    if (/^\d{1,3}(,\d{3})*(\.\d+)?$/.test(s)) {
      s = s.replace(/,/g, '');
    } else if (/^\d{1,3}(\.\d{3})*(,\d+)?$/.test(s)) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
    var n = parseFloat(s);
    if (!Number.isFinite(n)) return 0;
    return neg ? -n : n;
  }

  function unescapePdfLiteral(str) {
    var out = '';
    for (var i = 0; i < str.length; i++) {
      var ch = str[i];
      if (ch !== '\\') {
        out += ch;
        continue;
      }
      var next = str[++i];
      if (next === undefined) break;
      if (next === 'n') out += '\n';
      else if (next === 'r') out += '\r';
      else if (next === 't') out += '\t';
      else if (next === 'b') out += '\b';
      else if (next === 'f') out += '\f';
      else if (next === '(' || next === ')' || next === '\\') out += next;
      else if (next === '\r' || next === '\n') {
        if (next === '\r' && str[i + 1] === '\n') i++;
      } else if (/[0-7]/.test(next)) {
        var oct = next;
        for (var k = 0; k < 2 && /[0-7]/.test(str[i + 1] || ''); k++) oct += str[++i];
        out += String.fromCharCode(parseInt(oct, 8));
      } else {
        out += next;
      }
    }
    return out;
  }

  function decodePdfHex(hex) {
    var clean = hex.replace(/[^0-9a-fA-F]/g, '');
    if (clean.length % 2 === 1) clean += '0';
    var bytes = [];
    for (var i = 0; i < clean.length; i += 2) {
      bytes.push(parseInt(clean.slice(i, i + 2), 16));
    }
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
      var u16 = '';
      for (var j = 2; j + 1 < bytes.length; j += 2) {
        u16 += String.fromCharCode((bytes[j] << 8) | bytes[j + 1]);
      }
      return u16;
    }
    return String.fromCharCode.apply(null, bytes);
  }

  function extractPdfTextFromContent(content) {
    var lines = [];
    var curLine = '';
    var i = 0;
    var len = content.length;

    function flushLine() {
      var t = curLine.replace(/\s+/g, ' ').trim();
      if (t) lines.push(t);
      curLine = '';
    }

    function readBalancedLiteral(startIdx) {
      var depth = 1;
      var buf = '';
      var idx = startIdx + 1;
      while (idx < len && depth > 0) {
        var c = content[idx];
        if (c === '\\') {
          buf += c + (content[idx + 1] || '');
          idx += 2;
          continue;
        }
        if (c === '(') depth++;
        else if (c === ')') {
          depth--;
          if (depth === 0) break;
        }
        buf += c;
        idx++;
      }
      return { text: unescapePdfLiteral(buf), end: idx };
    }

    while (i < len) {
      var c = content[i];
      if (c === '(') {
        var lit = readBalancedLiteral(i);
        i = lit.end + 1;
        var rest = content.slice(i, i + 20);
        if (/^\s*Tj\b/.test(rest)) {
          curLine += lit.text;
        } else if (/^\s*(?:'|")/.test(rest)) {
          flushLine();
          curLine += lit.text;
        }
      } else if (c === '[') {
        var arrEnd = i + 1;
        var arrText = '';
        var inStr = false;
        while (arrEnd < len) {
          var ac = content[arrEnd];
          if (!inStr && ac === '(') {
            var item = readBalancedLiteral(arrEnd);
            arrText += item.text;
            arrEnd = item.end + 1;
            continue;
          }
          if (!inStr && ac === '<' && content[arrEnd + 1] !== '<') {
            var hxEnd = content.indexOf('>', arrEnd + 1);
            if (hxEnd > arrEnd) {
              arrText += decodePdfHex(content.slice(arrEnd + 1, hxEnd));
              arrEnd = hxEnd + 1;
              continue;
            }
          }
          if (!inStr && /-?\d+/.test(ac)) {
            var numM = content.slice(arrEnd).match(/^-?\d+(?:\.\d+)?/);
            if (numM) {
              if (parseFloat(numM[0]) <= -120) arrText += ' ';
              arrEnd += numM[0].length;
              continue;
            }
          }
          if (!inStr && ac === ']') break;
          arrEnd++;
        }
        if (/^\s*TJ\b/.test(content.slice(arrEnd + 1, arrEnd + 12))) {
          curLine += arrText;
        }
        i = arrEnd + 1;
      } else if (c === '<' && content[i + 1] !== '<') {
        var hexClose = content.indexOf('>', i + 1);
        if (hexClose > i) {
          var decodedHex = decodePdfHex(content.slice(i + 1, hexClose));
          if (/^\s*Tj\b/.test(content.slice(hexClose + 1, hexClose + 10))) {
            curLine += decodedHex;
          }
          i = hexClose + 1;
        } else {
          i++;
        }
      } else if (c === 'T' && (content[i + 1] === 'd' || content[i + 1] === 'D' || content[i + 1] === '*')) {
        if (!/[A-Za-z]/.test(content[i - 1] || '')) flushLine();
        i += 2;
      } else if (c === 'E' && content[i + 1] === 'T' && !/[A-Za-z]/.test(content[i - 1] || '')) {
        flushLine();
        i += 2;
      } else {
        i++;
      }
    }
    flushLine();
    return lines.join('\n');
  }

  async function decompressDeflate(bytes) {
    if (typeof DecompressionStream === 'undefined') return null;
    var modes = ['deflate', 'deflate-raw'];
    for (var m = 0; m < modes.length; m++) {
      try {
        var ds = new DecompressionStream(modes[m]);
        var writer = ds.writable.getWriter();
        writer.write(bytes);
        writer.close();
        var buf = await new Response(ds.readable).arrayBuffer();
        return new TextDecoder('latin1').decode(buf);
      } catch (e) { /* coba mode lain */ }
    }
    return null;
  }

  async function extractPdfTextFallback(uint8Array) {
    var bytes = uint8Array instanceof Uint8Array ? uint8Array : new Uint8Array(uint8Array);
    var latin = '';
    for (var i = 0; i < bytes.length; i += 8192) {
      latin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    }
    var chunks = [];
    var re = /stream\r?\n/g;
    var match;
    while ((match = re.exec(latin)) !== null) {
      var dataStart = match.index + match[0].length;
      var endIdx = latin.indexOf('endstream', dataStart);
      if (endIdx < 0) break;
      var rawEnd = endIdx;
      if (latin[rawEnd - 1] === '\n') rawEnd--;
      if (latin[rawEnd - 1] === '\r') rawEnd--;
      var dictSlice = latin.slice(Math.max(0, match.index - 220), match.index);
      var streamText = latin.slice(dataStart, rawEnd);
      if (/\/FlateDecode/i.test(dictSlice)) {
        var decoded = await decompressDeflate(bytes.subarray(dataStart, rawEnd));
        if (decoded) streamText = decoded;
      }
      var extracted = extractPdfTextFromContent(streamText);
      if (extracted) chunks.push(extracted);
      re.lastIndex = endIdx + 9;
    }
    if (!chunks.length) {
      var rawExtracted = extractPdfTextFromContent(latin);
      if (rawExtracted) chunks.push(rawExtracted);
    }
    return chunks.join('\n');
  }

  function reconstructPdfLines(items) {
    if (!Array.isArray(items) || !items.length) return '';
    var hasCoords = items.some(function (it) {
      return it && Array.isArray(it.transform) && typeof it.transform[4] === 'number' && typeof it.transform[5] === 'number';
    });

    if (!hasCoords) {
      var fallbackLines = [];
      var cur = '';
      for (var k = 0; k < items.length; k++) {
        var fIt = items[k];
        if (!fIt) continue;
        var s = typeof fIt.str === 'string' ? fIt.str : '';
        if (s) {
          if (cur && !/\s$/.test(cur) && !/^\s/.test(s)) cur += ' ';
          cur += s;
        }
        if (fIt.hasEOL) {
          var cleanLine = cur.replace(/\s+/g, ' ').trim();
          if (cleanLine) fallbackLines.push(cleanLine);
          cur = '';
        }
      }
      var rem = cur.replace(/\s+/g, ' ').trim();
      if (rem) fallbackLines.push(rem);
      return fallbackLines.join('\n');
    }

    var rows = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || typeof it.str !== 'string' || !it.str.trim()) continue;
      if (!Array.isArray(it.transform) || typeof it.transform[4] !== 'number' || typeof it.transform[5] !== 'number') continue;
      var x = it.transform[4];
      var y = it.transform[5];
      var targetRow = null;
      for (var r = 0; r < rows.length; r++) {
        if (Math.abs(rows[r].y - y) <= 3) {
          targetRow = rows[r];
          break;
        }
      }
      if (!targetRow) {
        targetRow = { y: y, items: [] };
        rows.push(targetRow);
      }
      targetRow.items.push({ x: x, str: it.str });
    }

    rows.sort(function (a, b) { return b.y - a.y; });
    return rows.map(function (row) {
      row.items.sort(function (a, b) { return a.x - b.x; });
      return row.items.map(function (it) { return it.str; }).join(' ').replace(/\s+/g, ' ').trim();
    }).filter(Boolean).join('\n');
  }

  function detectBroker(text, filename) {
    var t = String(text || '');
    var fn = String(filename || '');
    if (/form\s*1042-?s|foreign person'?s u\.?s\.? source income|box\s*7a|federal tax withheld/i.test(t) ||
        (/1042-?s/i.test(fn) && /interactive\s*brokers|withhold|gross\s*income|tax\s*rate|irs/i.test(t))) {
      return 'ibkr-1042s';
    }
    if (/stockbit|pt stockbit sekuritas digital|mahakarya artha sekuritas/i.test(t) ||
        (/penjualan saham di bursa efek/i.test(t) && /rdn|sekuritas|pph\s*final/i.test(t)) ||
        (/stockbit/i.test(fn) && /penjualan saham|pph\s*final|dividen|deviden|harga perolehan|rdn/i.test(t))) {
      return 'stockbit';
    }
    if (/interactive\s*brokers|activity statement|realized\s*&\s*unrealized\s*performance/i.test(t) ||
        /^(Statement|Net Asset Value|Open Positions|Realized & Unrealized[^,]*),/im.test(t) ||
        (/ibkr/i.test(fn) && !/1042-?s/i.test(fn) && /net asset value|open positions|realized|dividends|withholding tax|cost basis/i.test(t))) {
      return 'ibkr-activity';
    }
    if (/tokocrypto|pt aset digital berkat|pt perdagangan aset/i.test(t) ||
        (/pph\s*(?:pasal|ps\.?)?\s*22/i.test(t) && /kripto|crypto|btc|usdt|eth/i.test(t)) ||
        (/tokocrypto/i.test(fn) && /pph|kripto|crypto|btc|usdt|eth|sell|buy|jual|beli/i.test(t))) {
      return 'tokocrypto';
    }
    return 'unknown';
  }

  function detectTaxYear(text, filename) {
    var combined = String(text || '') + ' ' + String(filename || '');
    var m = combined.match(/(?:tahun\s*pajak|tax\s*year|calendar\s*year|periode\s*(?:pajak)?|january\s*1,?|1\s*januari)\s*[:\-]?\s*(202[4-9])/i);
    if (m) return m[1];
    var yrMatch = combined.match(/\b(202[4-6])\b/);
    return yrMatch ? yrMatch[1] : null;
  }

  function clipSource(s) {
    var clean = String(s || '').replace(/\s+/g, ' ').trim();
    if (clean.length <= 110) return clean;
    return clean.slice(0, 109) + '…';
  }

  function makeEv(found, inferred, source) {
    return {
      found: !!found,
      inferred: !!inferred,
      source: clipSource(source || '')
    };
  }

  function initEvidence(keys) {
    var ev = {};
    keys.forEach(function (k) { ev[k] = makeEv(false, false, ''); });
    return ev;
  }

  function applyAuditStatus(result, expectedKeys, checks, meta) {
    var ev = result.evidence || {};
    var foundCount = expectedKeys.filter(function (k) { return ev[k] && ev[k].found; }).length;

    if (result.broker !== 'unknown' && meta && (meta.producer || meta.creator)) {
      var metaStr = String(meta.producer || '') + ' ' + String(meta.creator || '');
      if (/canva|photoshop|microsoft\s*word|smallpdf|ilovepdf|libreoffice/i.test(metaStr)) {
        var editorName = String(meta.creator || meta.producer).trim();
        checks.push({
          ok: false,
          text: 'Metadata PDF menunjukkan editor manual (' + editorName + ') — pastikan angka sesuai laporan asli broker'
        });
      }
    }

    var status = 'verified';
    var label = 'Cocok & Konsisten';
    if (result.broker === 'unknown' || foundCount === 0) {
      status = 'error';
      label = result.broker === 'unknown' ? 'Tidak Dikenali' : 'Gagal Baca Angka';
    } else if (checks.some(function (c) { return !c.ok; })) {
      status = 'review';
      label = 'Perlu Cek Manual';
    }

    result.audit = {
      status: status,
      label: label,
      checks: checks
    };
    return result;
  }

  function stripNonMoneyTokens(line) {
    return String(line || '')
      .replace(/^\s*\d{1,2}[.)]\s+/g, '')
      .replace(/\b\d{1,2}[\/\-]\d{1,2}[\/\-]20\d{2}\b/g, ' ')
      .replace(/\b\d{1,2}\s+(?:jan|feb|mar|apr|mei|may|jun|jul|agu|agt|aug|sep|okt|oct|nov|des|dec)[a-z]*(?:\s+20\d{2})?\b/gi, ' ')
      .replace(/\b(?:tahun|year|periode)\s*(?:pajak)?\s*[:\-]?\s*20\d{2}\b/gi, ' ')
      .replace(/\b(?:pasal|ps\.?|box)\s*\d+[a-z]?(?:\s*ayat\s*\(\d+[a-z]?\))?/gi, ' ')
      .replace(/\b\d+(?:[,.]\d+)?\s*%/g, ' ');
  }

  function extractLineNumbers(line, parserFn) {
    var cleaned = stripNonMoneyTokens(line);
    var matches = cleaned.match(/-?\(?\$?\s*\d[\d.,]*\)?/g) || [];
    return matches.map(parserFn).filter(function (v) { return Number.isFinite(v); });
  }

  function extractWithNextLine(lines, idx, stripRegex, parserFn, nextLineRejectRegex, filterFn) {
    var line = lines[idx].trim();
    var target = stripRegex ? line.replace(stripRegex, '') : line;
    var nums = extractLineNumbers(target, parserFn);
    if (filterFn) nums = nums.filter(filterFn);
    if (nums.length) {
      return { nums: nums, source: line };
    }
    if (idx + 1 < lines.length) {
      var nextLine = lines[idx + 1].trim();
      if (nextLine && !(nextLineRejectRegex && nextLineRejectRegex.test(nextLine))) {
        var nextTarget = stripRegex ? nextLine.replace(stripRegex, '') : nextLine;
        var nextNums = extractLineNumbers(nextTarget, parserFn);
        if (filterFn) nextNums = nextNums.filter(filterFn);
        if (nextNums.length) {
          return { nums: nextNums, source: line + ' → ' + nextLine };
        }
      }
    }
    return null;
  }

  function parseStockbit(text, filename, meta) {
    var lines = String(text || '').split(/\r?\n/);
    var warnings = [];
    var keys = ['sellGross', 'sellTax', 'divGross', 'cost', 'mv', 'rdn'];
    var evidence = initEvidence(keys);
    var checks = [];
    var data = {
      sellGross: 0,
      sellTax: 0,
      divGross: 0,
      cost: 0,
      mv: 0,
      rdn: 0
    };
    var nonNeg = function (n) { return n >= 0; };
    var nextReject = /^(?:\d{1,2}[.)]\s*)?(?:penjualan\s+saham|sell\s+transaction|total\s+sell|nilai\s+penjualan|pph\s*final|dividen|deviden|cash\s+dividend|harga\s+perolehan|acquisition\s+cost|nilai\s+perolehan|modal\s+beli|nilai\s+pasar|market\s+value|nilai\s+portofolio|saldo\s*(?:akhir\s*)?(?:cash\s*)?rdn|rekening\s+dana\s+nasabah)/i;

    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (!l) continue;

      if (!evidence.sellGross.found && /penjualan\s+saham|sell\s+transaction|total\s+(?:penjualan|sell)|nilai\s+penjualan/i.test(l)) {
        var sgRes = extractWithNextLine(lines, i, /0[,.]1\s*%/g, parseIndoNumber, nextReject, nonNeg);
        if (sgRes) {
          if (sgRes.nums.length >= 2) {
            data.sellGross = sgRes.nums[0];
            data.sellTax = sgRes.nums[sgRes.nums.length - 1];
            evidence.sellGross = makeEv(true, false, sgRes.source);
            evidence.sellTax = makeEv(true, false, sgRes.source);
          } else {
            data.sellGross = sgRes.nums[0];
            evidence.sellGross = makeEv(true, false, sgRes.source);
          }
        }
      }
      if (!evidence.sellTax.found && /pph\s*(?:final)?(?:\s*0[,.]1%?)?\s*(?:penjualan|terutang|dipotong)?/i.test(l) && !/dividen|deviden/i.test(l)) {
        var stRes = extractWithNextLine(lines, i, /0[,.]1\s*%/g, parseIndoNumber, nextReject, nonNeg);
        if (stRes) {
          data.sellTax = stRes.nums[stRes.nums.length - 1];
          evidence.sellTax = makeEv(true, false, stRes.source);
        }
      }
      if (!evidence.divGross.found && /(?:dividen|deviden|cash\s+dividend)/i.test(l) && !/pph\s*final\s*10%/i.test(l)) {
        var dvRes = extractWithNextLine(lines, i, null, parseIndoNumber, nextReject, nonNeg);
        if (dvRes) {
          data.divGross = dvRes.nums[0];
          evidence.divGross = makeEv(true, false, dvRes.source);
        }
      }
      if (!evidence.cost.found && /(?:total\s+)?(?:harga\s+perolehan|acquisition\s+cost|nilai\s+perolehan|modal\s+beli)/i.test(l)) {
        var coRes = extractWithNextLine(lines, i, null, parseIndoNumber, nextReject, nonNeg);
        if (coRes) {
          data.cost = coRes.nums[coRes.nums.length - 1];
          evidence.cost = makeEv(true, false, coRes.source);
        }
      }
      if (!evidence.mv.found && /(?:nilai\s+pasar|market\s+value|nilai\s+portofolio)/i.test(l)) {
        var mvRes = extractWithNextLine(lines, i, null, parseIndoNumber, nextReject, nonNeg);
        if (mvRes) {
          data.mv = mvRes.nums[mvRes.nums.length - 1];
          evidence.mv = makeEv(true, false, mvRes.source);
        }
      }
      if (!evidence.rdn.found && /(?:saldo\s*(?:akhir\s*)?(?:cash\s*)?rdn|rekening\s+dana\s+nasabah|cash\s+balance)/i.test(l)) {
        var rdRes = extractWithNextLine(lines, i, null, parseIndoNumber, nextReject, nonNeg);
        if (rdRes) {
          data.rdn = rdRes.nums[rdRes.nums.length - 1];
          evidence.rdn = makeEv(true, false, rdRes.source);
        }
      }
    }

    if (evidence.sellGross.found && evidence.sellTax.found && data.sellGross > 0) {
      var sellRatio = data.sellTax / data.sellGross;
      if (sellRatio >= 0.00085 && sellRatio <= 0.00115) {
        checks.push({ ok: true, text: 'PPh Final Jual sesuai tarif 0,1% dari bruto jual' });
      } else {
        var sellWarn = 'Rasio PPh Jual (' + (sellRatio * 100).toFixed(2) + '%) tidak sama dengan 0,1% — cek ulang angka';
        checks.push({ ok: false, text: sellWarn });
        warnings.push(sellWarn);
      }
    }

    if (data.sellGross > 0 && !data.sellTax) {
      data.sellTax = Math.round(data.sellGross * 0.001);
      evidence.sellTax = makeEv(false, true, 'Estimasi otomatis: 0,1% × Bruto Jual');
    } else if (data.sellTax > 0 && !data.sellGross) {
      data.sellGross = Math.round(data.sellTax * 1000);
      evidence.sellGross = makeEv(false, true, 'Estimasi balik otomatis: PPh Jual ÷ 0,1%');
    }

    if (data.cost > 0 && !data.mv) {
      data.mv = data.cost;
      evidence.mv = makeEv(false, true, 'Estimasi otomatis: disamakan dgn Harga Perolehan');
      checks.push({ ok: false, text: 'Nilai Pasar 31 Des tidak tercantum terpisah (diisi estimasi = Harga Perolehan)' });
      warnings.push('Tax Report Stockbit umumnya hanya memuat Harga Perolehan; Nilai Pasar 31 Des diisi sementara sama dengan Harga Perolehan—sesuaikan bila perlu (PER-11/PJ/2025).');
    }
    if (data.divGross > 0) {
      warnings.push('Dividen Lokal ditemukan (' + data.divGross.toLocaleString('id-ID') + '). Pastikan memilih mode Reinvest 100%, Sebagian, atau Bayar 10% di panel kiri.');
    }

    var foundCount = keys.filter(function (k) { return evidence[k].found; }).length;
    if (foundCount > 0) {
      checks.push({ ok: true, text: foundCount + ' kolom angka terbaca langsung dari dokumen' });
    } else {
      checks.push({ ok: false, text: 'Belum ada nominal Stockbit yang terbaca dari teks PDF' });
    }

    return applyAuditStatus({
      broker: 'stockbit',
      brokerLabel: 'Saham Lokal · Stockbit',
      taxYear: detectTaxYear(text, filename),
      data: data,
      evidence: evidence,
      warnings: warnings
    }, keys, checks, meta);
  }

  function parseIbkr1042s(text, filename, meta) {
    var t = String(text || '');
    var warnings = [];
    var keys = ['divGrossUsd', 'whtUsd', 'whtRate'];
    var evidence = initEvidence(keys);
    var checks = [];
    var data = { divGrossUsd: 0, whtUsd: 0, whtRate: 15 };

    var grossM = t.match(/((?:box\s*2\b|2[\.\s]+gross\s+income|gross\s+income)[^\d\r\n\-]*(?:\r?\n[^\S\r\n]*)?(?:(?:usd?\s*)?\$?\s*)?([\d,]+\.?\d*))/i);
    if (grossM) {
      data.divGrossUsd = parseUsNumber(grossM[2]);
      evidence.divGrossUsd = makeEv(true, false, grossM[1]);
    }

    var whtM = t.match(/((?:box\s*7a\b|7a[\.\s]+federal\s+tax\s+withheld|federal\s+tax\s+withheld)[^\d\r\n\-]*(?:\r?\n[^\S\r\n]*)?(?:(?:usd?\s*)?\$?\s*)?([\d,]+\.?\d*))/i);
    if (whtM) {
      data.whtUsd = Math.abs(parseUsNumber(whtM[2]));
      evidence.whtUsd = makeEv(true, false, whtM[1]);
    }

    var rateM = t.match(/((?:tax\s*rate|3b|4b)[^\d\r\n]*(?:\r?\n[^\S\r\n]*)?(15|30)(?:\.00)?\s*%?)/i);
    if (rateM) {
      data.whtRate = parseInt(rateM[2], 10);
      evidence.whtRate = makeEv(true, false, rateM[1]);
    } else if (data.divGrossUsd > 0 && data.whtUsd > 0) {
      data.whtRate = (data.whtUsd / data.divGrossUsd) > 0.22 ? 30 : 15;
      evidence.whtRate = makeEv(false, true, 'Dihitung dari rasio Box 7a / Box 2');
    }

    if (evidence.divGrossUsd.found && evidence.whtUsd.found && data.divGrossUsd > 0) {
      var whtRatio = data.whtUsd / data.divGrossUsd;
      if ((whtRatio >= 0.145 && whtRatio <= 0.155) || (whtRatio >= 0.295 && whtRatio <= 0.305)) {
        checks.push({ ok: true, text: 'Potongan IRS (Box 7a / Box 2) sesuai tarif ' + data.whtRate + '%' });
      } else {
        var whtWarn = 'Rasio Box 7a / Box 2 (' + (whtRatio * 100).toFixed(1) + '%) di luar tarif standar 15% atau 30% — cek ulang';
        checks.push({ ok: false, text: whtWarn });
        warnings.push(whtWarn);
      }
    }

    if (data.divGrossUsd > 0) {
      warnings.push('Form 1042-S memuat data dividen & potongan IRS AS; unggah juga IBKR Activity Statement untuk angka Realized Gain/Loss & saldo saham 31 Des.');
    } else {
      checks.push({ ok: false, text: 'Angka Box 2 (Gross Income) belum terbaca otomatis' });
      warnings.push('Teks Form 1042-S terdeteksi namun angka Box 2 / Box 7a tidak terbaca otomatis—periksa kolom input dividen IBKR.');
    }

    var foundCount = keys.filter(function (k) { return evidence[k].found; }).length;
    if (foundCount > 0) {
      checks.push({ ok: true, text: foundCount + ' kolom Form 1042-S terbaca langsung' });
    }

    return applyAuditStatus({
      broker: 'ibkr-1042s',
      brokerLabel: 'IBKR · Form 1042-S',
      taxYear: detectTaxYear(t, filename),
      data: data,
      evidence: evidence,
      warnings: warnings
    }, keys, checks, meta);
  }

  function splitCsvRow(line) {
    var out = [];
    var cur = '';
    var inQ = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (c === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (c === ',' && !inQ) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += c;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function parseIbkrActivity(text, filename, meta) {
    var raw = String(text || '');
    var lines = raw.split(/\r?\n/);
    var warnings = [];
    var keys = ['costUsd', 'mvUsd', 'cashUsd', 'realizedPnlUsd', 'divGrossUsd', 'whtUsd', 'whtRate'];
    var evidence = initEvidence(keys);
    var checks = [];
    var data = {
      costUsd: 0,
      mvUsd: 0,
      cashUsd: 0,
      realizedPnlUsd: null,
      divGrossUsd: 0,
      whtUsd: 0,
      whtRate: 15
    };

    var isCsv = lines.some(function (l) { return /^(Statement|Net Asset Value|Realized & Unrealized[^,]*|Dividends|Withholding Tax|Open Positions),/i.test(l); });

    if (isCsv) {
      var posCostSum = 0;
      var posMvSum = 0;
      var posRowCount = 0;
      var posLastLine = '';
      lines.forEach(function (line) {
        if (!line.trim()) return;
        var cols = splitCsvRow(line);
        var sec = (cols[0] || '').toLowerCase();
        var rowType = (cols[1] || '').toLowerCase();
        if (sec === 'net asset value' && rowType === 'data') {
          var cls = (cols[2] || '').toLowerCase();
          var nums = cols.slice(3).map(parseUsNumber).filter(function (v) { return Number.isFinite(v); });
          if (cls === 'stock' && cols.length >= 7) {
            data.mvUsd = parseUsNumber(cols[6]);
            evidence.mvUsd = makeEv(true, false, line);
          } else if (cls === 'cash' && cols.length >= 7) {
            data.cashUsd = parseUsNumber(cols[6]);
            evidence.cashUsd = makeEv(true, false, line);
          } else if (cls === 'stock' && nums.length) {
            data.mvUsd = nums[nums.length - 1];
            evidence.mvUsd = makeEv(true, false, line);
          } else if (cls === 'cash' && nums.length) {
            data.cashUsd = nums[nums.length - 1];
            evidence.cashUsd = makeEv(true, false, line);
          }
        } else if (sec === 'open positions' && rowType === 'data') {
          var assetCls = (cols[2] || '').toLowerCase();
          if (assetCls === 'stocks' || assetCls === 'equity and index' || assetCls === 'stock') {
            var lastCols = cols.slice(-6).map(parseUsNumber);
            if (cols.length >= 12) {
              posCostSum += Math.abs(parseUsNumber(cols[9]));
              posMvSum += Math.abs(parseUsNumber(cols[11]));
              posRowCount++;
              posLastLine = line;
            } else if (lastCols.length >= 3) {
              posCostSum += Math.abs(lastCols[0]);
              posRowCount++;
              posLastLine = line;
            }
          }
        } else if (sec === 'open positions' && rowType === 'total') {
          if (cols.length >= 12 && parseUsNumber(cols[9]) > 0) {
            data.costUsd = parseUsNumber(cols[9]);
            evidence.costUsd = makeEv(true, false, line);
          }
        } else if (sec === 'realized & unrealized performance summary' && (rowType === 'total' || (cols[2] || '').toLowerCase().indexOf('total') === 0)) {
          var rp = parseUsNumber(cols[9] !== undefined ? cols[9] : cols[cols.length - 1]);
          if (cols.length >= 10) {
            data.realizedPnlUsd = parseUsNumber(cols[9]);
            evidence.realizedPnlUsd = makeEv(true, false, line);
          } else if (Number.isFinite(rp)) {
            data.realizedPnlUsd = rp;
            evidence.realizedPnlUsd = makeEv(true, false, line);
          }
        } else if (sec === 'dividends' && (rowType === 'total' || /^total/i.test(cols[2] || ''))) {
          var dv = parseUsNumber(cols[cols.length - 1]);
          if (dv > 0) {
            data.divGrossUsd = dv;
            evidence.divGrossUsd = makeEv(true, false, line);
          }
        } else if (sec === 'withholding tax' && (rowType === 'total' || /^total/i.test(cols[2] || ''))) {
          var wt = Math.abs(parseUsNumber(cols[cols.length - 1]));
          if (wt > 0) {
            data.whtUsd = wt;
            evidence.whtUsd = makeEv(true, false, line);
          }
        }
      });
      if (!evidence.costUsd.found && posCostSum > 0) {
        data.costUsd = posCostSum;
        evidence.costUsd = makeEv(true, false, posRowCount > 1 ? ('Open Positions (' + posRowCount + ' baris saham)') : posLastLine);
      }
      if (!evidence.mvUsd.found && posMvSum > 0) {
        data.mvUsd = posMvSum;
        evidence.mvUsd = makeEv(true, false, posRowCount > 1 ? ('Open Positions (' + posRowCount + ' baris saham)') : posLastLine);
      }
    }

    var ibReject = /^(?:total\s+realized|realized\s+total|stock|stocks|equities|cash|total\s+cost\s+basis|cost\s+basis|total\s+dividends|total\s+withholding)/i;
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (!l) continue;
      if (!evidence.realizedPnlUsd.found && data.realizedPnlUsd === null && /(?:total\s+realized\s*(?:p\/l|gain\/loss)?|realized\s+total|total\s*\(all\s*assets\))/i.test(l)) {
        var rNums = l.match(/-?\(?\$?\s*\d[\d,]*\.\d+\)?/g);
        if (rNums && rNums.length) {
          data.realizedPnlUsd = parseUsNumber(rNums[0]);
          evidence.realizedPnlUsd = makeEv(true, false, l);
        } else if (i + 1 < lines.length && !ibReject.test(lines[i + 1].trim())) {
          var rNext = lines[i + 1].match(/-?\(?\$?\s*\d[\d,]*\.\d+\)?/g);
          if (rNext && rNext.length) {
            data.realizedPnlUsd = parseUsNumber(rNext[0]);
            evidence.realizedPnlUsd = makeEv(true, false, l + ' → ' + lines[i + 1].trim());
          }
        }
      }
      if (!evidence.mvUsd.found && /^(?:stock|stocks|equities)\s+/i.test(l) && /net asset/i.test(raw)) {
        var sRes = extractWithNextLine(lines, i, null, parseUsNumber, ibReject);
        if (sRes) {
          data.mvUsd = Math.abs(sRes.nums[sRes.nums.length - 1]);
          evidence.mvUsd = makeEv(true, false, sRes.source);
        }
      }
      if (!evidence.cashUsd.found && /^cash\s+/i.test(l) && !/dividend/i.test(l)) {
        var caRes = extractWithNextLine(lines, i, null, parseUsNumber, ibReject);
        if (caRes) {
          data.cashUsd = Math.max(0, caRes.nums[caRes.nums.length - 1]);
          evidence.cashUsd = makeEv(true, false, caRes.source);
        }
      }
      if (!evidence.costUsd.found && /(?:total\s+cost\s+basis|cost\s+basis\s+total)/i.test(l)) {
        var coRes = extractWithNextLine(lines, i, null, parseUsNumber, ibReject);
        if (coRes) {
          data.costUsd = Math.abs(coRes.nums[0]);
          evidence.costUsd = makeEv(true, false, coRes.source);
        }
      }
      if (!evidence.divGrossUsd.found && /(?:total\s+dividends|dividends\s+total|total\s+usd\s+dividends)/i.test(l)) {
        var dvRes = extractWithNextLine(lines, i, null, parseUsNumber, ibReject);
        if (dvRes) {
          data.divGrossUsd = Math.abs(dvRes.nums[dvRes.nums.length - 1]);
          evidence.divGrossUsd = makeEv(true, false, dvRes.source);
        }
      }
      if (!evidence.whtUsd.found && /(?:total\s+withholding\s+tax|withholding\s+tax\s+total)/i.test(l)) {
        var wtRes = extractWithNextLine(lines, i, null, parseUsNumber, ibReject);
        if (wtRes) {
          data.whtUsd = Math.abs(wtRes.nums[wtRes.nums.length - 1]);
          evidence.whtUsd = makeEv(true, false, wtRes.source);
        }
      }
    }

    if (data.divGrossUsd > 0 && data.whtUsd > 0) {
      data.whtRate = (data.whtUsd / data.divGrossUsd) > 0.22 ? 30 : 15;
      evidence.whtRate = makeEv(false, true, 'Dihitung dari rasio Withholding / Dividen');
      var ibWhtRatio = data.whtUsd / data.divGrossUsd;
      if ((ibWhtRatio >= 0.145 && ibWhtRatio <= 0.155) || (ibWhtRatio >= 0.295 && ibWhtRatio <= 0.305)) {
        checks.push({ ok: true, text: 'Withholding Tax dividen konsisten dgn tarif ' + data.whtRate + '%' });
      } else {
        var ibWhtWarn = 'Rasio Withholding Tax (' + (ibWhtRatio * 100).toFixed(1) + '%) di luar tarif standar 15% atau 30% — cek ulang';
        checks.push({ ok: false, text: ibWhtWarn });
        warnings.push(ibWhtWarn);
      }
    }
    if (data.mvUsd > 0 && !data.costUsd) {
      data.costUsd = data.mvUsd;
      evidence.costUsd = makeEv(false, true, 'Estimasi otomatis: disamakan dgn Nilai 31 Des');
      checks.push({ ok: false, text: 'Cost Basis tidak tercantum terpisah (diisi estimasi = Nilai 31 Des)' });
      warnings.push('Cost Basis total tidak ditemukan terpisah di PDF IBKR; Modal Beli USD diisi sementara sama dengan Nilai 31 Des—silakan sesuaikan.');
    }
    if (data.realizedPnlUsd !== null && data.realizedPnlUsd < 0) {
      warnings.push('Realized P/L IBKR tercatat rugi (' + data.realizedPnlUsd + ' USD). Sesuai PMK 192/2018 dihitung Rp 0 dan tidak dapat mengurangi PKP gaji RI.');
    }

    var foundCount = keys.filter(function (k) { return evidence[k].found; }).length;
    if (foundCount > 0) {
      checks.push({ ok: true, text: foundCount + ' kolom angka terbaca dari ' + (isCsv ? 'CSV terstruktur' : 'teks PDF') });
    } else {
      checks.push({ ok: false, text: 'Belum ada kolom angka IBKR yang terbaca dari dokumen' });
    }

    return applyAuditStatus({
      broker: 'ibkr-activity',
      brokerLabel: 'IBKR · Activity Statement',
      taxYear: detectTaxYear(raw, filename),
      data: data,
      evidence: evidence,
      warnings: warnings
    }, keys, checks, meta);
  }

  function parseTokocrypto(text, filename, meta) {
    var raw = String(text || '');
    var lines = raw.split(/\r?\n/);
    var warnings = [];
    var keys = ['buyCost', 'mv', 'sellGross', 'sellTax'];
    var evidence = initEvidence(keys);
    var checks = [];
    var data = {
      buyCost: 0,
      mv: 0,
      sellGross: 0,
      sellTax: 0
    };

    var firstHeader = '';
    var headerIdx = -1;
    for (var i = 0; i < Math.min(lines.length, 6); i++) {
      if (/[,;]/.test(lines[i]) && /(?:type|side|jenis|amount|total|idr|pph|date|waktu)/i.test(lines[i])) {
        firstHeader = lines[i];
        headerIdx = i;
        break;
      }
    }

    if (headerIdx >= 0) {
      var delim = firstHeader.indexOf(';') >= 0 && firstHeader.indexOf(',') < 0 ? ';' : ',';
      var headers = firstHeader.split(delim).map(function (h) { return h.replace(/^"|"$/g, '').trim().toLowerCase(); });
      var colType = headers.findIndex(function (h) { return /type|side|jenis|transaksi/i.test(h); });
      var colTotal = headers.findIndex(function (h) { return /total|nilai|gross|value|idr|nominal/i.test(h) && !/pph|ppn|tax|fee/i.test(h); });
      var colPph = headers.findIndex(function (h) { return /pph|income\s*tax|pajak/i.test(h); });
      var colDate = headers.findIndex(function (h) { return /date|time|tanggal|waktu/i.test(h); });
      var hasPreAug25 = false, hasPostAug25 = false;
      var sellRows = 0, buyRows = 0, taxRows = 0;

      for (var r = headerIdx + 1; r < lines.length; r++) {
        var rowStr = lines[r].trim();
        if (!rowStr) continue;
        var cols = delim === ',' ? splitCsvRow(rowStr) : rowStr.split(';').map(function (c) { return c.replace(/^"|"$/g, '').trim(); });
        var kind = (cols[colType] || '').toLowerCase();
        var amt = colTotal >= 0 ? Math.abs(parseIndoNumber(cols[colTotal])) : 0;
        var pph = colPph >= 0 ? Math.abs(parseIndoNumber(cols[colPph])) : 0;

        if (colDate >= 0 && cols[colDate]) {
          var dm = cols[colDate].match(/(2025)-(\d{2})/);
          if (dm) {
            var mo = parseInt(dm[2], 10);
            if (mo < 8) hasPreAug25 = true;
            else hasPostAug25 = true;
          }
        }

        if (/sell|jual|swap/i.test(kind)) {
          data.sellGross += amt;
          data.sellTax += pph;
          sellRows++;
          if (pph > 0) taxRows++;
        } else if (/buy|beli/i.test(kind)) {
          data.buyCost += amt;
          buyRows++;
        }
      }
      if (sellRows > 0) evidence.sellGross = makeEv(true, false, 'CSV: agregasi ' + sellRows + ' transaksi jual/swap');
      if (taxRows > 0) evidence.sellTax = makeEv(true, false, 'CSV: total kolom PPh Pasal 22 (' + taxRows + ' baris)');
      if (buyRows > 0) evidence.buyCost = makeEv(true, false, 'CSV: agregasi ' + buyRows + ' transaksi beli');
      if (hasPreAug25 && hasPostAug25) {
        warnings.push('CSV berisi transaksi 2025 sebelum dan sesudah 1 Agt 2025 (masa transisi PMK 68/2022 0,1%+PPN → PMK 50/2025 0,21% PPh 22).');
      }
    } else {
      var nonNeg = function (n) { return n >= 0; };
      var tkReject = /^(?:total\s+(?:penjualan|sell|pembelian|buy)|nilai\s+transaksi|bruto\s+jual|pph\s*(?:pasal|ps\.?)?\s*22|modal\s+beli|harga\s+perolehan|nilai\s+pasar|market\s+value|saldo\s+akhir)/i;
      for (var tIdx = 0; tIdx < lines.length; tIdx++) {
        var l = lines[tIdx].trim();
        if (!l) continue;
        if (!evidence.sellGross.found && /(?:total\s+(?:penjualan|sell)|nilai\s+transaksi\s+jual|bruto\s+jual)/i.test(l)) {
          var sRes = extractWithNextLine(lines, tIdx, null, parseIndoNumber, tkReject, nonNeg);
          if (sRes) {
            data.sellGross = sRes.nums[sRes.nums.length - 1];
            evidence.sellGross = makeEv(true, false, sRes.source);
          }
        }
        if (!evidence.sellTax.found && /pph\s*(?:pasal|ps\.?)?\s*22/i.test(l)) {
          var tRes = extractWithNextLine(lines, tIdx, /0[,.]21\s*%|0[,.]1\s*%/g, parseIndoNumber, tkReject, nonNeg);
          if (tRes) {
            data.sellTax = tRes.nums[tRes.nums.length - 1];
            evidence.sellTax = makeEv(true, false, tRes.source);
          }
        }
        if (!evidence.buyCost.found && /(?:total\s+(?:pembelian|buy)|modal\s+beli|harga\s+perolehan)/i.test(l)) {
          var bRes = extractWithNextLine(lines, tIdx, null, parseIndoNumber, tkReject, nonNeg);
          if (bRes) {
            data.buyCost = bRes.nums[bRes.nums.length - 1];
            evidence.buyCost = makeEv(true, false, bRes.source);
          }
        }
        if (!evidence.mv.found && /(?:nilai\s+pasar|market\s+value|saldo\s+akhir(?:\s+31\s+des)?)/i.test(l)) {
          var mRes = extractWithNextLine(lines, tIdx, null, parseIndoNumber, tkReject, nonNeg);
          if (mRes) {
            data.mv = mRes.nums[mRes.nums.length - 1];
            evidence.mv = makeEv(true, false, mRes.source);
          }
        }
      }
    }

    if (evidence.sellGross.found && evidence.sellTax.found && data.sellGross > 0) {
      var tkRatio = data.sellTax / data.sellGross;
      if (tkRatio >= 0.0009 && tkRatio <= 0.0023) {
        checks.push({ ok: true, text: 'PPh Pasal 22 sesuai rentang tarif PFAK (0,1% – 0,21%)' });
      } else {
        var tkWarn = 'Rasio PPh 22 (' + (tkRatio * 100).toFixed(2) + '%) di luar rentang 0,1%–0,21% — cek ulang';
        checks.push({ ok: false, text: tkWarn });
        warnings.push(tkWarn);
      }
    }

    if (data.sellGross > 0 && !data.sellTax) {
      data.sellTax = Math.round(data.sellGross * 0.0021);
      evidence.sellTax = makeEv(false, true, 'Estimasi otomatis: PPh 22 0,21% × Total Jual');
    }
    if (data.buyCost > 0 && !data.mv) {
      data.mv = data.buyCost;
      evidence.mv = makeEv(false, true, 'Estimasi otomatis: disamakan dgn Modal Beli');
      checks.push({ ok: false, text: 'Nilai Pasar 31 Des BTC tidak tercantum (isi manual sesuai harga pasar 31 Des)' });
      warnings.push('Laporan riwayat pajak Tokocrypto tidak mencantumkan Nilai Pasar 31 Des; isi manual Nilai Pasar akhir tahun BTC Anda untuk L-1 Kode 039.');
    }

    var foundCount = keys.filter(function (k) { return evidence[k].found; }).length;
    if (foundCount > 0) {
      checks.push({ ok: true, text: foundCount + ' kolom angka terbaca dari ' + (headerIdx >= 0 ? 'CSV terstruktur' : 'teks PDF') });
    } else {
      checks.push({ ok: false, text: 'Belum ada kolom transaksi Tokocrypto yang terbaca' });
    }

    return applyAuditStatus({
      broker: 'tokocrypto',
      brokerLabel: 'Kripto · Tokocrypto',
      taxYear: detectTaxYear(raw, filename),
      data: data,
      evidence: evidence,
      warnings: warnings
    }, keys, checks, meta);
  }

  function parseDocument(text, filename, meta) {
    var kind = detectBroker(text, filename);
    if (kind === 'stockbit') return parseStockbit(text, filename, meta);
    if (kind === 'ibkr-1042s') return parseIbkr1042s(text, filename, meta);
    if (kind === 'ibkr-activity') return parseIbkrActivity(text, filename, meta);
    if (kind === 'tokocrypto') return parseTokocrypto(text, filename, meta);
    return {
      broker: 'unknown',
      brokerLabel: 'Dokumen Tidak Dikenali',
      taxYear: null,
      data: {},
      evidence: {},
      audit: {
        status: 'error',
        label: 'Tidak Dikenali',
        checks: [{ ok: false, text: 'Isi dokumen tidak memuat penanda resmi Stockbit, IBKR (1042-S / Activity Statement), maupun Tokocrypto.' }]
      },
      warnings: ['Format dokumen tidak cocok dengan pola Stockbit Tax Report, IBKR 1042-S / Activity Statement, maupun Tokocrypto Tax History.']
    };
  }

  var DEMO_SAMPLES = [
    {
      filename: 'Stockbit_Tax_Report_2026.pdf',
      text: [
        'PT STOCKBIT SEKURITAS DIGITAL',
        'Laporan Pajak Tahunan (Tax Report) - Tahun Pajak 2026',
        '1. Penjualan Saham di Bursa Efek   Rp 20.000.000   PPh Final 0,1%   Rp 20.000',
        '2. Deviden Tunai                   Rp 4.000.000',
        'Harga Perolehan Portofolio 31 Des  Rp 25.000.000',
        'Saldo Cash RDN 31 Des              Rp 750.000'
      ].join('\n')
    },
    {
      filename: 'IBKR_Form_1042S_2026.pdf',
      text: [
        'Form 1042-S Foreign Person\'s U.S. Source Income Subject to Withholding',
        'Interactive Brokers LLC · Tax Year 2026',
        'Box 2 Gross income: $600.00',
        'Tax rate: 15.00%',
        'Box 7a Federal tax withheld: $90.00'
      ].join('\n')
    },
    {
      filename: 'IBKR_Activity_Statement_2026.csv',
      text: [
        'Statement,Header,Field Name,Field Value',
        'Statement,Data,Period,January 1, 2026 - December 31, 2026',
        'Net Asset Value,Data,Cash,120.00,120.00,120.00,150.00',
        'Net Asset Value,Data,Stock,3000.00,3200.00,3400.00,3600.00',
        'Open Positions,Total,Summary,Stocks,,,3000.00,0,0,3000.00,0,3600.00',
        'Realized & Unrealized Performance Summary,Total,,0,0,0,0,0,0,1200.00,0,0,0,600.00',
        'Dividends,Total,,USD,600.00',
        'Withholding Tax,Total,,USD,-90.00'
      ].join('\n')
    },
    {
      filename: 'Tokocrypto_Tax_History_2026.csv',
      text: [
        'Date,Type,Asset,Total (IDR),PPh Pasal 22 (IDR),PPN (IDR)',
        '2026-02-10,BUY,BTC,12.000.000,0,0',
        '2026-06-18,SELL,BTC,8.000.000,16.800,0'
      ].join('\n')
    }
  ];

  return {
    parseIndoNumber: parseIndoNumber,
    parseUsNumber: parseUsNumber,
    reconstructPdfLines: reconstructPdfLines,
    extractPdfTextFallback: extractPdfTextFallback,
    detectBroker: detectBroker,
    parseDocument: parseDocument,
    DEMO_SAMPLES: DEMO_SAMPLES
  };
}));
