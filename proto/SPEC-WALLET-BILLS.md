# Patokan Teknis, Desain Visual & Peta Integrasi: Modul `Debit` + `Bills`

> Status: **Dokumen Patokan Proto v2 (`proto/`)** — disusun selaras dengan arsitektur `#browser-shell`, `#mobile-app-shell`, `ALL` (`RK_SCHEMA_VER = 3`, `KEY = 'rencana-keuangan-v1'`) di `js/core/state.js`, serta `calc()` di `js/core/calc.js`.

---

## 1. Strategi Final Bentuk & Logo Kartu `Debit` + Item `Bills` (Upgrade dari Proto v1)

Tujuan utamanya adalah tampilan matang dan konsisten seperti produk finansial siap rilis, tetapi tetap **ringan, bebas aset gambar eksternal (PNG/CDN), dan 100% jalan offline** pada single-file Web bundle maupun APK Capacitor (`index.html` / `dist/`).

### A. Kartu `Debit` (`aspect-ratio: 1.586 / 1` — Standar Kartu Fisik ISO/IEC 7810 ID-1)
- **Proporsi & Konstruksi SVG/CSS:** Kartu memakai `aspect-ratio: 1.586 / 1` (lebar penuh kolom atau deck), chip EMV SVG vektor berlapis (kontak logam + alur sirkuit), ikon *contactless* NFC, motif geometris CSS murni yang halus (radial shimmer & pita aksen tanpa bitmap), serta pembagian ruang konsisten: Bank + Alias + Saldo di pita atas (tetap terbaca saat tertumpuk), Chip + `•••• last4` di tengah, lalu aksi **Balik Kartu** & jejaring (`VISA` / `MASTERCARD` / `GPN`) di bawah.
- **9 Preset Bank Indonesia Terkalibrasi Kontras + 1 Mode Kustom:**
  - `BCA` (biru royal), `BCA Prioritas` (obsidian platinum), `Mandiri` (biru navy + aksen emas), `BRI` (biru samudra), `BNI` (oranye-teal terkurasi), `Bank Jago` (kuning-amber dengan tinta `#18181B` agar rasio kontras tetap >= 8:1), `SeaBank` (oranye hangat dengan tinta gelap), `Blu` (cyan-navy gelap), `Jenius` (ungu-biru elektrik), serta `Kustom` (6 swatch warna dengan teks kontras otomatis + bebas isi nama bank, alias kantong, 4 digit terakhir, berlaku `MM/YY`, dan jejaring).
- **Total overhead bundel < 6 KB**, render di GPU saat *3D flip* (`transform-style: preserve-3d`, `rotateY(180deg)`), dan sisi belakang hanya menyimpan metadata aman (`last4` tersamar & `MM/YY` — tanpa PAN 16 digit, PIN, atau CVV).

### B. Logo & Ikon Item Tagihan (Mesin Vektor 3-Lapis `resolveItemIcon(name, cat, customIcon)`)
Menggantikan ikon generik proto v1 sekaligus tetap terintegrasi penuh dengan `brCatLogo()` di `js/ui/browser-app.js`:
1. **Lapis 1 — Auto-Match Brand Populer (SVG Vektor Tajam):** Saat nama item diketik/dirender (*Netflix*, *Spotify*, *ChatGPT/OpenAI*, *YouTube*, *PLN/Listrik*, *Biznet/IndiHome/WiFi*, *BPJS*, *Asuransi*, *iCloud/Google One*), kamus regex ringan memetakan ke ikon vektor khusus (< 400 byte/ikon) dan warna brand berstandar WCAG `>= 4.5:1`.
2. **Lapis 2 — Fallback Kategori Existing (`brCatLogo()`):** Item umum atau belanja berulang yang tidak terikat brand tertentu (contoh: *Vitamin Blackmores* berkategori `Kesehatan`, *Kos*, *Gym*, *Arisan*) otomatis memakai palet gradien + ikon kategori existing (`BR_CAT_META`).
3. **Lapis 3 — Override Pengguna:** Pada form **Kelola Item** dan modal **Ubah Tagihan**, pengguna bebas memilih ikon & warna kartu sendiri; pilihan disimpan opsional di `item.iconKey` & `item.brandColor`.

---

## 2. Peta Penempatan Pasti di Proyek Saat Ini (`#browser-shell` & `#mobile-app-shell`)

Integrasi didesain **aditif tanpa menghapus atau memindahkan fitur yang sudah stabil** (`Rincian`, `Transaksi/Kas`, `Jadwal Tagihan`, `Kelola Item`, `Simulasi`, `Perjalanan`, `Pengaturan`).

