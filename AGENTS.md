# AGENTS.md — RenKeu (Rencana Keuangan)

Panduan ringkas agen coding untuk menghemat token dan menghindari eksplorasi ulang.

## Arsitektur Inti
- **Single-bundle web + Android Capacitor 8** (GitHub Pages + Supabase + Telegram Bot).
- **Direct Lift Verbatim** di branch `feat/proto-direct-lift`: UI Desktop (`#browser-shell`) & APK (`#mobile-app-shell`) memakai `css/v2-ui.css` + `js/ui/v2-runtime.js` yang disambungkan ke state & engine produksi (`sv: 4`).
- **Build output:** `node build.js` menggabungkan `index.dev.html` + `css/*` + `js/*` → `index.html` & `dist/index.html` (jangan edit `index.html` / `dist/index.html` secara manual).
- **Sinkron Android:** `npm run cap:sync` menyalin `dist/` ke `android/app/src/main/assets/public/`.

## Aturan Hemat Token (Wajib)
- **JANGAN baca penuh file besar:** `js/ui/v2-runtime.js` (~30k baris), `css/v2-ui.css` (~21k baris), `js/ui-mobile/mobile-app.js` (~7.5k baris), `js/ui/browser-app.js` (~5.7k baris).
- **Selalu `Select-String` / grep kata kunci dulu**, lalu `read_file` hanya 40–100 baris di sekitar hit.
- **Jangan baca file laporan lama** (`LAPORAN*.md`, `laporan tahap*.md`, `PERBANDINGAN_PERUBAHAN.md`) kecuali diminta eksplisit.
- **Jangan tulis nomor baris tetap** di dokumentasi; pakai nama fungsi / ID DOM.
- **Saat iterasi:** jalankan hanya tes terkait (`node --test tests/unit/<file>.test.js` + `node tests/check-bundle.js`). Jalankan `npm test` penuh **hanya 1× di akhir**.

## Peta File & Anchor Pencarian Cepat
| Area | File Utama | Kata Kunci / Fungsi / ID |
| :--- | :--- | :--- |
| Entry & script order | `index.dev.html`, `js/app.js` | `<script src=`, `jadwal-tbody`, `<th>Biaya</th>` |
| Auth & Supabase sync | `js/config.js`, `js/sync.js`, `js/ui/v2-runtime.js` | `sbInit`, `getSession`, `sbUser`, `acctUI`, `rkIsCloudConfigured`, `syncAuthGateVisibility`, `p2-logged-out`, `p2-auth-desktop`, `p2-auth-apk` |
| State, skema `sv: 4` & helper | `js/core/state.js`, `js/core/util.js`, `js/core/items.js` | `RK_SCHEMA_VER`, `normCard`, `cardCurrentBal`, `rkCardAttributedRows`, `rkUnifiedYearTotals`, `isTransferTx`, `isCashCard`, `cloneItem`, `sameItem` |
| Perhitungan proyeksi & jadwal | `js/core/calc.js`, `js/core/schedule.js`, `js/core/reminders.js` | `function calc`, `priceSeg`, `applyPriceChange`, `applyDateShift`, `rkScenarioRules`, `rkBillDueStatus` |
| Engine bersama v2 | `js/core/cards.js`, `js/core/brands.js`, `js/core/backup-v2.js`, `js/core/smart-input.js` | `ID_DEBIT_CATALOG`, `rkCreateTransferPair`, `rkResolveItemBrand`, `rkBuildBackupPayloadV2`, `rkParseIndoReceiptText`, `rkParseQuickTxMulti` |
| Tahun & carry-over | `js/ui/years.js`, `js/ui/items.js`, `js/ui/v2-runtime.js` | `renderYears`, `switchYear`, `delYear`, `carryFromYear`, `carryAdjustments`, `p11-yr-carry`, `yr-panel`, `m-fsp-ps-carry`, `m-fs-periode`, `m-fsp-del-yr` |
| Kas, utang & riwayat | `js/ui/kas.js`, `js/ui/browser-app.js`, `js/ui-mobile/mobile-app.js`, `js/ui/v2-runtime.js` | `kasBal`, `kasSum`, `kasRows`, `kasDerived`, `debtData`, `debtStatusMap`, `hideDebt`, `debt-list`, `m-debt-list`, `m-sheet-kas-debt`, `recent-tx-groups` |
| Shell mode (Browser ↔ APK) | `js/ui/shell-mode.js`, `js/ui-mobile/mobile-app.js`, `css/v2-ui.css` | `detectShellMode`, `setShellMode`, `isNativeShellEnv`, `data-shell-switch`, `phone-preview-bar` |
| Desktop UI | `js/ui/browser-app.js`, `js/ui/v2-runtime.js`, `css/desktop.css`, `css/v2-ui.css` | `#browser-shell`, `p7-wallet-card`, `p8-trio-row`, `p6-sub-btn`, `modal-scenario` |
| APK UI | `js/ui-mobile/mobile-app.js`, `js/ui/v2-runtime.js`, `css/mobile.css`, `css/v2-ui.css` | `#mobile-app-shell`, `m-hero-sage`, `m-kpi-slider`, `m-rk-fab`, `m-jad-v2`, `m-sheet-cards`, `m-fs-catat`, `m-fs-bill-form`, `m-fs-transfer` |
| Laporan PDF | `js/core/report.js` *(jangan ubah hash A5.i + D3)*, `js/ui/report.js` | `repPdf`, `repCollect` |
| Bot Telegram | `build-bot.js`, `bot/core.mjs` | `npm run build:bot`, `tests/bot.test.mjs` |

