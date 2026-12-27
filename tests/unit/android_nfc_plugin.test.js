/**
 * Uji TDD Fase 6 — Plugin Native Android NFC e-Money (read-only ISO-DEP),
 * izin AndroidManifest.xml, pendaftaran MainActivity.java, & bridge Capacitor 8 apk-shell.js.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { boot } = require('../schedule/ui.js');

const ROOT = path.join(__dirname, '..', '..');

test('1. AndroidManifest.xml memuat izin NFC, CAMERA, RECORD_AUDIO, MODIFY_AUDIO_SETTINGS & uses-feature optional', () => {
  const xml = fs.readFileSync(
    path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'),
    'utf8',
  );

  for (const perm of [
    'android.permission.NFC',
    'android.permission.CAMERA',
    'android.permission.RECORD_AUDIO',
    'android.permission.MODIFY_AUDIO_SETTINGS',
    'android.permission.REQUEST_INSTALL_PACKAGES',
  ]) {
    assert.match(
      xml,
      new RegExp('<uses-permission\\s+android:name="' + perm.replace(/\./g, '\\.') + '"\\s*/>'),
      'AndroidManifest.xml harus memuat ' + perm,
    );
  }

  for (const feat of [
    'android.hardware.nfc',
    'android.hardware.camera',
    'android.hardware.microphone',
  ]) {
    assert.match(
      xml,
      new RegExp('<uses-feature\\s+android:name="' + feat.replace(/\./g, '\\.') + '"\\s+android:required="false"\\s*/>'),
      'AndroidManifest.xml harus menandai ' + feat + ' sebagai required="false"',
    );
  }

  assert.match(xml, /android:authorities="\$\{applicationId\}\.fileprovider"/, 'FileProvider harus tetap utuh');
  assert.match(xml, /android:scheme="id\.renkeu\.app"\s+android:host="auth"/, 'deep link id.renkeu.app://auth harus tetap utuh');
});

test('2. MainActivity.java mendaftarkan ApkInstallerPlugin & NfcEmoneyPlugin sebelum super.onCreate', () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'android', 'app', 'src', 'main', 'java', 'id', 'renkeu', 'app', 'MainActivity.java'),
    'utf8',
  );
  const apkIdx = src.indexOf('registerPlugin(ApkInstallerPlugin.class)');
  const nfcIdx = src.indexOf('registerPlugin(NfcEmoneyPlugin.class)');
  const superIdx = src.indexOf('super.onCreate(');
  assert.ok(apkIdx > 0, 'MainActivity harus tetap mendaftarkan ApkInstallerPlugin.class');
  assert.ok(nfcIdx > 0, 'MainActivity harus mendaftarkan NfcEmoneyPlugin.class');
  assert.ok(superIdx > 0 && apkIdx < superIdx && nfcIdx < superIdx, 'Kedua registerPlugin harus dipanggil SEBELUM super.onCreate');
  assert.ok(src.includes('WindowCompat.setDecorFitsSystemWindows(getWindow(), false)'), 'Edge-to-edge WindowCompat harus tetap utuh');
});