| Area / Tab Existing | Penempatan di Desktop (`#browser-shell`) | Penempatan di APK (`#mobile-app-shell`) | Dampak ke Fitur Lama |
| :--- | :--- | :--- | :--- |
| **`Rincian`** | Mempertahankan hero **Kondisi Kas Realtime** + kurva proyeksi (`Minggu \| Bulan \| Tahun`) + **4 kartu KPI** asli, dengan **hanya** tombol `Kelola Debit` di kiri switcher kurva & widget **Kartu Debit** gaya *3-layer vertical card fan* (*circular progress ring* + `Transfer` / `Detail ›`) di samping/bawahnya. | Mempertahankan `.apk-header-block` bermotif + kartu putih `.wallet-hero` (`SALDO REALTIME`, nominal besar, `Pemasukan` & `Pengeluaran`) + tombol kompak `Kelola Debit` sejajar baris atas, diikuti widget **Kartu Debit** (*3-layer vertical fan* + ring bulanan) & kurva proyeksi. | Grafik proyeksi arus kas & 4 KPI asli dipertahankan utuh tanpa blok `Sisa bayar` atau grid kartu mini tambahan. |
| **`Transaksi` (`#tab-kas` / `#m-tab-kas`)** | Sub-tab baru di bagian atas tab: **`Kartu Debit`** (default) \| **`Catatan Kas & Utang`**. | Pill di `#m-kas-subnav`: **`Kartu Debit`** (utama) bersama **`Catatan Kas & Utang`**. | Form kas, `Utang & Piutang Aktif`, & filter riwayat tetap tersedia penuh di sub-tab kedua. |
| **`Jadwal Tagihan` (`#tab-jadwal` / `#m-tab-jadwal`)** | 3-View Switcher di header kartu: **`Kartu (Stack)`** \| **`Kalender`** \| **`Tabel Tahunan`**. | Switcher **`Kartu` \| `Kalender` \| `Tabel`** di pane Jadwal + sub-pill `Kelola Item`. | Tabel matriks 12 bulan `.sched-table` dipertahankan 100% dan langsung tersinkronisasi. |
| **`Kelola Item` (`#tab-item` / `#m-jad-pane-add`)** | Form existing ditambah pratinjau langsung ikon/warna + dropdown **`Kartu Pembayar Default`** (`payAcct`) bersama siklus **`Custom`**. | Form Mobile `+ Tambah Item` ditambah pemilih kartu pembayar default & pratinjau logo. | Mendukung penuh *Quick Parse*, siklus `hari\|minggu\|bulan\|tahun\|sekali`, & *edit-lock*. |
| **Tombol `+` / Menu Lain (`Simulasi`, `Perjalanan`, `Pengaturan`)** | Navigasi sidebar tetap memiliki `Simulasi`, `Perjalanan`, & `Pengaturan & Alat`. | FAB `+` tengah membuka sheet aksi cepat (`+ Transaksi`, `Transfer Antar Kartu`, `+ Tagihan`); `Lainnya` berisi `Simulasi`, `Perjalanan`, `Pengaturan`. | Nol perubahan alur kerja untuk `Simulasi`, `Perjalanan`, maupun sinkronisasi cloud. |

### Migrasi Mulus Pengguna Lama (`RK_SCHEMA_VER = 3`)
Saat data lama dibuka tanpa `ALL.kas.accounts[]`, fungsi normalisasi membangkitkan 1 kartu default **`Kas Utama`** dengan `openBal` sama dengan `S.saldo` tahun aktif dan memetakan seluruh transaksi lama yang belum memiliki `acctId` ke kartu tersebut — **tidak ada histori kas atau jadwal yang hilang atau berubah nilainya**.

---

## 3. Kontrak Struktur Data (*Backward-Compatible* dengan `ALL`)

Semua tambahan bersifat opsional di bawah `ALL` (`js/core/state.js`):
- `ALL.kas.accounts[]`: `{ id, preset, bank, name, network, last4, exp, customColor, openBalByMonth, order }`
- Ekstensi `kas.pr[id].tx[]`: `{ id, d, t ('+'|'-'), amt, cat, note, acctId, xferId, billKey, ... }`
- Ekstensi `ALL.data[year].items[]`: `{ id, name, price, n, unit, start, end, cnt, pokok, cat, ch, payAcct, iconKey, brandColor }`

---

## 4. Aturan Anti-*Double-Count* & Sinkronisasi di `calc()`

1. **Transfer Antar-Kartu (`tx.xferId`):** Mencatat `-amt` di kartu asal dan `+amt` di kartu tujuan. Agregasi `calc()` dan ringkasan `Rincian` **mengecualikan** transaksi ber-`xferId` sehingga total kekayaan gabungan (`Δ = 0`) dan total pengeluaran eksternal tidak menggelembung.
2. **Pembayaran Tagihan ke `Debit` (`tx.billKey` & `S.real[billKey]`):** Mengonfirmasi **`Tandai Lunas`** pada nominal aktual `realAmt` menggunakan `countedLinkedTx[rtx.id] = true` yang sudah ada di `js/core/calc.js`: saldo kartu pembayar di `Debit` langsung terpotong `realAmt`, entri `-realAmt` masuk riwayat kartu & `Catatan Kas`, serta chip pada **`Tabel Tahunan`**, **`Kartu (Stack)`**, **`Kalender`**, dan ringkasan **`Rincian`** langsung ikut diperbarui secara serentak (dengan **`Urungkan`** via Toast untuk pembatalan atomik).

