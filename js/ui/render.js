/**
 * Orkestrasi render: perbarui semua tampilan dari state.
 */

function renderAll() {
  S.paid = S.paid || {};
  S.skip = S.skip || {};
  S.adj = S.adj || [];
  if (typeof renderBrowserApp === 'function') renderBrowserApp();
  renderYears();
  renderReminders();
  renderAdj();
  renderRincian();
  renderJadwal();
  renderList();
  if (typeof curTab !== 'undefined' && curTab === 'sim' && typeof renderSim === 'function') renderSim();
  renderTrip();
  renderKas();
  if (typeof renderShell === 'function') renderShell();
  modeUi();
  if (typeof renderMobileApp === 'function' && typeof getShellMode === 'function' && getShellMode() === 'mobile-app') {
    renderMobileApp();
  }
  if (typeof rkEnhanceCheckboxes === 'function') rkEnhanceCheckboxes(document);
  if (typeof rkSyncSegPills === 'function') rkSyncSegPills(document, false);
}

/** Migrasi penanda manual lama (localStorage rk-sm-manual) untuk tahun kalender saja.
 *  Nilai tersimpan menang; penanda hanya dipindahkan bila tersimpan != bulan kalender.
 *  Data lama yang sudah sama dengan kalender dianggap auto (kunci lokal dihapus). */
function migSmManual() {
  var o;
  try { o = JSON.parse(localStorage.getItem('rk-sm-manual') || '{}') || {}; } catch (e) { o = {}; }
  var t = todayISO(), cy = +t.slice(0, 4), cm = +t.slice(5, 7) - 1;
  var Y = ALL.data[cy], mig = !!(o[cy] && Y && Y.smManual !== true && +Y.startMonth !== cm);
  if (mig) Y.smManual = true;
  if (Object.keys(o).length) { try { localStorage.removeItem('rk-sm-manual'); } catch (e) {} }
}

/** Satu pintu penyimpanan perubahan Bulan saldo. v = angka 0..11 atau 'auto'. */
function setStartMonth(v) {
  var t = todayISO(), cur = +S.year === +t.slice(0, 4);
  if (v === 'auto') {
    if (!cur) return;
    delete S.smManual;
  } else {
    v = Math.min(11, Math.max(0, +v || 0));
    if (cur && v !== smEff()) S.smManual = true;
    S.startMonth = v;
  }
  openRows = {};
  save();
  smSyncUI();
  renderAll();
}

/** Sinkronkan tampilan dropdown #sm dengan keadaan efektif. */
function smSyncUI() {
  var sm = $('sm');
  if (!sm) return;
  var t = todayISO(), cur = +S.year === +t.slice(0, 4);
  var oa = $('sm-auto');
  if (oa) { oa.textContent = 'Otomatis (' + MON[+t.slice(5, 7) - 1] + ')'; oa.disabled = !cur; }
  sm.value = cur && S.smManual !== true ? 'auto' : String(Math.min(11, Math.max(0, +S.startMonth || 0)));
  smAutoMark();
  if (typeof syncModernSelect === 'function') syncModernSelect(sm);
}

/** Penanda #sm: auto = border putus-putus, manual = border aksen. */
function smAutoMark() {
  var sm = $('sm');
  if (!sm) return;
  var t = todayISO(), cur = +S.year === +t.slice(0, 4);
  var man = cur && S.smManual === true;
  sm.setAttribute('data-auto', cur ? (man ? 'manual' : 'auto') : '');
  sm.title = !cur ? 'Bulan saldo tersimpan untuk profil tahun ini' : man ? 'Dipilih manual; pilih "Otomatis" untuk mengikuti kalender lagi' : 'Mengikuti bulan kalender; pilih bulan tertentu untuk menetapkan manual';
}

/** Tanggal berganti / tab aktif lagi: hitung ulang bulan saldo efektif tanpa menulis data. */
function refreshToday() {
  smSyncUI();
  renderShell();
  renderAll();
  if (typeof checkDueNotifications === 'function') checkDueNotifications(false);
}

/** Beritahu seluruh modul UI Desktop & APK bahwa state aktif baru disinkronkan / berpindah. */
function rkNotifyStateSynced(reason) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  try {
    var detail = { reason: reason || 'sync', year: typeof S !== 'undefined' && S ? S.year : 2026 };
    var ev = typeof CustomEvent === 'function'
      ? new CustomEvent('rk:state-synced', { detail: detail })
      : null;
    if (ev) window.dispatchEvent(ev);
  } catch (e) {}
}
if (typeof window !== 'undefined') window.rkNotifyStateSynced = rkNotifyStateSynced;

/** Segarkan semua kontrol dan tampilan dari state (setelah ganti tahun, muat data, dsb). */
function syncUI() {
  $('saldo').value = (+S.saldo || 0).toLocaleString('id-ID');
  $('year').value = S.year;
  smSyncUI();
  openRows = {};
  renderAll();
  resetForm();
  rkNotifyStateSynced('syncUI');
}
