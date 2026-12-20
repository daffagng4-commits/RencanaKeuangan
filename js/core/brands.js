/**
 * Engine Auto Brand Logo Hybrid 3-Layer (produksi).
 * Google S2 sz=128 -> DuckDuckGo .ico -> Fallback logo kategori (apkSoftCatLogo), tanpa SVG karangan.
 * Tidak menimpa window.mobCatLogo / window.brCatLogo pada Fase 2.
 */

var APK_SOFT_CAT_META = {
  Makanan: {
    bg: '#FEF3E2', ink: '#D9822B', dbg: 'rgba(245, 158, 11, 0.17)', dink: '#FBBF24',
    svg: '<path d="m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8"/><path d="M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7"/><path d="m2.1 21.8 6.4-6.3"/><path d="m19 5-7 7"/>'
  },
  'Makan & Minum': {
    bg: '#FEF3E2', ink: '#D9822B', dbg: 'rgba(245, 158, 11, 0.17)', dink: '#FBBF24',
    svg: '<path d="m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8"/><path d="M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7"/><path d="m2.1 21.8 6.4-6.3"/><path d="m19 5-7 7"/>'
  },
  Hiburan: {
    bg: '#FEECEB', ink: '#DC4C46', dbg: 'rgba(244, 63, 94, 0.17)', dink: '#FB7185',
    svg: '<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.4 3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>'
  },
  Belanja: {
    bg: '#EAF5EE', ink: '#2E8B57', dbg: 'rgba(16, 185, 129, 0.17)', dink: '#34D399',
    svg: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'
  },
  Transport: {
    bg: '#ECEFFE', ink: '#4C6EF5', dbg: 'rgba(59, 130, 246, 0.18)', dink: '#60A5FA',
    svg: '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>'
  },
  Transportasi: {
    bg: '#ECEFFE', ink: '#4C6EF5', dbg: 'rgba(59, 130, 246, 0.18)', dink: '#60A5FA',
    svg: '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>'
  },
  Gaji: {
    bg: '#EAF5EE', ink: '#2B8A57', dbg: 'rgba(22, 163, 74, 0.17)', dink: '#4ADE80',
    svg: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/><circle cx="17.5" cy="12" r="0.8"/>'
  },
  Pemasukan: {
    bg: '#EAF5EE', ink: '#2B8A57', dbg: 'rgba(22, 163, 74, 0.17)', dink: '#4ADE80',
    svg: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/><circle cx="17.5" cy="12" r="0.8"/>'
  },
  'Gaji & Pemasukan': {
    bg: '#EAF5EE', ink: '#2B8A57', dbg: 'rgba(22, 163, 74, 0.17)', dink: '#4ADE80',
    svg: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/><circle cx="17.5" cy="12" r="0.8"/>'
  },
  Tagihan: {
    bg: '#E7F4F2', ink: '#2A857B', dbg: 'rgba(13, 148, 136, 0.17)', dink: '#2DD4BF',
    svg: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H9.5a2 2 0 0 0 0 4h3a2 2 0 0 1 0 4H8"/><path d="M12 6.5v11"/>'
  },
  'Tagihan rutin': {
    bg: '#E7F4F2', ink: '#2A857B', dbg: 'rgba(13, 148, 136, 0.17)', dink: '#2DD4BF',
    svg: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H9.5a2 2 0 0 0 0 4h3a2 2 0 0 1 0 4H8"/><path d="M12 6.5v11"/>'
  },
  Utilitas: {
    bg: '#E7F4F2', ink: '#2A857B', dbg: 'rgba(13, 148, 136, 0.17)', dink: '#2DD4BF',
    svg: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H9.5a2 2 0 0 0 0 4h3a2 2 0 0 1 0 4H8"/><path d="M12 6.5v11"/>'
  },
  Kesehatan: {
    bg: '#FCEEE8', ink: '#D96B43', dbg: 'rgba(234, 88, 12, 0.17)', dink: '#FB923C',
    svg: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M6.5 12h3l1.5-3 2 6 1.5-3h3"/>'
  },
  Asuransi: {
    bg: '#FCEEE8', ink: '#D96B43', dbg: 'rgba(234, 88, 12, 0.17)', dink: '#FB923C',
    svg: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M6.5 12h3l1.5-3 2 6 1.5-3h3"/>'
  },
  Langganan: {
    bg: '#F0EDFE', ink: '#6D5BD0', dbg: 'rgba(139, 92, 246, 0.18)', dink: '#A78BFA',
    svg: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>'
  },
  Investasi: {
    bg: '#E7F5F0', ink: '#0D9488', dbg: 'rgba(20, 184, 166, 0.18)', dink: '#2DD4BF',
    svg: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>'
  },
  Pendidikan: {
    bg: '#E6F4F9', ink: '#0284C7', dbg: 'rgba(14, 165, 233, 0.18)', dink: '#38BDF8',
    svg: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>'
  },
  Penginapan: {
    bg: '#ECEFFE', ink: '#4F46E5', dbg: 'rgba(99, 102, 241, 0.18)', dink: '#818CF8',
    svg: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>'
  },
  'Tabungan perjalanan': {
    bg: '#E6F4FE', ink: '#0284C7', dbg: 'rgba(14, 165, 233, 0.18)', dink: '#38BDF8',
    svg: '<circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.8 13.8 8.5 15.5 10.2 10.2 15.5 8.5"/>'
  },
  Bonus: {
    bg: '#FEF3E2', ink: '#D97706', dbg: 'rgba(245, 158, 11, 0.18)', dink: '#FBBF24',
    svg: '<path d="M12 3l2.2 4.8 5.3.7-3.9 3.7.9 5.3-4.5-2.5-4.5 2.5.9-5.3L4.5 8.5l5.3-.7Z"/><path d="M19.5 4.5v2M18.5 5.5h2"/>'
  },
  Freelance: {
    bg: '#F3EEFE', ink: '#7C3AED', dbg: 'rgba(139, 92, 246, 0.18)', dink: '#A78BFA',
    svg: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>'
  },
  Usaha: {
    bg: '#FCEEE8', ink: '#EA580C', dbg: 'rgba(249, 115, 22, 0.18)', dink: '#FB923C',
    svg: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/>'
  },
  Hadiah: {
    bg: '#FCEBF3', ink: '#DB2777', dbg: 'rgba(236, 72, 153, 0.18)', dink: '#F472B6',
    svg: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>'
  },
  Refund: {
    bg: '#E6F4F9', ink: '#0284C7', dbg: 'rgba(6, 182, 212, 0.18)', dink: '#38BDF8',
    svg: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/>'
  },
  Transfer: {
    bg: '#E7F4F2', ink: '#0D9488', dbg: 'rgba(20, 184, 166, 0.18)', dink: '#2DD4BF',
    svg: '<path d="M5 9h14"/><path d="m15 5 4 4-4 4"/><path d="M19 15H5"/><path d="m9 11-4 4 4 4"/>'
  },
  'Pindah Saldo': {
    bg: '#EFF6FF', ink: '#0F52BA', dbg: 'rgba(59, 130, 246, 0.2)', dink: '#60A5FA',
    svg: '<path d="M5 9h14"/><path d="m15 5 4 4-4 4"/><path d="M19 15H5"/><path d="m9 11-4 4 4 4"/>'
  },
  'Biaya Admin': {
    bg: '#FFFBEB', ink: '#D97706', dbg: 'rgba(245, 158, 11, 0.2)', dink: '#FBBF24',
    svg: '<path d="M4 3h16v18l-2.5-1.6L15 21l-3-1.6L9 21l-2.5-1.6L4 21V3z"/><path d="M8 8h8"/><path d="M8 12h6"/>'
  },
  Utang: {
    bg: '#FEECEB', ink: '#DC2626', dbg: 'rgba(239, 68, 68, 0.18)', dink: '#F87171',
    svg: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M9 14h6"/>'
  },
  'Bayar Utang': {
    bg: '#FEECEB', ink: '#DC2626', dbg: 'rgba(239, 68, 68, 0.18)', dink: '#F87171',
    svg: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M9 14h6"/>'
  },
  Piutang: {
    bg: '#E7F4F2', ink: '#0D9488', dbg: 'rgba(20, 184, 166, 0.18)', dink: '#2DD4BF',
    svg: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M12 11v6"/><path d="M9 14h6"/>'
  },
  'Terima Piutang': {
    bg: '#E7F4F2', ink: '#0D9488', dbg: 'rgba(20, 184, 166, 0.18)', dink: '#2DD4BF',
    svg: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M12 11v6"/><path d="M9 14h6"/>'
  },
  'Semua Kategori': {
    bg: '#EBF2FE', ink: '#0F52BA', dbg: 'rgba(59, 130, 246, 0.18)', dink: '#60A5FA',
    svg: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'
  },
  Lainnya: {
    bg: '#EEF2F6', ink: '#64748B', dbg: 'rgba(148, 163, 184, 0.18)', dink: '#94A3B8',
    svg: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'
  }
};