---

## 5. Urutan Implementasi Produksi Bertahap (Pasca-Review Proto v2)
1. **Fase 1 (Core State & Calc):** Normalizer `accounts[]`, fallback pengguna lama `sv: 3`, serta dukungan `acctId`, `xferId`, `billKey`, `payAcct`, `iconKey`, `brandColor` di `js/core/state.js` & `js/core/calc.js`.
2. **Fase 2 (Modul `Debit`):** Sub-tampilan `Kartu Debit` pada `#tab-kas` & `#m-tab-kas` + modal preset/custom card & Transfer Antar-Kartu.
3. **Fase 3 (Modul `Bills` & Logo Engine):** Integrasi `resolveItemIcon()` + tampilan `Kartu (Stack)` & `Kalender` di sisi `#tab-jadwal` & `#m-tab-jadwal`.
4. **Fase 4 (Sinkronisasi Lintas Tab & Pengujian):** Uji regresi penuh via `node build.js --check`, `npm test`, `npm run test:e2e`, dan `npm run test:browser`.


---

## 5. Peta Integrasi Zero-Disruption (`proto/non-invasive-proto.html`)

Untuk meminimalkan risiko regresi pada `Rincian`, `Transaksi`, dan `Jadwal Tagihan` saat fitur ini dipatenkan ke produksi, `proto/non-invasive-proto.html` dibangun langsung di atas artefak nyata `index.html` dengan prinsip **hanya menambah pintu masuk kecil (opt-in)** tanpa mengubah struktur maupun perhitungan layar yang sudah berjalan:

| Tab / Area | Perubahan UI Existing (Desktop `#browser-shell` & APK `#mobile-app-shell`) | Ruang yang Dibuka | Risiko Regresi |
| :--- | :--- | :--- | :--- |
| **`Rincian`** | **0% ubah grafik / KPI / saldo hero.** Hanya menambah **1 tombol kompak `Kelola Debit`** di kiri pill `Minggu \| Bulan \| Tahun` (Desktop) & sisi kanan `.wallet-top` sejajar `SALDO REALTIME` (APK). | Drawer / Sheet **`Debit`** (`#ni-debit-drawer`) | **Nol** |
| **`Transaksi`** | **0% ubah Buku Kas, mutasi kas, maupun utang/piutang.** Hanya menambah **1 tombol pintas kecil `Kartu Debit`** di header `#kas-hist` (Desktop) & `#m-kas-subnav` (APK). | Drawer / Sheet **`Debit`** (sama) | **Nol** |
| **`Jadwal Tagihan`** | **Default 100% tabel matriks 12 bulan & daftar APK asli.** Hanya menambah **1 tombol opt-in `Tampilan Kartu & Kalender`** di `#jadwal-card` / `#m-jad-pane-list`. | Ruang **`Bills`** (`Kartu (Stack) <-> Kalender` + `Tandai Lunas`) + tombol `← Kembali ke Tabel Asli` | **Sangat Rendah (Opt-in)** |

### Jaminan Sinkronisasi & Keamanan Data Produksi
1. **Pembacaan Tunggal (`S.items` + `occ()`):** Mode `Bills` opt-in tidak menduplikasi jadwal—semua kartu dan sel kalender langsung membaca `S.items`, `occ(it, +S.year)`, `priceAt(it, t)`, `S.paid`, dan `S.skip`.
2. **Pelunasan Satu Sumber (`Tandai Lunas`):** Konfirmasi pelunasan pada mode `Bills` mencatat potongan saldo kartu Debit pembayar sekaligus memperbarui `S.paid[billKey] = true`, `S.real[billKey] = { tx }`, serta mendorong transaksi terhubung ke `kasLinked().tx` (`save()` + `renderAll()`). Ketika pengguna menekan `← Kembali ke Tabel Asli`, chip hijau `✓` langsung aktif di tabel asli tanpa input ganda.
3. **Anti Double-Count Transfer:** Aksi `Transfer Antar Kartu` menghasilkan pasangan `xferId` internal antar akun di modul `Debit` tanpa menambah pemasukan/pengeluaran ke `kasLinked().tx`, menjaga total likuiditas gabungan di `Rincian` tetap akurat.
4. **Isolasi `localStorage` Prototipe:** Seluruh kunci penyimpanan di `proto/non-invasive-proto.html` otomatis diprefiksi `rk-proto-ni:` sehingga data aplikasi utama pengguna tidak tersentuh selama uji coba.