## File Terlarang (Jangan Diubah Tanpa Izin Eksplisit)
- `proto/*` (untracked / ignored — hanya referensi visual)
- `schema.sql`
- `assets/cards/*`, `dist/assets/cards/*` (152 `.webp` ≤ 15 MB)
- `android/app/src/main/java/*`, `android/app/src/main/AndroidManifest.xml`
- `sw.js`, `js/core/report.js`, `bot/*` *(kecuali `npm run build:bot` saat helper di `js/core/*` berubah)*

## Perintah Build & Verifikasi (Windows PowerShell 5.1)
Gunakan `;` (bukan `&&` atau `||`) dan cek `$LASTEXITCODE`.
```powershell
node build.js                         # rakit index.html + dist/index.html
node tests/check-bundle.js            # cek sintaks semua skrip + sinkron bundle
npm run cap:sync                      # build + sync aset ke android/app/src/main/assets/public
npm run test:gates                    # Gate M5 (0 artefak proto) + integritas 152 .webp
npm run test:bot                      # rebuild bot/core.mjs + 19 tes bot
node tests/fixtures/generate-legacy-expected.js --verify   # paritas sv3 (selisih Rp 0)
node --test tests/unit/<nama>.test.js # jalankan 1 file unit test cepat saat iterasi
npm test                              # full: build + check + unit + 66 schedule (1× di akhir)
```

## Cek SHA-256 3-Jalur (Setelah `npm run cap:sync`)
```powershell
Get-FileHash index.html, dist/index.html, android/app/src/main/assets/public/index.html -Algorithm SHA256
```

## Konvensi & Batas Kerja
- Jangan `git merge` ke `main` atau `git push` tanpa instruksi eksplisit.
- Jangan melemahkan asersi matematika saldo, migrasi `sv: 4`, anti double-count transfer, sinkronisasi Realtime, plugin NFC read-only, Gate M5, atau SHA-256 PDF `report.test.js`.
- Bypass Auth Gate lokal wajib aktif pada `location.protocol === 'file:'` dan `?local=1`; web `https://` & APK Capacitor tetap memakai Auth Gate Supabase asli.
- Visual APK (`#mobile-app-shell`) & Desktop (`#browser-shell`) wajib menjaga paritas 1:1 Direct Lift.
