/**
 * Uji TDD Plugin Native Android Google ML Kit Thin (ReceiptOcrPlugin.java),
 * dependensi Gradle thin, dan pendaftaran di MainActivity.java.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');

test('1. android/app/build.gradle memuat dependensi thin play-services-mlkit-text-recognition', () => {
  const gradle = fs.readFileSync(path.join(ROOT, 'android', 'app', 'build.gradle'), 'utf8');
  assert.match(
    gradle,
    /implementation\s+["']com\.google\.android\.gms:play-services-mlkit-text-recognition:19\.0\.1["']/,
    'Dependensi thin ML Kit text recognition 19.0.1 wajib ada di android/app/build.gradle'
  );
});

test('2. MainActivity.java mendaftarkan ReceiptOcrPlugin sebelum super.onCreate', () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'android', 'app', 'src', 'main', 'java', 'id', 'renkeu', 'app', 'MainActivity.java'),
    'utf8'
  );
  const apkIdx = src.indexOf('registerPlugin(ApkInstallerPlugin.class)');
  const nfcIdx = src.indexOf('registerPlugin(NfcEmoneyPlugin.class)');
  const ocrIdx = src.indexOf('registerPlugin(ReceiptOcrPlugin.class)');
  const superIdx = src.indexOf('super.onCreate(');
  assert.ok(apkIdx > 0, 'ApkInstallerPlugin harus tetap terdaftar');
  assert.ok(nfcIdx > 0, 'NfcEmoneyPlugin harus tetap terdaftar');
  assert.ok(ocrIdx > 0, 'ReceiptOcrPlugin wajib terdaftar di MainActivity.java');
  assert.ok(superIdx > 0 && ocrIdx < superIdx, 'ReceiptOcrPlugin wajib dipanggil SEBELUM super.onCreate');
});

test('3. ReceiptOcrPlugin.java: Capacitor 8 plugin, downscale inSampleSize, normalized bbox & recycle', () => {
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
    'ReceiptOcrPlugin.java'
  );
  assert.ok(fs.existsSync(pluginPath), 'ReceiptOcrPlugin.java wajib ada');
  const src = fs.readFileSync(pluginPath, 'utf8');
  assert.match(src, /package\s+id\.renkeu\.app;/);
  assert.match(src, /@CapacitorPlugin\s*\(\s*name\s*=\s*"ReceiptOcr"\s*\)/);
  assert.match(src, /@PluginMethod[\s\S]*?public\s+void\s+recognizeReceipt\s*\(\s*PluginCall\s+call\s*\)/);
  assert.ok(src.includes('inJustDecodeBounds'), 'Harus membaca dimensi gambar dengan inJustDecodeBounds');
  assert.ok(src.includes('inSampleSize'), 'Harus memakai inSampleSize untuk downscale memori aman');
  assert.ok(src.includes('TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)'), 'Harus memakai Google ML Kit thin TextRecognition');
  assert.ok(src.includes('bitmap.recycle()'), 'Harus memanggil bitmap.recycle() untuk mencegah OOM');
  assert.ok(src.includes('"blocks"') && src.includes('"box"'), 'Harus mengembalikan blocks dengan bounding box');
  assert.ok(src.includes('block.getLines()') && src.includes('Text.Line'), 'Harus mengiterasi per-baris (block.getLines / Text.Line) agar kotak rapat memeluk tiap baris');
  assert.ok(src.includes('handleOnDestroy'), 'Harus menutup recognizer pada handleOnDestroy');
});