test('3. NfcEmoneyPlugin.java read-only ISO-DEP: 5 method, readerMode lifecycle, 4 kartu, 0 APDU tulis/debit', () => {
  const pluginPath = path.join(
    ROOT,
    'android',
    'app',
    'src',
    'main',
    'java',
    'id',
    'renkeu',
    'app',
    'NfcEmoneyPlugin.java',
  );
  assert.ok(fs.existsSync(pluginPath), 'NfcEmoneyPlugin.java harus ada');
  const src = fs.readFileSync(pluginPath, 'utf8');

  assert.match(src, /@CapacitorPlugin\s*\(\s*name\s*=\s*"NfcEmoney"\s*\)/, 'Anotasi @CapacitorPlugin(name = "NfcEmoney") wajib ada');
  for (const methodName of ['isSupported', 'isEnabled', 'openNfcSettings', 'startScan', 'stopScan']) {
    assert.match(
      src,
      new RegExp('@PluginMethod[\\s\\S]*?public\\s+void\\s+' + methodName + '\\s*\\('),
      'Metode @PluginMethod ' + methodName + ' wajib ada',
    );
  }

  assert.ok(src.includes('enableReaderMode'), 'Harus memakai NfcAdapter.enableReaderMode');
  assert.ok(src.includes('import android.nfc.tech.NfcB;'), 'Harus mengimpor android.nfc.tech.NfcB');
  assert.ok(src.includes('NfcB.get(tag)'), 'Harus mendeteksi teknologi NfcB untuk memprioritaskan BNI TapCash');
  assert.ok(src.includes('FLAG_READER_NFC_A'), 'Harus mengaktifkan FLAG_READER_NFC_A');
  assert.ok(src.includes('FLAG_READER_NFC_B'), 'Harus mengaktifkan FLAG_READER_NFC_B');
  assert.ok(src.includes('FLAG_READER_NFC_F'), 'Harus mengaktifkan FLAG_READER_NFC_F');
  assert.ok(src.includes('FLAG_READER_NFC_V'), 'Harus mengaktifkan FLAG_READER_NFC_V');
  assert.ok(src.includes('FLAG_READER_SKIP_NDEF_CHECK'), 'Harus mengaktifkan FLAG_READER_SKIP_NDEF_CHECK');
  assert.ok(src.includes('FLAG_READER_NO_PLATFORM_SOUNDS'), 'Harus mengaktifkan FLAG_READER_NO_PLATFORM_SOUNDS');
  assert.ok(src.includes('EXTRA_READER_PRESENCE_CHECK_DELAY'), 'Harus menyertakan EXTRA_READER_PRESENCE_CHECK_DELAY via Bundle');
  assert.ok(src.includes('wantScan'), 'Harus memisahkan flag wantScan agar handleOnResume mengaktifkan ulang readerMode');
  assert.match(src, /protected\s+void\s+handleOnResume\s*\(/, 'Harus meng-override handleOnResume()');
  assert.ok(src.includes('lastTagProcessedAt') && src.includes('1200'), 'Harus memiliki debounce tap 1200ms');
  assert.ok(src.includes('AtomicBoolean') && src.includes('inFlight'), 'Harus memiliki guard inFlight AtomicBoolean');
  assert.ok(src.includes('9032030000') && src.includes('903203000000'), 'Harus mencoba direct CEPAS GET PURSE 9032030000 & 903203000000');
  assert.ok(src.includes('00A40000023F00'), 'Harus memiliki fallback SELECT MF 00A40000023F00 untuk TapCash');
  assert.match(src, /if\s*\(\s*isNfcB\s*\)\s*\{[\s\S]*?tryReadTapCash\(isoDep\)/, 'isNfcB harus memanggil tryReadTapCash pertama kali');
  assert.ok(src.includes('disableReaderMode'), 'Harus memanggil disableReaderMode');
  assert.match(src, /protected\s+void\s+handleOnPause\s*\([\s\S]*?disableReaderMode|stopReaderMode/, 'handleOnPause harus melepas readerMode');
  assert.match(src, /protected\s+void\s+handleOnDestroy\s*\([\s\S]*?disableReaderMode|stopReaderMode/, 'handleOnDestroy harus melepas readerMode');
  assert.ok(src.includes('IsoDep'), 'Harus membaca melalui ISO-DEP (IsoDep)');
  assert.ok(src.includes('notifyListeners("nfcCardRead"'), 'Harus mengirim event nfcCardRead');
  assert.ok(src.includes('notifyListeners("nfcScanError"'), 'Harus mengirim event nfcScanError');
  assert.ok(src.includes('ACTION_NFC_SETTINGS'), 'openNfcSettings harus membuka ACTION_NFC_SETTINGS');

  // 4 pembaca kartu & AID
  for (const token of ['emoney', 'flazz', 'tapcash', 'brizzi', '00000000000001', 'A0000000180F0000018001', 'A0000000010001', '0000010001']) {
    assert.ok(src.includes(token), 'NfcEmoneyPlugin.java harus mencakup ' + token);
  }

  // Larangan keras APDU tulis / debit / modifikasi
  const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const forbidden of ['UPDATE_BINARY', 'WRITE_BINARY', '0xD6', '0xD0', '0xDC', '0xE2']) {
    assert.equal(codeOnly.toUpperCase().includes(forbidden.toUpperCase()), false, 'DILARANG memuat perintah tulis/debit ' + forbidden);
  }
});

test('4. Integrasi JSDOM bridge window.rkApkNfc (Capacitor 8 addListener, NFC mati, error, cleanup, non-native)', async () => {
  const t = boot();
  await t.ready();
  const { w, $, click, errs } = t;
  try {
    w.setShellMode('mobile-app');
    w.renderAll();

    // A. Non-native browser guard (tanpa plugin Capacitor)
    w.Capacitor = { isNativePlatform: () => false, Plugins: {} };
    w.rkApkNfc.openSheet();
    await new Promise((r) => setTimeout(r, 20));
    const sh = $('m-sheet-nfc-emoney');
    assert.ok(sh && sh.classList.contains('open'), 'Sheet NFC terbuka di mode non-native');
    assert.match(sh.textContent, /NFC hanya tersedia di perangkat Android/i, 'Pesan ramah non-native tampil');
    assert.equal(/SIMULASI TAP NFC/i.test(sh.textContent), false, 'Nol teks simulasi proto di produksi');
    w.rkApkNfc.closeSheet();

    // B. Mock plugin Capacitor 8 dengan addListener + remove()
    const listeners = {};
    const stats = { start: 0, stop: 0, settings: 0, removed: 0 };
    let enabledFlag = true;
    let supportedFlag = true;

    w.Capacitor = {
      isNativePlatform: () => true,
      Plugins: {
        NfcEmoney: {
          isSupported: () => Promise.resolve({ supported: supportedFlag }),
          isEnabled: () => Promise.resolve({ enabled: enabledFlag }),
          openNfcSettings: () => { stats.settings++; return Promise.resolve(); },
          startScan: () => { stats.start++; return Promise.resolve(); },
          stopScan: () => { stats.stop++; return Promise.resolve(); },
          addListener: (evt, cb) => {
            listeners[evt] = cb;
            return Promise.resolve({
              remove: () => {
                stats.removed++;
                if (listeners[evt] === cb) delete listeners[evt];
                return Promise.resolve();
              },
            });
          },
        },
      },
    };

    // State 1: NFC aktif -> attach listener + startScan -> baca kartu -> tampil hasil
    w.rkApkNfc.openSheet();
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(stats.start, 1, 'startScan dipanggil saat sheet NFC dibuka');
    assert.equal(typeof listeners.nfcCardRead, 'function', 'listener nfcCardRead terdaftar');
    assert.equal(typeof listeners.nfcScanError, 'function', 'listener nfcScanError terdaftar');

    listeners.nfcCardRead({
      id: 'emoney',
      brand: 'Mandiri e-Money',
      cardNumber: '6032 - 9827 - 1234 - 5678',
      rawNumber: '6032982712345678',
      balance: 145500,
    });
    await new Promise((r) => setTimeout(r, 10));
    assert.match(sh.textContent, /6032\s*-\s*9827\s*-\s*1234\s*-\s*5678/, 'Nomor kartu terformat tampil');
    assert.match(sh.textContent, /145\.500/, 'Saldo kartu terformat Rp tampil');
    assert.ok($('m-nfc-copy-num'), 'Tombol salin nomor kartu tampil');
    assert.ok($('m-nfc-scan-again'), 'Tombol scan ulang tampil');
    assert.equal(stats.stop, 0, 'ReaderMode TIDAK dimatikan setelah nfcCardRead selama sheet masih terbuka');

    // Klik scan ulang -> re-arm scan -> emit error ramah
    click($('m-nfc-scan-again'));
    await new Promise((r) => setTimeout(r, 30));
    assert.ok(stats.start >= 2, 'Klik Cek Kartu Lain memanggil startScan ulang');
    listeners.nfcScanError({ code: 'TAG_LOST', message: 'Kartu tergeser terlalu cepat. Tahan 1–2 detik.' });
    await new Promise((r) => setTimeout(r, 10));
    assert.match(sh.textContent, /Gagal Membaca Kartu/i, 'Judul error ramah tampil');
    assert.match(sh.textContent, /Kartu tergeser terlalu cepat/i, 'Pesan error dari native tampil');
    assert.equal(stats.stop, 0, 'ReaderMode TIDAK dimatikan setelah nfcScanError selama sheet masih terbuka');

    // Tutup sheet -> stopScan + remove() listener
    w.rkApkNfc.closeSheet();
    await new Promise((r) => setTimeout(r, 30));
    assert.ok(stats.stop >= 1, 'stopScan dipanggil saat sheet ditutup');
    assert.ok(stats.removed >= 2, 'Listener nfcCardRead & nfcScanError dilepas saat sheet ditutup');

    // State 2: NFC mati -> tampil tombol Buka Pengaturan NFC -> memanggil openNfcSettings()
    enabledFlag = false;
    w.rkApkNfc.openSheet();
    await new Promise((r) => setTimeout(r, 30));
    const enableBtn = $('m-nfc-enable-btn');
    assert.ok(enableBtn, 'Tombol #m-nfc-enable-btn tampil saat NFC mati');
    assert.match(enableBtn.textContent, /Buka Pengaturan NFC/i, 'Label tombol adalah Buka Pengaturan NFC');
    click(enableBtn);
    assert.equal(stats.settings, 1, 'Klik Buka Pengaturan NFC memanggil openNfcSettings()');
    w.rkApkNfc.closeSheet();

    // State 3: Hardware tidak mendukung NFC -> tampil pesan tidak tersedia + toast
    supportedFlag = false;
    w.rkApkNfc.openSheet();
    await new Promise((r) => setTimeout(r, 30));
    assert.match(sh.textContent, /NFC Tidak Tersedia/i, 'Pesan NFC tidak tersedia tampil saat hardware tidak mendukung');
    assert.equal(/SIMULASI TAP NFC/i.test(sh.textContent), false, 'Nol teks simulasi proto');
    w.rkApkNfc.closeSheet();

    assert.equal(errs.length, 0, 'Tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});