function apkSoftCatLogo(cat, size) {
  var sz = Math.max(16, Number(size) || 34);
  var rad = Math.round(sz * 0.29);
  var ico = Math.round(sz * 0.53);
  var k = String(cat || 'Tagihan rutin').trim();
  var m = APK_SOFT_CAT_META[k];
  if (!m) {
    var kl = k.toLowerCase();
    var keys = Object.keys(APK_SOFT_CAT_META);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === kl) {
        m = APK_SOFT_CAT_META[keys[i]];
        break;
      }
    }
  }
  if (!m) m = APK_SOFT_CAT_META.Lainnya;
  var escF = typeof esc === 'function' ? esc : function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var ttl = escF(k || 'Lainnya');
  return (
    '<span class="cat-logo is-apk-soft" style="width:' + sz + 'px;height:' + sz + 'px;border-radius:' + rad + 'px;--cat-bg:' + m.bg + ';--cat-ink:' + m.ink + ';--cat-bg-dark:' + m.dbg + ';--cat-ink-dark:' + m.dink + ';background:var(--cat-bg-cur,var(--cat-bg));color:var(--cat-ink-cur,var(--cat-ink));-webkit-print-color-adjust:exact;print-color-adjust:exact" title="' + ttl + '">' +
      '<svg width="' + ico + '" height="' + ico + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + m.svg + '</svg>' +
    '</span>'
  );
}
var rkSoftCatLogo = apkSoftCatLogo;

