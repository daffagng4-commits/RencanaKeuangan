/**
 * Uji Unit Perilaku TDD Fase 7 — Runtime OCR lokal <= 2 pass & Voice Controller 10 detik.
 * Menguji eksekusi perilaku nyata (bukan sekadar cek konfigurasi statis):
 *   1. OCR berhenti di tepat 1 pass bila Pass 1 sudah menghasilkan nominal valid.
 *   2. OCR menjalankan maksimal Pass 2 (<= 2 pass) bila Pass 1 belum menemukan nominal.
 *   3. OCR timeout menolak dengan OCR_TIMEOUT dan memanggil rkTerminateOcrWorker() + worker.terminate().
 *   4. Voice default silenceMs=10000 & rkMergeVoiceTranscript menggabung tanpa duplikasi.
 *   5. Voice auto-resume saat no-speech / aborted & berhenti otomatis dengan alasan 'silence'.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('../schedule/ui.js');

async function bootApkWithCanvasMock() {
  const t = boot();
  await t.ready();
  const { w } = t;
  w.__today = '2026-12-19';
  w.setShellMode('mobile-app');

  const proto = w.HTMLCanvasElement && w.HTMLCanvasElement.prototype;
  if (proto) {
    proto.getContext = function () {
      const canvas = this;
      return {
        fillStyle: '#FFFFFF',
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high',
        fillRect() {},
        drawImage() {},
        getImageData(_x, _y, cw, ch) {
          const ww = Math.max(1, cw || canvas.width || 40);
          const hh = Math.max(1, ch || canvas.height || 60);
          return { data: new Uint8ClampedArray(ww * hh * 4).fill(240), width: ww, height: hh };
        },
        createImageData(cw, ch) {
          const ww = Math.max(1, cw || canvas.width || 40);
          const hh = Math.max(1, ch || canvas.height || 60);
          return { data: new Uint8ClampedArray(ww * hh * 4).fill(255), width: ww, height: hh };
        },
        putImageData() {},
      };
    };
    proto.toDataURL = function () {
      return 'data:image/jpeg;base64,/9j/2wCEAA==';
    };
  }
  w.createImageBitmap = async function () {
    return { width: 40, height: 60, close() {} };
  };
  return t;
}

test('1. OCR berhenti di tepat 1 pass bila Pass 1 sudah menghasilkan nominal valid', async () => {
  const t = await bootApkWithCanvasMock();
  const { w } = t;
  try {
    let recognizeCalls = 0;
    w.Tesseract = {
      async createWorker() {
        return {
          async setParameters() {},
          async recognize() {
            recognizeCalls++;
            return { data: { text: 'INDOMARET\nSusu UHT 45.000\nTOTAL Rp 45.000' } };
          },
          async terminate() {},
        };
      },
    };
    const fakeFile = new w.Blob(['img'], { type: 'image/png' });
    const res = await w.rkRunLocalReceiptOcr(fakeFile, { today: '2026-12-19', timeoutMs: 5000 });
    assert.equal(recognizeCalls, 1, 'Pass 2 tidak boleh dipanggil jika Pass 1 valid');
    assert.equal(res.passesRun, 1, 'passesRun harus tepat 1');
    assert.equal(res.parsed.amt, 45000, 'nominal hasil Pass 1 harus 45000');
  } finally {
    w.close();
  }
});

test('2. OCR menjalankan Pass 2 (maksimal <= 2 pass) bila Pass 1 gagal menemukan nominal', async () => {
  const t = await bootApkWithCanvasMock();
  const { w } = t;
  try {
    let recognizeCalls = 0;
    w.Tesseract = {
      async createWorker() {
        return {
          async setParameters() {},
          async recognize() {
            recognizeCalls++;
            if (recognizeCalls === 1) return { data: { text: 'STRUK BURAM TIDAK TERBACA' } };
            return { data: { text: 'GRAND TOTAL Rp 128.500\nTUNAI 150.000' } };
          },
          async terminate() {},
        };
      },
    };
    const fakeFile = new w.Blob(['img'], { type: 'image/png' });
    const res = await w.rkRunLocalReceiptOcr(fakeFile, { today: '2026-12-19', timeoutMs: 5000 });
    assert.equal(recognizeCalls, 2, 'OCR harus menjalankan maksimal tepat 2 pass');
    assert.equal(res.passesRun, 2, 'passesRun harus 2');
    assert.equal(res.parsed.amt, 128500, 'nominal hasil Pass 2 harus 128500');
  } finally {
    w.close();
  }
});

test('3. OCR timeout menolak dengan OCR_TIMEOUT dan memanggil rkTerminateOcrWorker() + worker.terminate()', async () => {
  const t = await bootApkWithCanvasMock();
  const { w } = t;
  try {
    assert.equal(w.RK_APK_SCAN_CFG.timeoutMs, 15000, 'default timeoutMs OCR tetap 15000ms');
    let workerTerminateCalls = 0;
    let spyCalled = false;
    w.Tesseract = {
      async createWorker() {
        return {
          async setParameters() {},
          recognize() { return new Promise(() => {}); },
          async terminate() { workerTerminateCalls++; },
        };
      },
    };
    const origTerminate = w.rkTerminateOcrWorker;
    w.rkTerminateOcrWorker = function () {
      spyCalled = true;
      return origTerminate.apply(this, arguments);
    };

    const t0 = Date.now();
    const fakeFile = new w.Blob(['img'], { type: 'image/png' });
    await assert.rejects(
      () => w.rkRunLocalReceiptOcr(fakeFile, { today: '2026-12-19', timeoutMs: 120 }),
      /OCR_TIMEOUT/,
    );
    const elapsed = Date.now() - t0;
    assert.ok(elapsed < 800, `timeoutMs pendek (120ms) harus segera menolak, aktual ${elapsed}ms`);
    assert.equal(spyCalled, true, 'rkTerminateOcrWorker() harus dipanggil saat OCR_TIMEOUT');
    assert.ok(workerTerminateCalls >= 1, 'worker.terminate() harus dipanggil saat OCR_TIMEOUT');
  } finally {
    w.close();
  }
});

test('4. Voice default silenceMs=10000 dan rkMergeVoiceTranscript menggabung tanpa duplikasi', async () => {
  const t = await bootApkWithCanvasMock();
  const { w } = t;
  try {
    assert.equal(w.RK_APK_VOICE_CFG.silenceMs, 10000, 'default RK_APK_VOICE_CFG.silenceMs harus 10000ms');
    assert.equal(w.rkCreateApkVoiceController({}).silenceMs, 10000, 'default controller silenceMs harus 10000ms');
    assert.equal(typeof w.rkMergeVoiceTranscript, 'function', 'window.rkMergeVoiceTranscript harus diekspor');
    assert.equal(w.rkMergeVoiceTranscript('kopi 25rb', 'kopi 25rb'), 'kopi 25rb', 'exact repeat tidak diduplikasi');
    assert.equal(w.rkMergeVoiceTranscript('kopi', 'kopi susu'), 'kopi susu', 'prefix extension tidak diduplikasi');
    assert.equal(w.rkMergeVoiceTranscript('beli kopi', 'kopi 25rb'), 'beli kopi 25rb', 'overlap batas kata tidak diduplikasi');
    assert.equal(w.rkMergeVoiceTranscript('kopi 25rb', 'roti 15rb'), 'kopi 25rb roti 15rb', 'frasa berbeda digabung bersih');
  } finally {
    w.close();
  }
});

test('5. Voice auto-resume pada no-speech/aborted lalu berhenti otomatis saat silence tercapai', async () => {
  const t = await bootApkWithCanvasMock();
  const { w } = t;
  try {
    const instances = [];
    let startCount = 0;
    class MockSR {
      constructor() {
        this.lang = '';
        this.continuous = false;
        this.interimResults = false;
        this.onresult = null;
        this.onerror = null;
        this.onend = null;
        instances.push(this);
      }
      start() { startCount++; }
      abort() {}
    }
    w.SpeechRecognition = MockSR;
    delete w.webkitSpeechRecognition;

    const states = [];
    const transcripts = [];
    const completed = [];
    const ctrl = w.rkCreateApkVoiceController({
      silenceMs: 700,
      isSheetOpen: () => true,
      onStateChange: (st, meta) => states.push({ st, reason: meta && meta.reason, resumed: !!(meta && meta.resumed) }),
      onTranscript: (txt) => transcripts.push(txt),
      onComplete: (txt, reason) => completed.push({ txt, reason }),
    });

    assert.equal(ctrl.silenceMs, 700, 'silenceMs uji 700ms harus dihormati');
    assert.equal(ctrl.start(), true, 'voice controller mulai listening');
    assert.equal(startCount, 1);

    const rec = instances[0];
    const emit = (items) => rec.onresult({
      results: items.map(([text, isFinal]) => Object.assign([{ transcript: text }], { isFinal })),
    });

    // Sesi 1: final + interim overlap
    emit([['kopi 25rb', true], ['kopi 25rb roti', false]]);
    assert.equal(transcripts[transcripts.length - 1], 'kopi 25rb roti', 'final + interim tidak duplikasi');

    // no-speech -> onend -> auto-resume (debounce 150ms di v2-runtime.js)
    rec.onerror({ error: 'no-speech' });
    rec.onend();
    await new Promise((r) => setTimeout(r, 200));
    assert.ok(startCount >= 2, `no-speech harus memicu auto-resume (startCount=${startCount})`);
    assert.equal(ctrl.isListening(), true, 'tetap listening setelah no-speech');

    // aborted -> onend -> auto-resume
    const rec2 = instances[instances.length - 1];
    rec2.onerror({ error: 'aborted' });
    rec2.onend();
    await new Promise((r) => setTimeout(r, 200));
    assert.ok(startCount >= 3, `aborted harus memicu auto-resume (startCount=${startCount})`);
    assert.equal(ctrl.isListening(), true, 'tetap listening setelah aborted');

    // Sesi baru setelah resume: final baru digabung tanpa menghapus sesi 1
    const rec3 = instances[instances.length - 1];
    rec3.onresult({ results: [Object.assign([{ transcript: 'roti 15rb' }], { isFinal: true })] });
    assert.equal(transcripts[transcripts.length - 1], 'kopi 25rb roti 15rb', 'hasil lintas auto-resume digabung bersih');

    // Tunggu silenceMs tercapai
    await new Promise((r) => setTimeout(r, 780));
    assert.equal(ctrl.isListening(), false, 'harus berhenti otomatis setelah hening mencapai silenceMs');
    const lastStop = states.filter((s) => s.st === 'stopped' || s.st === 'idle').pop();
    assert.equal(lastStop && lastStop.reason, 'silence', 'state stopped/idle reason harus silence');
    assert.equal(completed.length, 1, 'onComplete dipanggil sekali');
    assert.equal(completed[0].reason, 'silence', 'onComplete reason harus silence');
    assert.equal(completed[0].txt, 'kopi 25rb roti 15rb', 'transkrip final utuh tanpa duplikasi');
  } finally {
    w.close();
  }
});
