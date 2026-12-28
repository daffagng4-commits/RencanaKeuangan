'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { boot } = require('../schedule/ui.js');

const ROOT = path.join(__dirname, '..', '..');
const META_URL = 'https://github.com/daffagng4-commits/RencanaKeuangan/releases/download/apk-latest/apk-meta.json';
const DL_PREFIX = 'https://github.com/daffagng4-commits/RencanaKeuangan/releases/download/';

function mkMeta(runNo, extra) {
  return Object.assign({
    run: runNo,
    sha: 'abc1234',
    versionCode: runNo,
    builtAt: '2026-12-29T05:00:00Z',
    sha256: 'deadbeef01234567',
    msg: 'Build cepat ' + runNo,
    assetName: 'renkeu-' + runNo + '.apk',
    url: DL_PREFIX + 'apk-latest/renkeu-' + runNo + '.apk',
  }, extra || {});
}

test('1. Worker GET /api/apk-latest: CORS, validasi URL, 404/502, cache 60s, 0 api.github.com', async () => {
  const workerSrc = fs.readFileSync(path.join(ROOT, 'bot', 'worker.mjs'), 'utf8');
  assert.ok(!/api\.github\.com/i.test(workerSrc), 'bot/worker.mjs tidak boleh memanggil api.github.com');

  const mod = await import(pathToFileURL(path.join(ROOT, 'bot', 'worker.mjs')).href);
  assert.equal(typeof mod.handleApkLatest, 'function');
  assert.equal(typeof mod.sanitizeApkLatestPayload, 'function');
  const worker = mod.default;

  const optRes = await worker.fetch(new Request('https://example.com/api/apk-latest', { method: 'OPTIONS' }), {});
  assert.equal(optRes.status, 204);
  assert.equal(optRes.headers.get('access-control-allow-origin'), '*');

  const postRes = await worker.fetch(new Request('https://example.com/api/apk-latest', { method: 'POST' }), {});
  assert.equal(postRes.status, 405);

  const origFetch = globalThis.fetch;
  try {
    let seenUrl = '';
    globalThis.fetch = async (url) => {
      seenUrl = String(url);
      return new Response(JSON.stringify(mkMeta(42)), { status: 200, headers: { 'content-type': 'application/json' } });
    };
    const okRes = await worker.fetch(new Request('https://example.com/api/apk-latest', { method: 'GET' }), {});
    assert.equal(okRes.status, 200);
    assert.equal(seenUrl, META_URL);
    assert.equal(okRes.headers.get('cache-control'), 'public, max-age=60');
    const okJson = await okRes.json();
    assert.equal(okJson.ok, true);
    assert.equal(okJson.data.run, 42);
    assert.equal(okJson.data.assetName, 'renkeu-42.apk');

    // URL jahat / assetName non-.apk / run <= 0 wajib ditolak 502
    for (const bad of [
      mkMeta(42, { url: 'https://evil.example.com/renkeu-42.apk' }),
      mkMeta(42, { assetName: 'renkeu-42.zip' }),
      mkMeta(0),
    ]) {
      globalThis.fetch = async () => new Response(JSON.stringify(bad), { status: 200 });
      const badRes = await mod.handleApkLatest(new Request('https://example.com/api/apk-latest', { method: 'GET' }));
      assert.equal(badRes.status, 502);
      const badJson = await badRes.json();
      assert.equal(badJson.ok, false);
      assert.equal(badJson.error, 'invalid_meta');
    }

    globalThis.fetch = async () => new Response('not found', { status: 404 });
    const nfRes = await mod.handleApkLatest(new Request('https://example.com/api/apk-latest', { method: 'GET' }));
    assert.equal(nfRes.status, 404);
    assert.equal((await nfRes.json()).ok, false);

    globalThis.fetch = async () => new Response('err', { status: 502 });
    const errRes = await mod.handleApkLatest(new Request('https://example.com/api/apk-latest', { method: 'GET' }));
    assert.equal(errRes.status, 502);
    assert.equal((await errRes.json()).ok, false);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('2. Kontrak ApkInstallerPlugin.java: fetchReleaseMeta background thread, whitelist, redirect HTTPS <=5, batas 64KB & timeout 8s', () => {
  const javaSrc = fs.readFileSync(path.join(ROOT, 'android', 'app', 'src', 'main', 'java', 'id', 'renkeu', 'app', 'ApkInstallerPlugin.java'), 'utf8');
  assert.match(javaSrc, /@PluginMethod[\s\S]{0,80}public void fetchReleaseMeta\(PluginCall call\)/);
  assert.match(javaSrc, /new Thread\(|ExecutorService/);
  assert.ok(javaSrc.includes(META_URL), 'Whitelist URL apk-meta.json wajib persis');
  assert.match(javaSrc, /8000/);
  assert.match(javaSrc, /65536/);
  assert.match(javaSrc, /Cache-Control.*no-cache/);
  assert.match(javaSrc, /https/i);
});

test('3. Kontrak android-debug.yml & gradle.properties: cancel-in-progress, paths-ignore, cache, setup-gradle, apk-meta.json', () => {
  const yml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'android-debug.yml'), 'utf8');
  assert.match(yml, /cancel-in-progress:\s*true/);
  assert.match(yml, /workflow_dispatch:/);
  assert.match(yml, /paths-ignore:/);
  for (const ign of ['bot/**', 'tests/**', 'docs/**', '**/*.md']) {
    assert.ok(yml.includes(ign), `paths-ignore wajib memuat ${ign}`);
  }
  assert.match(yml, /gradle\/actions\/setup-gradle@v4/);
  assert.match(yml, /actions\/cache@v4/);
  assert.match(yml, /android-36/);
  assert.match(yml, /apk-meta\.json/);
  assert.match(yml, /node\s+-e/);

  const props = fs.readFileSync(path.join(ROOT, 'android', 'gradle.properties'), 'utf8');
  assert.match(props, /^org\.gradle\.parallel=true$/m);
  assert.match(props, /^org\.gradle\.caching=true$/m);
  assert.match(props, /^org\.gradle\.jvmargs=-Xmx3072m -Dfile\.encoding=UTF-8$/m);
});

test('4. Client updater dual-path, cooldown hanya saat sukses, resume/online popup & 0 api.github.com', async () => {
  const mobSrc = fs.readFileSync(path.join(ROOT, 'js', 'ui-mobile', 'mobile-app.js'), 'utf8');
  assert.ok(!/api\.github\.com/i.test(mobSrc), 'mobile-app.js dilarang memanggil api.github.com');
  assert.ok(!/Batas laju GitHub API/i.test(mobSrc), 'mobile-app.js dilarang menyebut Batas laju GitHub API');

  const t = boot();
  await t.ready();
  const { w } = t;
  const origCap = w.Capacitor;
  const origFetch = w.fetch;
  const origBuild = Object.assign({}, w.RK_BUILD);

  try {
    let appStateCb = null;
    let nativeMode = 'ok';
    let nativeCalls = 0;
    let fetchCalls = [];
    let nextFetchMode = 'ok';
    let nextRun = 12;

    w.RK_BUILD.id = '9-old';
    w.RK_BUILD.run = '9';
    w.RK_BUILD.sha = 'old0009';
    w.localStorage.removeItem('rk-apk-last-check');
    w._rkUpdAutoScheduled = true;
    w._rkUpdAppStateBound = false;
    w._rkUpdOnlineBound = false;

    w.Capacitor = {
      isNativePlatform: () => true,
      isPluginAvailable: () => true,
      Plugins: {
        App: {
          addListener(ev, fn) {
            if (ev === 'appStateChange') appStateCb = fn;
            return Promise.resolve({ remove() {} });
          },
          exitApp() {},
        },
        ApkInstaller: {
          canInstall: () => Promise.resolve({ allowed: true }),
          install: () => Promise.resolve(),
          openInstallSettings: () => Promise.resolve(),
          fetchReleaseMeta(opts) {
            nativeCalls++;
            assert.equal(opts.url, META_URL);
            if (nativeMode === 'fail') return Promise.reject(new Error('HTTP 502'));
            return Promise.resolve({ status: 200, body: JSON.stringify(mkMeta(nextRun)) });
          },
        },
      },
    };
    w.fetch = async (url, opts) => {
      fetchCalls.push({ url: String(url), opts });
      if (nextFetchMode === 'fail') return { ok: false, status: 502, async json() { return { ok: false, error: 'upstream_502' }; } };
      return { ok: true, status: 200, async json() { return { ok: true, data: mkMeta(nextRun) }; } };
    };

    w.setShellMode('mobile-app');
    w.rkBindUpdAppStateResume();

    // Path 1 sukses: tidak memanggil fetch Worker & menyimpan cooldown
    const res1 = await w.rkCheckApkUpdate({ silent: true });
    assert.equal(res1.run, 12);
    assert.equal(nativeCalls, 1);
    assert.equal(fetchCalls.length, 0, 'Jalur 1 native sukses tidak boleh memanggil Worker');
    assert.ok(Number(w.localStorage.getItem('rk-apk-last-check')) > 0, 'Sukses wajib mencatat cooldown');

    // Path 2 fallback saat native gagal
    nativeMode = 'fail';
    w.localStorage.removeItem('rk-apk-last-check');
    const res2 = await w.rkCheckApkUpdate({ silent: true });
    assert.equal(res2.run, 12);
    assert.equal(fetchCalls.length, 1);
    assert.match(fetchCalls[0].url, /\/api\/apk-latest$/);
    assert.equal(fetchCalls[0].opts.cache, 'no-store');

    // Gagal total: cooldown TIDAK boleh tertulis
    nextFetchMode = 'fail';
    w.localStorage.removeItem('rk-apk-last-check');
    w._rkForceUpdateReset();
    await w.rkCheckApkUpdate({ silent: true });
    assert.equal(w.localStorage.getItem('rk-apk-last-check'), null, 'Gagal tidak boleh mengunci cooldown');

    // Resume setelah gagal -> langsung cek ulang & tampilkan pop-up update
    nextFetchMode = 'ok';
    fetchCalls = [];
    assert.equal(typeof appStateCb, 'function');
    appStateCb({ isActive: true });
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(fetchCalls.length, 1);
    assert.equal(w.document.querySelector('#m-force-upd-backdrop').classList.contains('open'), true, 'Resume dengan build baru wajib memunculkan popup');

    // Dalam < 15 menit setelah sukses -> resume TIDAK memanggil cek ulang
    w._rkForceUpdateReset();
    fetchCalls = [];
    w.localStorage.setItem('rk-apk-last-check', String(Date.now() - 5 * 60 * 1000));
    appStateCb({ isActive: true });
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(fetchCalls.length, 0);

    // Event online setelah >= 15 menit -> cek ulang & tampilkan pop-up
    w.localStorage.setItem('rk-apk-last-check', String(Date.now() - 16 * 60 * 1000));
    w.dispatchEvent(new w.Event('online'));
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(fetchCalls.length, 1);
    assert.equal(w.document.querySelector('#m-force-upd-backdrop').classList.contains('open'), true, 'Online >= 15 menit wajib memunculkan popup');
  } finally {
    w.Capacitor = origCap;
    w.fetch = origFetch;
    Object.assign(w.RK_BUILD, origBuild);
    w.close();
  }
});