var BRAND_CACHE_KEY = 'rk_brand_online_cache_v1';
var rkBrandCacheMem = {};
var BRAND_TLD_STRIP_RX = /\.(?:co\.id|go\.id|or\.id|ac\.id|sch\.id|my\.id|web\.id|com|id|net|org|io|ai|app|dev|shop|store|tv|me|gg|so|us|vip)$/i;
var BRAND_EXPLICIT_DOMAIN_RX = /(^|[\s([{"'])(?:https?:\/\/)?(?:www\.)?([a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.(?:co\.id|go\.id|or\.id|ac\.id|sch\.id|my\.id|web\.id|com|id|net|org|io|ai|app|dev|shop|store|tv|me|gg|so|us|vip))(?::\d+)?(?:\/[^\s)"']*)?(?=$|[\s)\]}"',;:!?])/i;

// Kamus Domain Resmi Terkurasi (~180+ brand populer Indonesia & Global)
var BRAND_ONLINE_DOMAINS = [
  // Streaming, Digital & AI
  { id: 'netflix', keys: ['netflix'], name: 'Netflix', domain: 'netflix.com', cat: 'Hiburan' },
  { id: 'spotify', keys: ['spotify'], name: 'Spotify', domain: 'spotify.com', cat: 'Hiburan' },
  { id: 'youtube', keys: ['youtube', 'yt premium', 'yt music'], name: 'YouTube', domain: 'youtube.com', cat: 'Hiburan' },
  { id: 'disney', keys: ['disney', 'hotstar'], rx: /\bdisney\s*\+?|\bdisney\s+hotstar\b|\bhotstar\b/i, name: 'Disney+', domain: 'disneyplus.com', cat: 'Hiburan' },
  { id: 'vidio', keys: ['vidio'], name: 'Vidio', domain: 'vidio.com', cat: 'Hiburan' },
  { id: 'chatgpt', keys: ['chatgpt', 'openai', 'gpt plus'], name: 'ChatGPT', domain: 'chatgpt.com', cat: 'Langganan' },
  { id: 'apple', keys: ['apple', 'icloud', 'app store', 'apple music', 'apple one'], name: 'Apple', domain: 'apple.com', cat: 'Langganan' },
  { id: 'googleone', keys: ['google one', 'google drive', 'google workspace', 'google play', 'gdrive'], name: 'Google One', domain: 'one.google.com', cat: 'Langganan' },
  { id: 'discord', keys: ['discord', 'nitro'], name: 'Discord', domain: 'discord.com', cat: 'Hiburan' },
  { id: 'twitch', keys: ['twitch'], name: 'Twitch', domain: 'twitch.tv', cat: 'Hiburan' },
  { id: 'iqiyi', keys: ['iqiyi'], name: 'iQIYI', domain: 'iqiyi.com', cat: 'Hiburan' },

  // Telko, ISP & Utilitas Indonesia
  { id: 'byu', keys: ['by.u', 'byu'], rx: /\bby\.?u\b/i, name: 'By.U', domain: 'byu.id', cat: 'Tagihan rutin' },
  { id: 'telkomsel', keys: ['telkomsel', 'kartu halo', 'simpati'], name: 'Telkomsel', domain: 'telkomsel.com', cat: 'Tagihan rutin' },
  { id: 'indosat', keys: ['indosat', 'im3', 'ooredoo', '3 indonesia', 'kartu tri', 'paket tri', 'kuota tri'], name: 'Indosat', domain: 'ioh.co.id', altDomains: ['im3.id'], cat: 'Tagihan rutin' },
  { id: 'xl', keys: ['xl axiata', 'axis'], rx: /\b(xl\s+axiata|xl\s+prioritas|xl\s+satu|paket\s+xl|pulsa\s+xl|kuota\s+xl|axis)\b|^\s*xl\s*$/i, name: 'XL', domain: 'xl.co.id', cat: 'Tagihan rutin' },
  { id: 'smartfren', keys: ['smartfren'], name: 'Smartfren', domain: 'smartfren.com', cat: 'Tagihan rutin' },
  { id: 'biznet', keys: ['biznet'], name: 'Biznet', domain: 'biznetnetworks.com', cat: 'Tagihan rutin' },
  { id: 'indihome', keys: ['indihome'], name: 'IndiHome', domain: 'myindihome.co.id', altDomains: ['indihome.co.id', 'sobatindihome.id'], cat: 'Tagihan rutin' },
  { id: 'firstmedia', keys: ['first media', 'firstmedia'], name: 'First Media', domain: 'firstmedia.com', cat: 'Tagihan rutin' },
  { id: 'myrepublic', keys: ['myrepublic', 'my republic'], name: 'MyRepublic', domain: 'myrepublic.co.id', cat: 'Tagihan rutin' },
  { id: 'pln', keys: ['pln', 'listrik pln', 'token listrik', 'tagihan listrik'], name: 'PLN', domain: 'plniconplus.com', altDomains: ['web.pln.co.id', 'pln.co.id', 'plnnusantarapower.co.id'], cat: 'Tagihan rutin' },
  { id: 'pdam', keys: ['pdam', 'pam jaya', 'air pdam', 'tagihan air'], name: 'PDAM', domain: 'pdam.co.id', altDomains: ['pamjaya.co.id'], cat: 'Tagihan rutin' },
  { id: 'bpjs', keys: ['bpjs'], name: 'BPJS', domain: 'bpjs-kesehatan.go.id', cat: 'Kesehatan' },

  // Transportasi & BBM
  { id: 'gojek', keys: ['gojek', 'goride', 'gocar', 'gofood', 'gosend', 'gomart'], name: 'Gojek', domain: 'gojek.com', cat: 'Transport' },
  { id: 'grab', keys: ['grab', 'grabfood', 'grabcar', 'grabbike', 'grabexpress', 'grabmart'], name: 'Grab', domain: 'grab.com', cat: 'Transport' },
  { id: 'maxim', keys: ['maxim'], name: 'Maxim', domain: 'taximaxim.com', cat: 'Transport' },
  { id: 'bluebird', keys: ['bluebird', 'blue bird', 'mybluebird'], name: 'Bluebird', domain: 'bluebirdgroup.com', cat: 'Transport' },
  { id: 'kai', keys: ['kai access', 'kereta api'], rx: /\b(kai\s+access|access\s+by\s+kai|kereta\s+api)\b|^\s*kai\s*$/i, name: 'KAI', domain: 'kai.id', cat: 'Transport' },
  { id: 'krl', keys: ['krl', 'commuter line', 'commuterline', 'c-access'], name: 'KRL Commuter', domain: 'commuterline.id', cat: 'Transport' },
  { id: 'whoosh', keys: ['whoosh', 'kcic'], name: 'Whoosh', domain: 'kcic.co.id', cat: 'Transport' },
  { id: 'pertamina', keys: ['pertamina', 'pertalite', 'pertamax', 'mypertamina'], name: 'Pertamina', domain: 'pertaminapatraniaga.com', altDomains: ['pertamina.com'], cat: 'Transport' },
  { id: 'shell', keys: ['shell', 'v-power', 'vpower'], name: 'Shell', domain: 'shell.com', altDomains: ['shell.co.id'], cat: 'Transport' },

  // Marketplace & Retail (urutan spesifik dulu: shopeepay sebelum shopee)
  { id: 'shopeepay', keys: ['shopeepay', 'spay', 'spaylater'], name: 'ShopeePay', domain: 'shopeepay.co.id', cat: 'Lainnya' },
  { id: 'tokopedia', keys: ['tokopedia', 'tokped'], name: 'Tokopedia', domain: 'tokopedia.com', cat: 'Belanja' },
  { id: 'shopee', keys: ['shopee', 'shopeefood', 'spx'], name: 'Shopee', domain: 'shopee.co.id', cat: 'Belanja' },
  { id: 'lazada', keys: ['lazada'], name: 'Lazada', domain: 'lazada.co.id', cat: 'Belanja' },
  { id: 'blibli', keys: ['blibli'], name: 'Blibli', domain: 'www.blibli.com', altDomains: ['blibli.com'], cat: 'Belanja' },
  { id: 'tiktok', keys: ['tiktok', 'tik tok', 'tiktok shop'], name: 'TikTok', domain: 'tiktok.com', cat: 'Belanja' },
  { id: 'alfamart', keys: ['alfamart', 'alfamidi', 'alfa express'], name: 'Alfamart', domain: 'alfagift.id', altDomains: ['alfamart.co.id', 'alfamidiku.com'], cat: 'Belanja' },
  { id: 'indomaret', keys: ['indomaret', 'indomart', 'klikindomaret'], name: 'Indomaret', domain: 'klikindomaret.com', altDomains: ['indomaret.co.id'], cat: 'Belanja' },
  { id: 'superindo', keys: ['super indo', 'superindo'], name: 'Super Indo', domain: 'superindo.co.id', cat: 'Belanja' },

  // F&B, Kopi & Resto
  { id: 'kenangan', keys: ['kopi kenangan', 'kenangan coffee'], rx: /\b(kopi\s+kenangan|kenangan\s+coffee)\b|^\s*kenangan\s*$/i, name: 'Kopi Kenangan', domain: 'kopikenangan.com', cat: 'Makanan' },
  { id: 'fore', keys: ['kopi fore', 'fore coffee'], rx: /\b(fore\s*coffee|kopi\s*fore)\b|^\s*fore\s*$/i, name: 'Fore Coffee', domain: 'fore.coffee', cat: 'Makanan' },
  { id: 'janjijiwa', keys: ['janji jiwa', 'jiwa toast'], name: 'Janji Jiwa', domain: 'janjijiwa.com', altDomains: ['jiwagroup.com'], cat: 'Makanan' },
  { id: 'starbucks', keys: ['starbucks', 'sbux'], name: 'Starbucks', domain: 'starbucks.com', cat: 'Makanan' },
  { id: 'mixue', keys: ['mixue'], name: 'Mixue', domain: 'mixue.com', cat: 'Makanan' },
  { id: 'mcd', keys: ['mcdonalds', 'mcd', 'mekdi'], rx: /\b(mcdonald'?s?|mcd|mekdi)\b/i, name: "McDonald's", domain: 'mcdonalds.com', altDomains: ['mcdonalds.co.id'], cat: 'Makanan' },
  { id: 'kfc', keys: ['kfc'], name: 'KFC', domain: 'kfcku.com', cat: 'Makanan' },
  { id: 'hokben', keys: ['hokben', 'hoka hoka bento'], name: 'HokBen', domain: 'hokben.co.id', cat: 'Makanan' },
  { id: 'solaria', keys: ['solaria'], name: 'Solaria', domain: 'solariaresto.co.id', cat: 'Makanan' },
  { id: 'pizzahut', keys: ['pizza hut', 'phd'], name: 'Pizza Hut', domain: 'pizzahut.co.id', cat: 'Makanan' },

  // E-Wallet, Bank & Investasi (dana dengan antiRx ketat)
  { id: 'gopay', keys: ['gopay'], rx: /\b(gopay|go-?pay)\b/i, name: 'GoPay', domain: 'gopay.co.id', cat: 'Lainnya' },
  { id: 'ovo', keys: ['ovo'], name: 'OVO', domain: 'ovo.id', cat: 'Lainnya' },
  { id: 'dana', keys: [], name: 'DANA', domain: 'dana.id', cat: 'Lainnya',
    antiRx: /\bdana\s+(?:darurat|pendidikan|pensiun|cadangan|sosial|talangan|kas|awal|akhir|bersih|tunai|usaha|liburan|nikah|rumah|kesehatan|operasional|kuliah|sekolah|amal|abadi|bos|desa)\b|\b(?:sumber|tarik|pencairan|alokasi|bantuan|pinjaman|mutasi|pindah|pengembalian|refund)\s+dana\b/i,
    rx: /\b(e-?wallet|dompet|top\s*up|saldo|isi|bayar|tf|transfer|qris|akun)\s+dana\b|\bdana\s+(wallet|e-?wallet|pay|cicil|app|id|bisnis)\b|^\s*dana\s*$/i },
  { id: 'linkaja', keys: ['linkaja'], name: 'LinkAja', domain: 'linkaja.id', cat: 'Lainnya' },
  { id: 'blu', keys: ['blu bca', 'blu by bca'], rx: /\b(blu\s*bca|blu\s*by\s*bca|top\s*up\s+blu)\b|^\s*blu\s*$/i, name: 'blu by BCA', domain: 'blubybcadigital.id', cat: 'Lainnya' },
  { id: 'bca', keys: ['bca', 'klikbca', 'mybca', 'halo bca'], name: 'BCA', domain: 'bca.co.id', cat: 'Lainnya' },
  { id: 'mandiri', keys: ['mandiri', 'livin'], rx: /\b(mandiri|livin'?)\b/i, name: 'Mandiri', domain: 'bankmandiri.co.id', cat: 'Lainnya' },
  { id: 'bni', keys: ['bni', 'wondr'], name: 'BNI', domain: 'bni.co.id', cat: 'Lainnya' },
  { id: 'bri', keys: ['bri', 'brimo'], name: 'BRI', domain: 'bri.co.id', cat: 'Lainnya' },
  { id: 'jago', keys: ['bank jago'], rx: /\bbank\s+jago\b|^\s*jago\s*$/i, name: 'Bank Jago', domain: 'jago.com', cat: 'Lainnya' },
  { id: 'seabank', keys: ['seabank'], name: 'SeaBank', domain: 'seabank.ph', altDomains: ['seabank.co.id'], cat: 'Lainnya' },
  { id: 'jenius', keys: ['jenius'], name: 'Jenius', domain: 'jenius.com', cat: 'Lainnya' },
  { id: 'bibit', keys: ['bibit'], name: 'Bibit', domain: 'bibit.id', cat: 'Investasi' },
  { id: 'stockbit', keys: ['stockbit'], name: 'Stockbit', domain: 'stockbit.com', cat: 'Investasi' },
  { id: 'pluang', keys: ['pluang'], name: 'Pluang', domain: 'pluang.com', cat: 'Investasi' },

  // Kesehatan, Vitamin & Fitness
  { id: 'bronson', keys: ['bronson', 'bronson vitamins', 'bronsonvitamins'], name: 'Bronson', domain: 'bronsonvitamins.com', cat: 'Kesehatan' },
  { id: 'fithub', keys: ['fit hub', 'fithub'], name: 'FIT HUB', domain: 'fithub.id', cat: 'Kesehatan' },
  { id: 'iherb', keys: ['iherb'], name: 'iHerb', domain: 'iherb.com', cat: 'Kesehatan' },
  { id: 'blackmores', keys: ['blackmores'], name: 'Blackmores', domain: 'blackmores.co.id', cat: 'Kesehatan' },
  { id: 'k24klik', keys: ['k24klik', 'k24', 'apotek k24'], name: 'K24Klik', domain: 'k24klik.com', cat: 'Kesehatan' },

  // SaaS, Dev Tools, AI & Produktivitas Global
  { keys: ['figma'], name: 'Figma', domain: 'figma.com', cat: 'Langganan' },
  { keys: ['notion'], name: 'Notion', domain: 'notion.so', cat: 'Langganan' },
  { keys: ['canva'], name: 'Canva', domain: 'canva.com', cat: 'Langganan' },
  { keys: ['github'], name: 'GitHub', domain: 'github.com', cat: 'Langganan' },
  { keys: ['gitlab'], name: 'GitLab', domain: 'gitlab.com', cat: 'Langganan' },
  { keys: ['vercel'], name: 'Vercel', domain: 'vercel.com', cat: 'Langganan' },
  { keys: ['netlify'], name: 'Netlify', domain: 'netlify.com', cat: 'Langganan' },
  { keys: ['supabase'], name: 'Supabase', domain: 'supabase.com', cat: 'Langganan' },
  { keys: ['cursor'], name: 'Cursor', domain: 'cursor.com', cat: 'Langganan' },
  { keys: ['claude', 'anthropic'], name: 'Claude', domain: 'claude.ai', cat: 'Langganan' },
  { keys: ['perplexity'], name: 'Perplexity', domain: 'perplexity.ai', cat: 'Langganan' },
  { keys: ['midjourney'], name: 'Midjourney', domain: 'midjourney.com', cat: 'Langganan' },
  { keys: ['capcut'], name: 'CapCut', domain: 'capcut.com', cat: 'Langganan' },
  { keys: ['adobe', 'photoshop', 'premiere', 'lightroom'], name: 'Adobe', domain: 'adobe.com', cat: 'Langganan' },
  { keys: ['linkedin'], name: 'LinkedIn', domain: 'linkedin.com', cat: 'Langganan' },
  { keys: ['slack'], name: 'Slack', domain: 'slack.com', cat: 'Langganan' },
  { keys: ['zoom'], name: 'Zoom', domain: 'zoom.us', cat: 'Langganan' },
  { keys: ['dropbox'], name: 'Dropbox', domain: 'dropbox.com', cat: 'Langganan' },
  { keys: ['trello'], name: 'Trello', domain: 'trello.com', cat: 'Langganan' },
  { keys: ['miro'], name: 'Miro', domain: 'miro.com', cat: 'Langganan' },
  { keys: ['linear'], name: 'Linear', domain: 'linear.app', cat: 'Langganan' },
  { keys: ['microsoft 365', 'office 365', 'onedrive', 'microsoft'], name: 'Microsoft 365', domain: 'microsoft.com', cat: 'Langganan' },
  { keys: ['grammarly'], name: 'Grammarly', domain: 'grammarly.com', cat: 'Langganan' },
  { keys: ['aws', 'amazon web services'], name: 'AWS', domain: 'aws.amazon.com', cat: 'Langganan' },
  { keys: ['cloudflare'], name: 'Cloudflare', domain: 'cloudflare.com', cat: 'Langganan' },
  { keys: ['hostinger'], name: 'Hostinger', domain: 'hostinger.com', cat: 'Langganan' },
  { keys: ['namecheap'], name: 'Namecheap', domain: 'namecheap.com', cat: 'Langganan' },
  { keys: ['niagahoster'], name: 'Niagahoster', domain: 'niagahoster.co.id', cat: 'Langganan' },
  { keys: ['rumahweb'], name: 'Rumahweb', domain: 'rumahweb.com', cat: 'Langganan' },
  { keys: ['digitalocean'], name: 'DigitalOcean', domain: 'digitalocean.com', cat: 'Langganan' },
  { keys: ['steam'], name: 'Steam', domain: 'store.steampowered.com', cat: 'Hiburan' },
  { keys: ['playstation', 'ps plus', 'psn', 'ps5', 'ps4'], name: 'PlayStation', domain: 'playstation.com', cat: 'Hiburan' },
  { keys: ['nintendo', 'eshop'], name: 'Nintendo', domain: 'nintendo.com', cat: 'Hiburan' },
  { keys: ['xbox', 'game pass'], name: 'Xbox', domain: 'xbox.com', cat: 'Hiburan' },
  { keys: ['epic games'], name: 'Epic Games', domain: 'epicgames.com', cat: 'Hiburan' },
  { keys: ['roblox'], name: 'Roblox', domain: 'roblox.com', cat: 'Hiburan' },
  { keys: ['telegram'], name: 'Telegram', domain: 'telegram.org', cat: 'Langganan' },
  { keys: ['wetv'], name: 'WeTV', domain: 'wetv.vip', cat: 'Hiburan' },
  { keys: ['viu'], name: 'Viu', domain: 'viu.com', cat: 'Hiburan' },
  { keys: ['hbo', 'hbo max'], name: 'Max', domain: 'max.com', cat: 'Hiburan' },
  { keys: ['prime video', 'amazon prime'], name: 'Prime Video', domain: 'primevideo.com', cat: 'Hiburan' },
  { keys: ['crunchyroll'], name: 'Crunchyroll', domain: 'crunchyroll.com', cat: 'Hiburan' },
  { keys: ['cgv'], name: 'CGV', domain: 'cgv.id', cat: 'Hiburan' },
  { keys: ['cinema xxi', 'bioskop xxi', 'mtix'], name: 'Cinema XXI', domain: '21cineplex.com', cat: 'Hiburan' },
  { keys: ['cinepolis', 'cinépolis'], name: 'Cinépolis', domain: 'cinepolis.co.id', cat: 'Hiburan' },
  { keys: ['oxygen'], name: 'Oxygen.id', domain: 'oxygen.id', cat: 'Tagihan rutin' },
  { keys: ['iconnet'], name: 'Iconnet', domain: 'iconnet.id', cat: 'Tagihan rutin' },
  { keys: ['starlink'], name: 'Starlink', domain: 'starlink.com', cat: 'Tagihan rutin' },
  { keys: ['traveloka'], name: 'Traveloka', domain: 'traveloka.com', cat: 'Transport' },
  { keys: ['tiket.com', 'tiketcom', 'tiket'], name: 'tiket.com', domain: 'tiket.com', cat: 'Transport' },
  { keys: ['agoda'], name: 'Agoda', domain: 'agoda.com', cat: 'Penginapan' },
  { keys: ['airbnb'], name: 'Airbnb', domain: 'airbnb.com', cat: 'Penginapan' },
  { keys: ['booking.com', 'booking'], name: 'Booking.com', domain: 'booking.com', cat: 'Penginapan' },
  { keys: ['garuda indonesia', 'garuda'], name: 'Garuda', domain: 'garuda-indonesia.com', cat: 'Transport' },
  { keys: ['airasia'], name: 'AirAsia', domain: 'airasia.com', cat: 'Transport' },
  { keys: ['lion air'], name: 'Lion Air', domain: 'lionair.co.id', cat: 'Transport' },
  { keys: ['citilink'], name: 'Citilink', domain: 'citilink.co.id', cat: 'Transport' },
  { keys: ['batik air'], name: 'Batik Air', domain: 'batikair.com', cat: 'Transport' },
  { keys: ['indrive'], name: 'inDrive', domain: 'indrive.com', cat: 'Transport' },
  { keys: ['transjakarta'], name: 'TransJakarta', domain: 'transjakarta.co.id', cat: 'Transport' },
  { keys: ['mrt jakarta'], name: 'MRT Jakarta', domain: 'jakartamrt.co.id', cat: 'Transport' },
  { keys: ['bukalapak'], name: 'Bukalapak', domain: 'bukalapak.com', cat: 'Belanja' },
  { keys: ['zalora'], name: 'Zalora', domain: 'zalora.co.id', cat: 'Belanja' },
  { keys: ['uniqlo'], name: 'Uniqlo', domain: 'uniqlo.com', cat: 'Belanja' },
  { keys: ['zara'], name: 'Zara', domain: 'zara.com', cat: 'Belanja' },
  { keys: ['ikea'], name: 'IKEA', domain: 'ikea.co.id', cat: 'Belanja' },
  { keys: ['informa'], name: 'Informa', domain: 'informa.co.id', cat: 'Belanja' },
  { keys: ['sociolla'], name: 'Sociolla', domain: 'sociolla.com', cat: 'Belanja' },
  { keys: ['decathlon'], name: 'Decathlon', domain: 'decathlon.co.id', cat: 'Belanja' },
  { keys: ['miniso'], name: 'Miniso', domain: 'miniso.com', cat: 'Belanja' },
  { keys: ['mr diy', 'mr.diy'], name: 'MR.DIY', domain: 'mrdiy.com', cat: 'Belanja' },
  { keys: ['gramedia'], name: 'Gramedia', domain: 'gramedia.com', cat: 'Pendidikan' },
  { keys: ['hypermart'], name: 'Hypermart', domain: 'hypermart.co.id', cat: 'Belanja' },
  { keys: ['transmart'], name: 'Transmart', domain: 'transmart.co.id', cat: 'Belanja' },
  { keys: ['lotte mart', 'lottemart'], name: 'Lotte Mart', domain: 'lottemart.co.id', cat: 'Belanja' },
  { keys: ['ranch market'], name: 'Ranch Market', domain: 'ranchmarket.co.id', cat: 'Belanja' },
  { keys: ['chatime'], name: 'Chatime', domain: 'chatime.co.id', cat: 'Makanan' },
  { keys: ['kopi tuku'], name: 'Kopi Tuku', domain: 'tokokopituku.com', cat: 'Makanan' },
  { keys: ['point coffee'], name: 'Point Coffee', domain: 'pointcoffee.id', cat: 'Makanan' },
  { keys: ['tomoro'], name: 'Tomoro Coffee', domain: 'tomoro-coffee.com', cat: 'Makanan' },
  { keys: ['burger king'], name: 'Burger King', domain: 'bkdelivery.co.id', cat: 'Makanan' },
  { keys: ['domino'], name: "Domino's", domain: 'dominos.co.id', cat: 'Makanan' },
  { keys: ['subway'], name: 'Subway', domain: 'subway.co.id', cat: 'Makanan' },
  { keys: ['yoshinoya'], name: 'Yoshinoya', domain: 'yoshinoya.co.id', cat: 'Makanan' },
  { keys: ['marugame'], name: 'Marugame Udon', domain: 'marugameudon.co.id', cat: 'Makanan' },
  { keys: ['mie gacoan', 'gacoan'], name: 'Mie Gacoan', domain: 'miegacoan.com', cat: 'Makanan' },
  { keys: ['bakmi gm'], name: 'Bakmi GM', domain: 'bakmigm.com', cat: 'Makanan' },
  { keys: ['jco', 'j.co'], name: 'J.CO', domain: 'jcodonuts.com', cat: 'Makanan' },
  { keys: ['holland bakery'], name: 'Holland Bakery', domain: 'hollandbakery.co.id', cat: 'Makanan' },
  { keys: ['lawson'], name: 'Lawson', domain: 'lawson.co.id', cat: 'Makanan' },
  { keys: ['familymart', 'family mart'], name: 'FamilyMart', domain: 'familymartindonesia.com', cat: 'Makanan' },
  { keys: ['circle k'], name: 'Circle K', domain: 'circlekindonesia.com', cat: 'Makanan' },
  { keys: ['guardian'], name: 'Guardian', domain: 'guardianindonesia.co.id', cat: 'Kesehatan' },
  { keys: ['watsons'], name: 'Watsons', domain: 'watsons.co.id', cat: 'Kesehatan' },
  { keys: ['halodoc'], name: 'Halodoc', domain: 'halodoc.com', cat: 'Kesehatan' },
  { keys: ['alodokter'], name: 'Alodokter', domain: 'alodokter.com', cat: 'Kesehatan' },
  { keys: ['kimia farma'], name: 'Kimia Farma', domain: 'kimiafarma.co.id', cat: 'Kesehatan' },
  { keys: ['fitness first'], name: 'Fitness First', domain: 'fitnessfirst.co.id', cat: 'Kesehatan' },
  { keys: ['celebrity fitness'], name: 'Celebrity Fitness', domain: 'celebrityfitness.com', cat: 'Kesehatan' },
  { keys: ['ruangguru'], name: 'Ruangguru', domain: 'ruangguru.com', cat: 'Pendidikan' },
  { keys: ['udemy'], name: 'Udemy', domain: 'udemy.com', cat: 'Pendidikan' },
  { keys: ['coursera'], name: 'Coursera', domain: 'coursera.org', cat: 'Pendidikan' },
  { keys: ['duolingo'], name: 'Duolingo', domain: 'duolingo.com', cat: 'Pendidikan' },
  { keys: ['allo bank', 'allobank'], name: 'Allo Bank', domain: 'allobank.com', cat: 'Lainnya' },
  { keys: ['krom bank', 'krom'], name: 'Krom', domain: 'krom.id', cat: 'Lainnya' },
  { keys: ['cimb'], name: 'CIMB Niaga', domain: 'cimbniaga.co.id', cat: 'Lainnya' },
  { keys: ['permata'], name: 'PermataBank', domain: 'permatabank.com', cat: 'Lainnya' },
  { keys: ['bsi'], name: 'BSI', domain: 'bankbsi.co.id', cat: 'Lainnya' },
  { keys: ['flip'], name: 'Flip', domain: 'flip.id', cat: 'Lainnya' },
  { keys: ['wise'], name: 'Wise', domain: 'wise.com', cat: 'Lainnya' },
  { keys: ['paypal'], name: 'PayPal', domain: 'paypal.com', cat: 'Lainnya' },
  { keys: ['ajaib'], name: 'Ajaib', domain: 'ajaib.co.id', cat: 'Investasi' },
  { keys: ['bareksa'], name: 'Bareksa', domain: 'bareksa.com', cat: 'Investasi' },
  { keys: ['pintu'], name: 'Pintu', domain: 'pintu.co.id', cat: 'Investasi' },
  { keys: ['indodax'], name: 'Indodax', domain: 'indodax.com', cat: 'Investasi' },
  { keys: ['tokocrypto'], name: 'Tokocrypto', domain: 'tokocrypto.com', cat: 'Investasi' },
  { keys: ['prudential'], name: 'Prudential', domain: 'prudential.co.id', cat: 'Kesehatan' },
  { keys: ['allianz'], name: 'Allianz', domain: 'allianz.co.id', cat: 'Kesehatan' },
  { keys: ['axa'], name: 'AXA', domain: 'axa.co.id', cat: 'Kesehatan' },
  { keys: ['manulife'], name: 'Manulife', domain: 'manulife.co.id', cat: 'Kesehatan' },
  { keys: ['kredivo'], name: 'Kredivo', domain: 'kredivo.id', cat: 'Tagihan rutin' },
  { keys: ['akulaku'], name: 'Akulaku', domain: 'akulaku.com', cat: 'Tagihan rutin' }
];

var BRAND_EXCLUDED_CATS = {
  'pindah saldo': 1,
  'biaya admin': 1,
  'utang': 1,
  'bayar utang': 1,
  'piutang': 1,
  'terima piutang': 1,
  'penyesuaian saldo': 1
};
var BRAND_EXCLUDED_TEXT_RX = /^(?:pindah\s+saldo|terima\s+dari\b|pindah\s+ke\b|biaya\s+admin|utang\b|bayar\s+utang|cicil\s+utang|piutang\b|terima\s+piutang|pelunasan\s+)/i;

function rkEscapeBrandRx(s) {
  return String(s || '').replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&');
}

function rkNormBrandDomain(domain) {
  return String(domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '').replace(/:\d+$/, '');
}

function rkBrandDomainStem(domain) {
  var d = rkNormBrandDomain(domain);
  if (!d) return '';
  return d.replace(BRAND_TLD_STRIP_RX, '').replace(/^www\./, '');
}

function rkFindCuratedBrandByDomain(domain) {
  var d = rkNormBrandDomain(domain);
  if (!d) return null;
  for (var i = 0; i < BRAND_ONLINE_DOMAINS.length; i++) {
    var e = BRAND_ONLINE_DOMAINS[i];
    if (rkNormBrandDomain(e.domain) === d) return e;
    if (Array.isArray(e.altDomains)) {
      for (var j = 0; j < e.altDomains.length; j++) {
        if (rkNormBrandDomain(e.altDomains[j]) === d) return e;
      }
    }
  }
  return null;
}

function rkReadBrandCache() {
  if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
    try {
      var raw = localStorage.getItem(BRAND_CACHE_KEY);
      if (!raw) {
        rkBrandCacheMem = {};
        return rkBrandCacheMem;
      }
      var parsed = JSON.parse(raw);
      rkBrandCacheMem = (parsed && typeof parsed === 'object') ? parsed : {};
      return rkBrandCacheMem;
    } catch (_) {
      rkBrandCacheMem = {};
      return rkBrandCacheMem;
    }
  }
  return rkBrandCacheMem;
}

function rkWriteBrandCache(obj) {
  rkBrandCacheMem = (obj && typeof obj === 'object') ? obj : {};
  if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
    try {
      localStorage.setItem(BRAND_CACHE_KEY, JSON.stringify(rkBrandCacheMem));
    } catch (_) {}
  }
}

function rkStripBrandDomain(text) {
  var raw = String(text == null ? '' : text);
  var trimmed = raw.trim();
  if (!trimmed) return { cleanName: '', name: '', domain: '', brandOnlineDomain: '', stem: '' };
  var rxG = new RegExp(BRAND_EXPLICIT_DOMAIN_RX.source, 'gi');
  var firstDomain = '';
  var firstStem = '';
  var cleaned = trimmed.replace(rxG, function (full, lead, dom) {
    var normDom = rkNormBrandDomain(dom);
    var stem = rkBrandDomainStem(normDom) || normDom;
    var curated = rkFindCuratedBrandByDomain(normDom);
    if (!firstDomain && normDom) {
      firstDomain = normDom;
      firstStem = stem;
    }
    return lead + (curated ? curated.name : stem);
  });
  cleaned = cleaned.replace(/\s{2,}/g, ' ').trim();
  var outName = cleaned || trimmed;
  return {
    cleanName: outName,
    name: outName,
    domain: firstDomain,
    brandOnlineDomain: firstDomain,
    stem: firstStem
  };
}

function rkCleanBrandDisplayName(itemOrText) {
  if (itemOrText && typeof itemOrText === 'object') {
    if (itemOrText.debt || itemOrText.debtKind || itemOrText.debtId) {
      return String(itemOrText.note || itemOrText.debtName || '');
    }
    var rawObj = String(itemOrText.name || itemOrText.note || '');
    return rkStripBrandDomain(rawObj).cleanName || rawObj.trim();
  }
  var rawStr = String(itemOrText == null ? '' : itemOrText);
  return rkStripBrandDomain(rawStr).cleanName || rawStr.trim();
}

function rkSaveBrandOnlineCache(key, domain) {
  var rawK = String(key || '').trim();
  var d = rkNormBrandDomain(domain);
  if (!d) return;
  var cache = rkReadBrandCache();
  var dirty = false;
  var put = function (k) {
    var kk = String(k || '').trim().toLowerCase();
    if (!kk || kk.length < 2 || kk === 'www') return;
    cache[kk] = d;
    dirty = true;
  };
  if (rawK) {
    put(rawK);
    var ext = rkStripBrandDomain(rawK);
    if (ext.cleanName) put(ext.cleanName);
    if (ext.stem && ext.stem.length >= 2) put(ext.stem);
  }
  var dStem = rkBrandDomainStem(d);
  if (dStem && dStem.length >= 2) put(dStem);
  if (dirty) rkWriteBrandCache(cache);
}

function rkGetBrandOnlineCache(key) {
  var raw = String(key || '').trim().toLowerCase();
  if (!raw) return '';
  var cache = rkReadBrandCache();
  if (cache[raw]) return String(cache[raw]);
  var ext = rkStripBrandDomain(raw);
  if (ext.cleanName && cache[ext.cleanName.toLowerCase()]) {
    return String(cache[ext.cleanName.toLowerCase()]);
  }
  if (ext.stem && cache[ext.stem.toLowerCase()]) {
    return String(cache[ext.stem.toLowerCase()]);
  }
  return '';
}

function rkClearBrandOnlineCache() {
  rkBrandCacheMem = {};
  if (typeof localStorage !== 'undefined' && typeof localStorage.removeItem === 'function') {
    try { localStorage.removeItem(BRAND_CACHE_KEY); } catch (_) {}
  }
}

function rkBrandFaviconUrl(domain) {
  var d = rkNormBrandDomain(domain);
  return 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(d) + '&sz=128';
}

function rkFindLinkedBillForTx(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (typeof S === 'undefined' || !S || !Array.isArray(S.items)) return null;
  var bKey = '';
  if (obj.ro === 'tagihan' && obj.id != null) {
    bKey = String(obj.id).replace(/^#/, '').replace(/^b/, '').split('|')[0];
  } else if (obj.billItemId != null && obj.billItemId !== '') {
    bKey = String(obj.billItemId);
  } else if (obj.scheduleKey) {
    bKey = String(obj.scheduleKey).split('|')[0];
  } else if (obj.id != null && S.real && typeof S.real === 'object') {
    var rks = Object.keys(S.real);
    for (var i = 0; i < rks.length; i++) {
      if (S.real[rks[i]] && S.real[rks[i]].tx === obj.id) {
        bKey = rks[i].split('|')[0];
        break;
      }
    }
  }
  if (!bKey) return null;
  for (var j = 0; j < S.items.length; j++) {
    if (S.items[j] && String(S.items[j].id) === bKey) return S.items[j];
  }
  return null;
}

function rkIsExcludedBrandInput(textOrItem, opts) {
  opts = opts || {};
  var isObj = textOrItem && typeof textOrItem === 'object';
  if (opts.isDebt) return true;
  if (isObj) {
    if (textOrItem.debt || textOrItem.debtKind || textOrItem.debtId) return true;
    if (textOrItem.transferGroupId || textOrItem.transferRole || textOrItem.isTransfer || textOrItem.isTransferFee) return true;
    if (typeof rkResolveTransferInfo === 'function' && textOrItem.id != null) {
      try {
        var ti = rkResolveTransferInfo(textOrItem);
        if (ti && (ti.isTrf || ti.isFee)) return true;
      } catch (_) {}
    }
  }
  var cat = String(isObj ? (textOrItem.cat || '') : (opts.cat || '')).trim().toLowerCase();
  if (BRAND_EXCLUDED_CATS[cat]) return true;
  var rawText = String(isObj ? (textOrItem.name || textOrItem.note || '') : (textOrItem || '')).trim();
  if (rawText && BRAND_EXCLUDED_TEXT_RX.test(rawText)) return true;
  return false;
}

function rkResolveItemBrand(textOrItem, opts) {
  opts = opts || {};
  if (rkIsExcludedBrandInput(textOrItem, opts)) return null;
  var isObj = textOrItem && typeof textOrItem === 'object';
  var parentBill = isObj && !opts.ignoreParentBill ? rkFindLinkedBillForTx(textOrItem) : null;
  var rawText = isObj
    ? String(textOrItem.name || textOrItem.note || (parentBill && parentBill.name) || '')
    : String(textOrItem || '');
  var brandMode = isObj
    ? (textOrItem.brandMode || (parentBill && parentBill.brandMode) || 'auto')
    : (opts.brandMode || 'auto');
  var manualDom = isObj
    ? String(textOrItem.brandOnlineDomain || (parentBill && parentBill.brandOnlineDomain) || '')
    : String(opts.brandOnlineDomain || '');
  if (!opts.ignoreOverride && brandMode === 'category') return null;

  var trimmed = rawText.trim();
  var extInfo = rkStripBrandDomain(trimmed);
  var activeDom = rkNormBrandDomain(manualDom || extInfo.domain || '');
  if (!trimmed && !activeDom) return null;

  if (activeDom) {
    var matchedByDom = rkFindCuratedBrandByDomain(activeDom);
    if (matchedByDom) {
      return {
        layer: 'online',
        id: matchedByDom.id || ('dom:' + matchedByDom.domain),
        name: matchedByDom.name,
        domain: matchedByDom.domain,
        url: rkBrandFaviconUrl(matchedByDom.domain),
        cat: matchedByDom.cat || null
      };
    }
    return {
      layer: 'online',
      id: 'dom:' + activeDom,
      name: rkBrandDomainStem(activeDom) || activeDom,
      domain: activeDom,
      url: rkBrandFaviconUrl(activeDom),
      cat: null,
      manualOnline: !!manualDom
    };
  }

  var low = trimmed.toLowerCase();
  for (var j = 0; j < BRAND_ONLINE_DOMAINS.length; j++) {
    var dEntry = BRAND_ONLINE_DOMAINS[j];
    if (dEntry.antiRx && dEntry.antiRx.test(trimmed)) continue;
    if (dEntry.rx && dEntry.rx.test(trimmed)) {
      return {
        layer: 'online',
        id: dEntry.id || ('dom:' + dEntry.domain),
        name: dEntry.name,
        domain: dEntry.domain,
        url: rkBrandFaviconUrl(dEntry.domain),
        cat: dEntry.cat || null
      };
    }
    var kws = dEntry.keys || [];
    for (var k = 0; k < kws.length; k++) {
      var kwRx = new RegExp('(?:^|[^a-z0-9])' + rkEscapeBrandRx(kws[k]) + '(?:$|[^a-z0-9])', 'i');
      if (kwRx.test(low)) {
        return {
          layer: 'online',
          id: dEntry.id || ('dom:' + dEntry.domain),
          name: dEntry.name,
          domain: dEntry.domain,
          url: rkBrandFaviconUrl(dEntry.domain),
          cat: dEntry.cat || null
        };
      }
    }
  }

  if (trimmed && !opts.skipCache) {
    var cachedDom = rkGetBrandOnlineCache(trimmed);
    if (cachedDom) {
      var normC = rkNormBrandDomain(cachedDom);
      var matchedCache = rkFindCuratedBrandByDomain(normC);
      if (matchedCache) {
        return {
          layer: 'online',
          id: matchedCache.id || ('dom:' + matchedCache.domain),
          name: matchedCache.name,
          domain: matchedCache.domain,
          url: rkBrandFaviconUrl(matchedCache.domain),
          cat: matchedCache.cat || null
        };
      }
      return {
        layer: 'online',
        id: 'dom:' + normC,
        name: rkBrandDomainStem(normC) || normC,
        domain: normC,
        url: rkBrandFaviconUrl(normC),
        cat: null,
        manualOnline: true
      };
    }
  }
  return null;
}

function rkMapBrandCatToAllowed(recCat, allowedList) {
  if (!recCat || !Array.isArray(allowedList) || !allowedList.length) return null;
  if (allowedList.indexOf(recCat) >= 0) return recCat;
  var aliases = {
    'Langganan': ['Tagihan rutin', 'Hiburan', 'Lainnya'],
    'Pendidikan': ['Lainnya', 'Tagihan rutin'],
    'Penginapan': ['Transport', 'Belanja', 'Lainnya'],
    'Makanan': ['Tagihan rutin', 'Lainnya'],
    'Belanja': ['Tagihan rutin', 'Lainnya'],
    'Transport': ['Tagihan rutin', 'Lainnya'],
    'Tagihan rutin': ['Lainnya']
  };
  var al = aliases[recCat] || [];
  for (var i = 0; i < al.length; i++) {
    if (allowedList.indexOf(al[i]) >= 0) return al[i];
  }
  return null;
}

function rkBrandImgErr(img) {
  if (!img) return;
  var step = img.getAttribute('data-fb-step') || '0';
  var dom = img.getAttribute('data-brand-domain') || '';
  if (step === '0' && dom) {
    img.setAttribute('data-fb-step', '1');
    img.src = 'https://icons.duckduckgo.com/ip3/' + encodeURIComponent(dom) + '.ico';
    return;
  }
  var p = img.parentNode;
  if (p) {
    if (p.classList) p.classList.add('is-fallback');
    if (p.dataset) p.dataset.brandLayer = 'fallback';
  }
  if (typeof img.remove === 'function') img.remove();
  else if (p && typeof p.removeChild === 'function') p.removeChild(img);
}

function rkBrandImgLoad(img) {
  if (!img) return;
  var nw = Number(img.naturalWidth) || 0;
  var nh = Number(img.naturalHeight) || 0;
  if (nw <= 16 && nh <= 16) rkBrandImgErr(img);
}

function rkBrandIconHtml(itemOrOpts, size) {
  var sz = Math.max(16, Number(size) || 32);
  var rad = Math.round(sz * 0.29);
  var isObj = itemOrOpts && typeof itemOrOpts === 'object';
  var fallbackCat = isObj ? (itemOrOpts.cat || 'Tagihan rutin') : 'Lainnya';
  var brand = rkResolveItemBrand(itemOrOpts);
  var escF = typeof esc === 'function' ? esc : function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  if (brand && brand.layer === 'online') {
    var ttlO = escF(brand.name + (fallbackCat ? ' \u00B7 ' + fallbackCat : ''));
    var domEsc = escF(brand.domain || '');
    return '<span class="cat-logo rk-brand-logo is-online" data-brand-icon="' + escF(brand.id) + '" data-brand-domain="' + domEsc + '" data-brand-layer="online" style="width:' + sz + 'px;height:' + sz + 'px;border-radius:' + rad + 'px" title="' + ttlO + '">' +
      '<img class="rk-brand-img" src="' + escF(brand.url) + '" data-brand-domain="' + domEsc + '" data-fb-step="0" alt="" loading="lazy" referrerpolicy="no-referrer" onload="window.rkBrandImgLoad&&window.rkBrandImgLoad(this)" onerror="window.rkBrandImgErr&&window.rkBrandImgErr(this)" />' +
      '<span class="rk-brand-fb">' + apkSoftCatLogo(fallbackCat, sz) + '</span>' +
    '</span>';
  }
  return apkSoftCatLogo(fallbackCat, sz);
}

function rkBrandPreviewStripHtml(opts) {
  opts = opts || {};
  if (opts.isDebt) return '';
  var text = String(opts.text || '').trim();
  if (!text) return '';
  if (rkIsExcludedBrandInput({ name: text, cat: opts.cat || '' }, { isDebt: !!opts.isDebt })) return '';
  var prefix = opts.prefix || 'tx';
  var cat = opts.cat || 'Lainnya';
  var brandMode = opts.brandMode || 'auto';
  var dom = opts.brandOnlineDomain || '';
  var escF = typeof esc === 'function' ? esc : function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var detected = rkResolveItemBrand({ name: text, cat: cat, brandMode: 'auto', brandOnlineDomain: dom }, { ignoreOverride: true, skipCache: !!opts.skipCache });
  if (detected && brandMode !== 'category') {
    return '<span class="rk-bs-left">' +
        rkBrandIconHtml({ name: text, cat: cat, brandMode: 'auto', brandOnlineDomain: dom }, 24) +
        '<span class="rk-bs-txt">Logo <strong>' + escF(detected.name) + '</strong></span>' +
      '</span>';
  }
  if (detected && brandMode === 'category') {
    return '<span class="rk-bs-left">' +
        apkSoftCatLogo(cat, 24) +
        '<span class="rk-bs-txt">Logo kategori (<strong>' + escF(cat) + '</strong>)</span>' +
      '</span>' +
      '<button type="button" class="rk-bs-btn is-accent" data-brand-action="' + escF(prefix) + '-use-brand">Pakai Logo ' + escF(detected.name) + '</button>';
  }
  if (text.length >= 3) {
    return '<span class="rk-bs-left">' +
        apkSoftCatLogo(cat, 24) +
        '<span class="rk-bs-txt">Logo kategori (<strong>' + escF(cat) + '</strong>)</span>' +
      '</span>' +
      '<button type="button" class="rk-bs-btn is-find" data-brand-action="' + escF(prefix) + '-find-online">Cari online</button>';
  }
  return '';
}

function rkSyncPaidTxsForBillItem(billItem) {
  if (!billItem || billItem.id == null) return 0;
  var bid = String(billItem.id);
  var P = typeof kasLinked === 'function' ? kasLinked() : null;
  if (!P && typeof ALL !== 'undefined' && ALL && ALL.kas && ALL.kas.pr) {
    var pids = Object.keys(ALL.kas.pr);
    for (var pi = 0; pi < pids.length; pi++) {
      if (ALL.kas.pr[pids[pi]] && ALL.kas.pr[pids[pi]].link) { P = ALL.kas.pr[pids[pi]]; break; }
    }
  }
  if (!P || !Array.isArray(P.tx)) return 0;
  var realLinkedIds = {};
  var scanReal = function (realObj) {
    if (!realObj || typeof realObj !== 'object') return;
    Object.keys(realObj).forEach(function (rk) {
      if (rk.split('|')[0] === bid && realObj[rk] && realObj[rk].tx != null) {
        realLinkedIds[String(realObj[rk].tx)] = true;
      }
    });
  };
  if (typeof ALL !== 'undefined' && ALL && ALL.data) {
    Object.keys(ALL.data).forEach(function (yk) {
      scanReal(ALL.data[yk] && ALL.data[yk].real);
    });
  } else if (typeof S !== 'undefined' && S) {
    scanReal(S.real);
  }
  var cleanNm = rkCleanBrandDisplayName(billItem);
  var nextCat = billItem.cat || 'Tagihan rutin';
  var nextMode = billItem.brandMode === 'category' ? 'category' : 'auto';
  var nextDom = typeof cleanBrandDomain === 'function' ? cleanBrandDomain(billItem.brandOnlineDomain) : rkNormBrandDomain(billItem.brandOnlineDomain);
  var updatedCount = 0;
  P.tx.forEach(function (tx) {
    if (!tx || tx.debt) return;
    var matchedId = tx.billItemId != null ? String(tx.billItemId) : '';
    var schedKey = String(tx.scheduleKey || '');
    var isLinked = matchedId === bid || (schedKey && schedKey.split('|')[0] === bid) || (tx.id != null && !!realLinkedIds[String(tx.id)]);
    if (!isLinked) return;
    tx.cat = nextCat;
    if (cleanNm) tx.note = cleanNm;
    tx.brandMode = nextMode;
    tx.brandOnlineDomain = nextDom;
    updatedCount++;
  });
  if (updatedCount && typeof save === 'function') save();
  return updatedCount;
}

var RK_BRANDS = {
  cacheKey: BRAND_CACHE_KEY,
  onlineCount: BRAND_ONLINE_DOMAINS.length,
  onlineBrands: BRAND_ONLINE_DOMAINS,
  softCatMeta: APK_SOFT_CAT_META,
  softCatLogo: apkSoftCatLogo,
  stripDomain: rkStripBrandDomain,
  cleanDisplayName: rkCleanBrandDisplayName,
  resolve: rkResolveItemBrand,
  iconHtml: rkBrandIconHtml,
  previewStripHtml: rkBrandPreviewStripHtml,
  imgLoad: rkBrandImgLoad,
  imgErr: rkBrandImgErr,
  syncPaidTxsForBillItem: rkSyncPaidTxsForBillItem,
  saveCache: rkSaveBrandOnlineCache,
  getCache: rkGetBrandOnlineCache,
  clearCache: rkClearBrandOnlineCache,
  mapCat: rkMapBrandCatToAllowed
};

if (typeof window !== 'undefined') {
  window.APK_SOFT_CAT_META = APK_SOFT_CAT_META;
  window.apkSoftCatLogo = apkSoftCatLogo;
  window.rkSoftCatLogo = rkSoftCatLogo;
  window.BRAND_CACHE_KEY = BRAND_CACHE_KEY;
  window.BRAND_ONLINE_DOMAINS = BRAND_ONLINE_DOMAINS;
  window.rkStripBrandDomain = rkStripBrandDomain;
  window.rkCleanBrandDisplayName = rkCleanBrandDisplayName;
  window.rkResolveItemBrand = rkResolveItemBrand;
  window.rkBrandIconHtml = rkBrandIconHtml;
  window.rkBrandPreviewStripHtml = rkBrandPreviewStripHtml;
  window.rkBrandImgLoad = rkBrandImgLoad;
  window.rkBrandImgErr = rkBrandImgErr;
  window.rkSyncPaidTxsForBillItem = rkSyncPaidTxsForBillItem;
  window.rkSaveBrandOnlineCache = rkSaveBrandOnlineCache;
  window.rkGetBrandOnlineCache = rkGetBrandOnlineCache;
  window.rkClearBrandOnlineCache = rkClearBrandOnlineCache;
  window.rkMapBrandCatToAllowed = rkMapBrandCatToAllowed;
  window.RK_BRANDS = RK_BRANDS;
}
