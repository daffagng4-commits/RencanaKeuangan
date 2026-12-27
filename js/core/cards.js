/**
 * Katalog kartu debit & dompet tunai Indonesia + engine atomik Pindah Saldo (produksi sv:4).
 * Sumber data kanonik: ALL.data[year].cards & P.tx[] (tanpa side-store prototipe).
 */

function rkMkCatalogBank(id, name, short, mark, group, callCenter, tiers) {
  return {
    id: id,
    name: name,
    short: short,
    mark: mark,
    group: group,
    callCenter: callCenter,
    tiers: tiers.map(function (t) {
      var grad = 'linear-gradient(135deg, ' + t[3] + ' 0%, ' + t[4] + ' 100%)';
      var isVirt = /virtual|e-card|digital/i.test(t[1]);
      return {
        id: t[0],
        name: t[1],
        net: t[2],
        bg: grad,
        backBg: grad,
        solid: t[3],
        isLight: !!t[5],
        motif: t[6] || 'wave',
        art: t[7] || '',
        expDefault: isVirt ? 'Khusus online' : '12/30',
        virt: isVirt
      };
    })
  };
}

var ID_DEBIT_CATALOG = [
  rkMkCatalogBank('tunai', "Tunai (Dompet)", "Tunai", "TUNAI", "Kas Fisik & Tunai", "Uang Fisik / Dompet", [
    ['tunai-dompet', "Dompet Tunai", 'TUNAI', '#B45309', '#78350F', false, 'wave']
  ]),
  rkMkCatalogBank('mandiri', "Bank Mandiri", "Mandiri", "M", "Himbara & BUMN", "Mandiri Call 14000", [
    ['mandiri-visa-silver', "Mandiri Debit Silver GPN", 'GPN', '#666F6C', '#606A6E', false, 'ribbon', 'assets/cards/mandiri-visa-silver.webp'],
    ['mandiri-visa-gold', "Mandiri Debit VISA Gold", 'VISA', '#755429', '#513B20', false, 'ribbon', 'assets/cards/mandiri-visa-gold.webp'],
    ['mandiri-visa-platinum', "Mandiri Debit VISA Platinum", 'VISA', '#635B49', '#2D2A25', false, 'ribbon', 'assets/cards/mandiri-visa-platinum.webp'],
    ['mandiri-gpn-silver', "Mandiri Debit Silver GPN Jaipong 2026", 'GPN', '#797A7C', '#545556', false, 'wave', 'assets/cards/mandiri-gpn-silver.webp'],
    ['mandiri-gpn-gold', "Mandiri Debit GPN Gold", 'GPN', '#A07728', '#907134', false, 'wave', 'assets/cards/mandiri-gpn-gold.webp'],
    ['mandiri-gpn-platinum', "Mandiri Debit GPN Platinum", 'GPN', '#302620', '#393336', false, 'wave', 'assets/cards/mandiri-gpn-platinum.webp'],
    ['mandiri-bisnis-visa', "Mandiri Debit Platinum Bisnis Visa 2026", 'VISA', '#666B6F', '#4D4E4C', false, 'crest', 'assets/cards/mandiri-bisnis-visa.webp'],
    ['mandiri-gpn-saman', "Mandiri Debit Platinum GPN Saman 2026", 'GPN', '#483535', '#3A2F2E', false, 'crest', 'assets/cards/mandiri-gpn-saman.webp'],
    ['mandiri-prioritas', "Mandiri Debit Prioritas Visa", 'VISA', '#0B1D3A', '#040B1A', false, 'crest'],
    ['mandiri-private', "Mandiri Debit Private Visa", 'VISA', '#111827', '#030712', false, 'crest'],
    ['mandiri-virtual-visa', "Mandiri Livin' Virtual Debit Visa", 'VISA', '#8E8C8B', '#5B5958', false, 'rings', 'assets/cards/mandiri-virtual-visa.webp']
  ]),
  rkMkCatalogBank('bri', "Bank Rakyat Indonesia (BRI)", "BRI", "BRI", "Himbara & BUMN", "Contact BRI 1500017", [
    ['bri-britama-silver', "BritAma Classic / Silver Mastercard", 'MASTERCARD', '#414143', '#3B302F', false, 'wave', 'assets/cards/bri-britama-silver.webp'],
    ['bri-britama-gold', "BritAma Gold Mastercard", 'MASTERCARD', '#E6C746', '#AE891A', true, 'wave', 'assets/cards/bri-britama-gold.webp'],
    ['bri-britama-black', "BritAma Black / Platinum Mastercard", 'MASTERCARD', '#363334', '#352826', false, 'grid', 'assets/cards/bri-britama-black.webp'],
    ['bri-britama-x', "BritAma X Debit GPN", 'GPN', '#463C2E', '#513316', false, 'ribbon', 'assets/cards/bri-britama-x.webp'],
    ['bri-britama-bisnis', "Debit BritAma Bisnis Mastercard", 'MASTERCARD', '#283C6F', '#27254B', false, 'crest', 'assets/cards/bri-britama-bisnis.webp'],
    ['bri-simpedes-gpn', "Simpedes Debit GPN", 'GPN', '#64878D', '#275487', false, 'rings', 'assets/cards/bri-simpedes-gpn.webp'],
    ['bri-prioritas', "BRI Prioritas World Debit Mastercard", 'MASTERCARD', '#36352E', '#312521', false, 'crest', 'assets/cards/bri-prioritas.webp'],
    ['bri-private', "BRI Private Debit", 'MASTERCARD', '#0F172A', '#020617', false, 'crest']
  ]),
  rkMkCatalogBank('bni', "Bank Negara Indonesia (BNI)", "BNI", "BNI", "Himbara & BUMN", "BNI Call 1500046", [
    ['bni-silver', "BNI Debit Silver Mastercard", 'MASTERCARD', '#807970', '#6B554A', false, 'lattice', 'assets/cards/bni-silver.webp'],
    ['bni-gold', "BNI Debit Gold Mastercard", 'MASTERCARD', '#D08F32', '#9F6324', false, 'lattice', 'assets/cards/bni-gold.webp'],
    ['bni-platinum', "BNI Debit Platinum Mastercard", 'MASTERCARD', '#2D2D2B', '#1E1512', false, 'lattice', 'assets/cards/bni-platinum.webp'],
    ['bni-mc-regular', "BNI Debit Mastercard", 'MASTERCARD', '#353434', '#261B1A', false, 'lattice', 'assets/cards/bni-mc-regular.webp'],
    ['bni-multicurrency', "BNI Debit Multicurrency Mastercard", 'MASTERCARD', '#345A63', '#185B6F', false, 'wave', 'assets/cards/bni-multicurrency.webp'],
    ['bni-gpn-silver', "BNI Debit GPN", 'GPN', '#E66629', '#A46948', false, 'wave', 'assets/cards/bni-gpn-silver.webp'],
    ['bni-gpn-hijau', "BNI Debit GPN Hijau", 'GPN', '#376E5A', '#1D413B', false, 'wave', 'assets/cards/bni-gpn-hijau.webp'],
    ['bni-gpn-gold', "BNI Debit GPN Gold", 'GPN', '#C27416', '#7A3D08', false, 'wave'],
    ['bni-gpn-platinum', "BNI Debit GPN Platinum", 'GPN', '#1E293B', '#090D16', false, 'wave'],
    ['bni-taplus-muda', "BNI Taplus Muda Debit", 'MASTERCARD', '#A07963', '#794C30', false, 'ribbon', 'assets/cards/bni-taplus-muda.webp'],
    ['bni-emerald', "BNI Emerald World Debit", 'MASTERCARD', '#5C656E', '#2F292A', false, 'lattice', 'assets/cards/bni-emerald.webp'],
    ['bni-private', "BNI Private World Elite Debit", 'MASTERCARD', '#2B4158', '#0F283C', false, 'crest', 'assets/cards/bni-private.webp'],
    ['bni-wondr', "wondr by BNI Digital", 'MASTERCARD', '#F2F7F3', '#B4BCBD', true, 'rings', 'assets/cards/bni-wondr.webp'],
    ['bni-virtual', "BNI Virtual Debit Mastercard", 'MASTERCARD', '#0D8A99', '#004E59', false, 'rings']
  ]),
  rkMkCatalogBank('btn', "Bank Tabungan Negara (BTN)", "BTN", "BTN", "Himbara & BUMN", "BTN Call 1500286", [
    ['btn-silver', "BTN Debit Visa Silver", 'VISA', '#E1E2E8', '#B4847E', true, 'ribbon', 'assets/cards/btn-silver.webp'],
    ['btn-gold', "BTN Debit Visa Gold", 'VISA', '#E5B735', '#B2700C', false, 'ribbon', 'assets/cards/btn-gold.webp'],
    ['btn-platinum', "BTN Debit Visa Platinum", 'VISA', '#333B42', '#0B597A', false, 'grid', 'assets/cards/btn-platinum.webp'],
    ['btn-gpn', "BTN Debit GPN", 'GPN', '#DBCACD', '#9A838A', true, 'wave', 'assets/cards/btn-gpn.webp'],
    ['btn-bisnis', "BTN Debit Bisnis Visa", 'VISA', '#9A9C6B', '#55673D', false, 'crest', 'assets/cards/btn-bisnis.webp'],
    ['btn-prioritas', "BTN Debit Prioritas Visa", 'VISA', '#352D21', '#231C18', false, 'crest', 'assets/cards/btn-prioritas.webp'],
    ['btn-bale', "bal\u00e9 by BTN Digital", 'VISA', '#F1F1F8', '#B4B8BE', true, 'rings', 'assets/cards/btn-bale.webp'],
    ['btn-prospera', "BTN Prospera Debit Visa", 'VISA', '#155E75', '#082F49', false, 'crest']
  ]),
  rkMkCatalogBank('bsi', "Bank Syariah Indonesia (BSI)", "BSI", "BSI", "Himbara & BUMN", "BSI Call 14040", [
    ['bsi-gpn-silver', "BSI Debit GPN Silver", 'GPN', '#F7F3EC', '#BE904C', true, 'lattice', 'assets/cards/bsi-gpn-silver.webp'],
    ['bsi-gpn-gold', "BSI Debit GPN Gold", 'GPN', '#F2A635', '#C0965B', true, 'lattice', 'assets/cards/bsi-gpn-gold.webp'],
    ['bsi-gpn-platinum', "BSI Debit GPN Platinum", 'GPN', '#64625F', '#707173', false, 'lattice', 'assets/cards/bsi-gpn-platinum.webp'],
    ['bsi-visa-silver', "BSI Debit Visa Silver", 'VISA', '#F6F2EC', '#BC8C43', true, 'wave', 'assets/cards/bsi-visa-silver.webp'],
    ['bsi-visa-gold', "BSI Debit Visa Gold", 'VISA', '#F1A534', '#C0975A', true, 'wave', 'assets/cards/bsi-visa-gold.webp'],
    ['bsi-visa-platinum', "BSI Debit Visa Platinum", 'VISA', '#64625F', '#6F7274', false, 'crest', 'assets/cards/bsi-visa-platinum.webp'],
    ['bsi-prioritas', "BSI Prioritas Debit Visa", 'VISA', '#24221D', '#181818', false, 'crest', 'assets/cards/bsi-prioritas.webp'],
    ['bsi-mabrur', "BSI Debit Mabrur / Haji", 'VISA', '#295174', '#253648', false, 'lattice', 'assets/cards/bsi-mabrur.webp']
  ]),
  rkMkCatalogBank('mantap', "Bank Mandiri Taspen", "Mantap", "MT", "Himbara & BUMN", "Mantap Call 14024", [
    ['mantap-gpn', "Debit GPN siMantap", 'GPN', '#A78B56', '#715C37', false, 'wave', 'assets/cards/mantap-gpn.webp']
  ]),
  rkMkCatalogBank('bca', "Bank Central Asia (BCA)", "BCA", "BCA", "Bank Swasta Utama", "Halo BCA 1500888", [
    ['bca-gpn-blue', "Paspor BCA Blue GPN", 'GPN', '#39A0D9', '#3989AC', false, 'wave', 'assets/cards/bca-gpn-blue.webp'],
    ['bca-gpn-gold', "Paspor BCA Gold GPN", 'GPN', '#C29D4B', '#9E8141', false, 'wave', 'assets/cards/bca-gpn-gold.webp'],
    ['bca-gpn-platinum', "Paspor BCA Platinum GPN", 'GPN', '#494949', '#3D3B3B', false, 'wave', 'assets/cards/bca-gpn-platinum.webp'],
    ['bca-mc-blue', "Paspor BCA Blue Mastercard", 'MASTERCARD', '#46A5D9', '#4489AB', false, 'ribbon', 'assets/cards/bca-mc-blue.webp'],
    ['bca-mc-gold', "Paspor BCA Gold Mastercard", 'MASTERCARD', '#B39648', '#977B3E', false, 'ribbon', 'assets/cards/bca-mc-gold.webp'],
    ['bca-mc-platinum', "Paspor BCA Platinum Mastercard", 'MASTERCARD', '#575D5F', '#4C4A4B', false, 'ribbon', 'assets/cards/bca-mc-platinum.webp'],
    ['bca-xpresi', "Tahapan Xpresi Mastercard", 'MASTERCARD', '#384195', '#70768B', false, 'rings', 'assets/cards/bca-xpresi.webp'],
    ['bca-xpresi-2', "Tahapan Xpresi Mastercard (Gelap)", 'MASTERCARD', '#168ECA', '#0A4168', false, 'rings', 'assets/cards/bca-xpresi-2.webp'],
    ['bca-xpresi-3', "Tahapan Xpresi Mastercard (Doraemon)", 'MASTERCARD', '#A4CFE6', '#87919B', true, 'rings', 'assets/cards/bca-xpresi-3.webp'],
    ['bca-prioritas', "BCA Prioritas Platinum Mastercard", 'MASTERCARD', '#242525', '#2E2016', false, 'crest', 'assets/cards/bca-prioritas.webp'],
    ['bca-solitaire', "BCA Solitaire World Debit", 'MASTERCARD', '#213F6D', '#152346', false, 'crest', 'assets/cards/bca-solitaire.webp'],
    ['bca-tabunganku', "BCA TabunganKu", 'GPN', '#F3E5CD', '#B7A992', true, 'lattice', 'assets/cards/bca-tabunganku.webp'],
    ['bca-simpel', "BCA Tahaka / SimPel GPN", 'GPN', '#E0F2FE', '#BAE6FD', true, 'rings']
  ]),
  rkMkCatalogBank('bcasyariah', "BCA Syariah", "BCA Syariah", "BS", "Bank Swasta Utama", "Halo BCA Syariah 1500888", [
    ['bcasyariah-gpn', "BCA Syariah Debit GPN Batik", 'GPN', '#494230', '#403E39', false, 'lattice', 'assets/cards/bcasyariah-gpn.webp']
  ]),
  rkMkCatalogBank('cimb', "Bank CIMB Niaga", "CIMB", "CN", "Bank Swasta Utama", "CIMB Niaga 14041", [
    ['cimb-xtra', "CIMB Niaga Debit Mastercard", 'MASTERCARD', '#DE433B', '#941D17', false, 'ribbon', 'assets/cards/cimb-xtra.webp'],
    ['cimb-octo', "OCTO Debit Mastercard", 'MASTERCARD', '#D1252C', '#9F1E1D', false, 'rings', 'assets/cards/cimb-octo.webp'],
    ['cimb-octo-ib', "OCTO Savers iB Debit", 'MASTERCARD', '#DA4946', '#A52124', false, 'rings', 'assets/cards/cimb-octo-ib.webp'],
    ['cimb-gpn', "CIMB Niaga Debit GPN", 'GPN', '#991B1B', '#450A0A', false, 'wave'],
    ['cimb-preferred', "CIMB Preferred World Debit", 'MASTERCARD', '#792928', '#560B0B', false, 'crest', 'assets/cards/cimb-preferred.webp'],
    ['cimb-private', "CIMB Private Banking World Debit", 'MASTERCARD', '#4C4B49', '#373333', false, 'crest', 'assets/cards/cimb-private.webp'],
    ['cimb-syariah', "CIMB Niaga Syariah Debit GPN", 'GPN', '#ECAB9F', '#AE8584', true, 'lattice', 'assets/cards/cimb-syariah.webp']
  ]),
  rkMkCatalogBank('permata', "Permata Bank", "Permata", "PB", "Bank Swasta Utama", "PermataTel 1500111", [
    ['permata-me', "PermataME Visa Debit Plus", 'VISA', '#368F7A', '#057558', false, 'rings', 'assets/cards/permata-me.webp'],
    ['permata-plus', "Permata Personal Visa Debit Plus", 'VISA', '#1D5A30', '#104C16', false, 'ribbon', 'assets/cards/permata-plus.webp'],
    ['permata-gpn', "Permata Debit GPN", 'GPN', '#26945B', '#106334', false, 'wave', 'assets/cards/permata-gpn.webp'],
    ['permata-preferred', "Permata Preferred Visa Debit Plus", 'VISA', '#851D1D', '#7A080B', false, 'crest', 'assets/cards/permata-preferred.webp'],
    ['permata-priority', "Permata Priority Visa Platinum", 'VISA', '#443727', '#3C2B13', false, 'crest', 'assets/cards/permata-priority.webp'],
    ['permata-private', "Permata Private Visa Debit", 'VISA', '#1E3F61', '#06284A', false, 'crest', 'assets/cards/permata-private.webp'],
    ['permata-syariah', "Permata Syariah Visa Debit", 'VISA', '#6E6F43', '#446E35', false, 'lattice', 'assets/cards/permata-syariah.webp']
  ]),
  rkMkCatalogBank('danamon', "Bank Danamon", "Danamon", "DN", "Bank Swasta Utama", "Hello Danamon 1500090", [
    ['danamon-mc', "Danamon Debit Mastercard", 'MASTERCARD', '#F68F25', '#BD600A', false, 'ribbon', 'assets/cards/danamon-mc.webp'],
    ['danamon-gpn', "Danamon Debit GPN", 'GPN', '#E07751', '#B04B32', false, 'wave', 'assets/cards/danamon-gpn.webp'],
    ['danamon-optimal', "Danamon Optimal Debit", 'MASTERCARD', '#2F6F50', '#0F4B36', false, 'wave', 'assets/cards/danamon-optimal.webp'],
    ['danamon-privilege', "Danamon Privilege Debit Mastercard", 'MASTERCARD', '#32302A', '#252020', false, 'crest', 'assets/cards/danamon-privilege.webp'],
    ['danamon-syariah', "Danamon Syariah Debit", 'GPN', '#047857', '#B91C1C', false, 'lattice']
  ]),
  rkMkCatalogBank('ocbc', "Bank OCBC Indonesia", "OCBC", "OC", "Bank Swasta Utama", "Tanya OCBC 1500999", [
    ['ocbc-nyala', "OCBC Nyala Global Debit", 'MASTERCARD', '#CF3D3B', '#961011', false, 'wave', 'assets/cards/ocbc-nyala.webp'],
    ['ocbc-mc', "OCBC Debit Mastercard", 'MASTERCARD', '#BB272F', '#960A0E', false, 'ribbon', 'assets/cards/ocbc-mc.webp'],
    ['ocbc-gpn', "OCBC Debit GPN", 'GPN', '#B42C32', '#8A0A0F', false, 'ribbon', 'assets/cards/ocbc-gpn.webp'],
    ['ocbc-premier', "OCBC Premier Banking Global Debit", 'MASTERCARD', '#353328', '#292526', false, 'crest', 'assets/cards/ocbc-premier.webp'],
    ['ocbc-private', "OCBC Private Banking Debit", 'MASTERCARD', '#111827', '#030712', false, 'crest'],
    ['ocbc-syariah', "OCBC Syariah Debit iB", 'MASTERCARD', '#FFF1F2', '#FFE4E6', true, 'lattice']
  ]),
  rkMkCatalogBank('maybank', "Maybank Indonesia", "Maybank", "MB", "Bank Swasta Utama", "Maybank Call 1500611", [
    ['maybank-mc', "Maybank Debit Mastercard", 'MASTERCARD', '#D7D6CE', '#A0968F', true, 'ribbon', 'assets/cards/maybank-mc.webp'],
    ['maybank-gpn', "Maybank Debit GPN", 'GPN', '#55592E', '#12272B', false, 'wave', 'assets/cards/maybank-gpn.webp'],
    ['maybank-gold', "Maybank Debit Gold Mastercard", 'MASTERCARD', '#B2942B', '#8E6F2A', false, 'wave', 'assets/cards/maybank-gold.webp'],
    ['maybank-silver', "Maybank Debit Silver Mastercard", 'MASTERCARD', '#9C956E', '#787274', false, 'wave', 'assets/cards/maybank-silver.webp'],
    ['maybank-premier', "Maybank Premier Wealth Debit", 'MASTERCARD', '#1F2937', '#090D16', false, 'crest'],
    ['maybank-syariah', "Maybank Syariah Debit Mastercard", 'MASTERCARD', '#065F46', '#04382A', false, 'lattice']
  ]),
  rkMkCatalogBank('mega', "Bank Mega", "Mega", "MG", "Bank Swasta Utama", "Mega Call 08041500010", [
    ['mega-gold', "Bank Mega Debit Gold Visa", 'VISA', '#DFB046', '#AB8735', true, 'wave', 'assets/cards/mega-gold.webp'],
    ['mega-platinum', "Bank Mega Debit Platinum Visa", 'VISA', '#989797', '#767575', false, 'ribbon', 'assets/cards/mega-platinum.webp'],
    ['mega-silver', "Mega Pass Silver Visa", 'VISA', '#004C97', '#002E5C', false, 'wave'],
    ['mega-gpn', "Mega Pass GPN", 'GPN', '#0369A1', '#075985', false, 'grid'],
    ['mega-first', "MegaFirst Infinite Debit Visa", 'VISA', '#18181B', '#09090B', false, 'crest']
  ]),
  rkMkCatalogBank('megasyariah', "Bank Mega Syariah", "Mega Syariah", "MS", "Bank Swasta Utama", "Mega Syariah Call (021) 29852222", [
    ['megasyariah-gpn', "Bank Mega Syariah Debit GPN", 'GPN', '#CEA637', '#987728', false, 'lattice', 'assets/cards/megasyariah-gpn.webp']
  ]),
  rkMkCatalogBank('panin', "Panin Bank", "Panin", "PN", "Bank Swasta Utama", "Call Panin 1500678", [
    ['panin-silver', "DebitPanin GPN", 'GPN', '#2F79B3', '#24567F', false, 'ribbon', 'assets/cards/panin-silver.webp'],
    ['panin-gold', "DebitPanin Mastercard", 'MASTERCARD', '#244276', '#152D5C', false, 'wave', 'assets/cards/panin-gold.webp'],
    ['panin-platinum', "Panin Debit Platinum Mastercard", 'MASTERCARD', '#18181B', '#09090B', false, 'crest']
  ]),
  rkMkCatalogBank('paninsyariah', "Panin Dubai Syariah Bank", "Panin Syariah", "PS", "Bank Swasta Utama", "Call Center (021) 6313700", [
    ['paninsyariah-gpn', "Panin Dubai Syariah Debit GPN", 'GPN', '#DBDCD9', '#9EA0A3', true, 'lattice', 'assets/cards/paninsyariah-gpn.webp']
  ]),
  rkMkCatalogBank('sinarmas', "Bank Sinarmas", "Sinarmas", "SM", "Bank Swasta Utama", "Sinarmas Care 1500153", [
    ['sinarmas-gpn', "Bank Sinarmas GPN Debit", 'GPN', '#A62727', '#740E13', false, 'wave', 'assets/cards/sinarmas-gpn.webp'],
    ['sinarmas-gold', "Bank Sinarmas Visa Contactless Debit", 'VISA', '#8C2C36', '#5B0717', false, 'ribbon', 'assets/cards/sinarmas-visa.webp'],
    ['sinarmas-platinum', "Sinarmas Platinum / Prioritas", 'VISA', '#27272A', '#09090B', false, 'crest']
  ]),
  rkMkCatalogBank('muamalat', "Bank Muamalat", "Muamalat", "MM", "Bank Swasta Utama", "SalaMuamalat 1500016", [
    ['muamalat-gold', "Shar-E Debit Visa", 'VISA', '#5E86AB', '#475B6D', false, 'lattice', 'assets/cards/muamalat-visa.webp'],
    ['muamalat-classic', "Shar-E Debit GPN Classic", 'GPN', '#581C87', '#3B0764', false, 'lattice'],
    ['muamalat-prioritas', "Muamalat Prioritas Debit Visa", 'VISA', '#2E1065', '#0F0524', false, 'crest']
  ]),
  rkMkCatalogBank('uob', "UOB Indonesia", "UOB", "UOB", "Bank Swasta Utama", "UOB Call 14008", [
    ['uob-one', "UOB Debit Regular Visa", 'VISA', '#11457B', '#0B365D', false, 'wave', 'assets/cards/uob-one.webp'],
    ['uob-gpn', "UOB Debit GPN", 'GPN', '#306191', '#27648B', false, 'grid', 'assets/cards/uob-gpn.webp'],
    ['uob-tmrw', "UOB TMRW Debit GPN", 'GPN', '#DE9846', '#8D5756', false, 'rings', 'assets/cards/uob-tmrw.webp'],
    ['uob-privilege', "UOB Privilege Banking Visa Debit", 'VISA', '#9F675A', '#6C4843', false, 'crest', 'assets/cards/uob-privilege.webp'],
    ['uob-wealth', "UOB Wealth Banking Visa Debit", 'VISA', '#4E392B', '#38261D', false, 'crest', 'assets/cards/uob-wealth.webp']
  ]),
  rkMkCatalogBank('dbs', "DBS Indonesia / digibank", "DBS", "DBS", "Bank Swasta Utama", "DBS Call 08041500327", [
    ['dbs-digibank', "digibank by DBS Debit Virtual", 'VISA', '#E5E4E4', '#B5B6B6', true, 'ribbon', 'assets/cards/dbs-digibank.webp'],
    ['dbs-gpn', "DBS Debit GPN", 'GPN', '#AA1417', '#790A0C', false, 'wave', 'assets/cards/dbs-gpn.webp'],
    ['dbs-treasures', "DBS Multi-Currency Visa Platinum", 'VISA', '#363431', '#21201E', false, 'crest', 'assets/cards/dbs-treasures.webp'],
    ['dbs-black', "DBS Black Debit Mastercard", 'MASTERCARD', '#38281D', '#25120B', false, 'crest', 'assets/cards/dbs-black.webp']
  ]),
  rkMkCatalogBank('hsbc', "HSBC Indonesia", "HSBC", "HS", "Bank Swasta Utama", "HSBC Call 1500700", [
    ['hsbc-premier', "HSBC Premier World Debit Mastercard", 'MASTERCARD', '#362B4D', '#26222A', false, 'crest', 'assets/cards/hsbc-premier.webp'],
    ['hsbc-advance', "HSBC Advance Debit Visa", 'VISA', '#1E293B', '#991B1B', false, 'ribbon'],
    ['hsbc-gpn', "HSBC Debit GPN", 'GPN', '#B91C1C', '#450A0A', false, 'grid']
  ]),
  rkMkCatalogBank('hana', "KEB Hana Bank Indonesia", "Hana Bank", "HN", "Bank Swasta Utama", "Call Hana 1500021", [
    ['hana-visa', "Hana Bank Visa Debit", 'VISA', '#1D9579', '#0E725A', false, 'wave', 'assets/cards/hana-visa.webp']
  ]),
  rkMkCatalogBank('kbbank', "KB Bank (Bukopin)", "KB Bank", "KB", "Bank Swasta Utama", "Halo KB Bank 14005", [
    ['kb-gpn', "KB Bank GPN Debit", 'GPN', '#6D92BB', '#577492', false, 'wave', 'assets/cards/kb-gpn.webp'],
    ['kb-mc', "KB Bank Mastercard Debit", 'MASTERCARD', '#F6C044', '#B58E38', true, 'ribbon', 'assets/cards/kb-mc.webp']
  ]),
  rkMkCatalogBank('mayapada', "Bank Mayapada", "Mayapada", "MYP", "Bank Swasta Utama", "myCALL 1500029", [
    ['mayapada-gold', "myCARD Gold GPN", 'GPN', '#BC9536', '#8C6E1C', false, 'wave', 'assets/cards/mayapada-gold.webp'],
    ['mayapada-platinum', "myCARD Platinum GPN", 'GPN', '#584F40', '#262120', false, 'crest', 'assets/cards/mayapada-platinum.webp']
  ]),
  rkMkCatalogBank('mas', "Bank Multiarta Sentosa (MAS)", "Bank MAS", "MAS", "Bank Swasta Utama", "Call Center 1500011", [
    ['mas-gpn', "bebas Debit GPN", 'GPN', '#E52B2F', '#A71418', false, 'wave', 'assets/cards/mas-gpn.webp']
  ]),
  rkMkCatalogBank('nobu', "Bank Nationalnobu (Nobu)", "Nobu Bank", "NB", "Bank Swasta Utama", "Nobu Call 1500278", [
    ['nobu-mc', "Nobu Debit Mastercard", 'MASTERCARD', '#4F5090', '#453D69', false, 'wave', 'assets/cards/nobu-mc.webp']
  ]),
  rkMkCatalogBank('stanchart', "Standard Chartered", "StanChart", "SC", "Bank Swasta Utama", "StanChart 021-57999988", [
    ['stanchart-visa', "Standard Chartered Visa Debit", 'VISA', '#0072AA', '#003F61', false, 'wave'],
    ['stanchart-gpn', "Standard Chartered Debit GPN", 'GPN', '#047857', '#005689', false, 'wave'],
    ['stanchart-priority', "Priority Banking World Debit", 'MASTERCARD', '#0B3B3C', '#041C1E', false, 'crest']
  ]),
  rkMkCatalogBank('jago', "Bank Jago", "Jago", "Jg", "Bank Digital", "Tanya Jago 1500746", [
    ['jago-visa-fisik', "Jago Pro Digital Visa Debit", 'VISA', '#383638', '#282326', false, 'rings', 'assets/cards/jago-visa-fisik.webp'],
    ['jago-visa-digital', "Bank Jago Debit Visa (Kuning)", 'VISA', '#AE7807', '#916406', false, 'rings', 'assets/cards/jago-visa-digital.webp'],
    ['jago-syariah', "Jago Syariah Visa Debit", 'VISA', '#6535D0', '#5631A7', false, 'lattice', 'assets/cards/jago-syariah.webp']
  ]),
  rkMkCatalogBank('blu', "blu by BCA Digital", "blu", "blu", "Bank Digital", "haloblu 1500668", [
    ['blu-debit', "bluDebit Card Mastercard", 'MASTERCARD', '#093642', '#163F49', false, 'rings', 'assets/cards/blu-debit.webp'],
    ['blu-platinum', "blu Platinum Debit Mastercard", 'MASTERCARD', '#295D6A', '#1E505D', false, 'wave', 'assets/cards/blu-platinum.webp'],
    ['blu-garuda', "Garuda x bluDebit Card", 'MASTERCARD', '#1F3244', '#222833', false, 'crest', 'assets/cards/blu-garuda.webp'],
    ['blu-virtual', "bluVirtual Card Mastercard", 'MASTERCARD', '#38BDF8', '#0284C7', false, 'wave']
  ]),
  rkMkCatalogBank('jenius', "Jenius (Bank SMBC Indonesia)", "Jenius", "Jn", "Bank Digital", "SMBCI Care 1500365", [
    ['jenius-mcard', "Jenius m-Card Visa (Putih)", 'VISA', '#F5F7FB', '#B6B7BB', true, 'grid', 'assets/cards/jenius-mcard.webp'],
    ['jenius-gpn', "Jenius Debit GPN (Biru)", 'GPN', '#16B2E4', '#0E92B4', false, 'wave', 'assets/cards/jenius-gpn.webp'],
    ['jenius-ecard', "Jenius Debit Visa Orange", 'VISA', '#FB7A17', '#BE6311', false, 'rings', 'assets/cards/jenius-ecard.webp'],
    ['jenius-xcard', "Jenius Debit Visa Green (x-Card)", 'VISA', '#67BA3E', '#4F8D31', false, 'wave', 'assets/cards/jenius-xcard.webp'],
    ['jenius-yellow', "Jenius Debit Visa Yellow", 'VISA', '#F3B41F', '#BD8F1B', true, 'wave', 'assets/cards/jenius-yellow.webp']
  ]),
  rkMkCatalogBank('seabank', "SeaBank Indonesia", "SeaBank", "SB", "Bank Digital", "SeaBank CS 1500130", [
    ['seabank-virtual', "SeaBank Debit", 'MASTERCARD', '#F56D17', '#BD5914', false, 'wave', 'assets/cards/seabank-virtual.webp'],
    ['seabank-fisik', "SeaBank Debit GPN Fisik", 'GPN', '#F97316', '#C2410C', false, 'ribbon']
  ]),
  rkMkCatalogBank('saqu', "Bank Saqu (Bank Jasa Jakarta)", "Saqu", "SQ", "Bank Digital", "Contact Saqu 1500388", [
    ['saqu-visa', "Bank Saqu Debit GPN", 'GPN', '#574D9D', '#5F4374', false, 'rings', 'assets/cards/saqu-gpn.webp']
  ]),
  rkMkCatalogBank('superbank', "Superbank Indonesia", "Superbank", "SP", "Bank Digital", "Super Care 1500333", [
    ['superbank-virtual', "Superbank Debit Digital", 'VISA', '#101C16', '#08100C', false, 'rings', 'assets/cards/superbank-virtual.webp']
  ]),
  rkMkCatalogBank('krom', "Krom Bank Indonesia", "Krom", "KR", "Bank Digital", "Krom Support 021-50996920", [
    ['krom-virtual', "Krom Debit Visa", 'VISA', '#7D51E0', '#4E2CAD', false, 'grid', 'assets/cards/krom-virtual.webp']
  ]),
  rkMkCatalogBank('allo', "Allo Bank Indonesia", "Allo", "AL", "Bank Digital", "Allo Care 08041104110", [
    ['allo-debit', "Allo Visa Virtual Debit", 'VISA', '#392A0A', '#4B3406', false, 'ribbon', 'assets/cards/allo-debit.webp']
  ]),
  rkMkCatalogBank('bnc', "Bank Neo Commerce (BNC)", "BNC", "NC", "Bank Digital", "Neo Call 1500190", [
    ['bnc-virtual', "Neobank Debit", 'GPN', '#F8C604', '#C19400', true, 'rings', 'assets/cards/bnc-neobank.webp']
  ]),
  rkMkCatalogBank('linebank', "LINE Bank by Hana Bank", "LINE Bank", "LN", "Bank Digital", "Call Hana 1500021", [
    ['line-cony-visa', "Debit Visa Cony Pink", 'VISA', '#F492A1', '#B96A77', true, 'rings', 'assets/cards/line-cony-visa.webp'],
    ['line-bt21-visa', "Debit Visa BT21 Ungu", 'VISA', '#8A62BE', '#79577E', false, 'rings', 'assets/cards/line-bt21-visa.webp'],
    ['line-brown-visa', "Debit Visa Brown Merah", 'VISA', '#DC2626', '#991B1B', false, 'rings'],
    ['line-sally-visa', "Debit Visa Sally Kuning", 'VISA', '#FDE047', '#FBBF24', true, 'rings'],
    ['line-brown-gpn', "Debit GPN Brown Biru", 'GPN', '#1D4ED8', '#1E3A8A', false, 'rings']
  ]),
  rkMkCatalogBank('aladin', "Bank Aladin Syariah", "Aladin", "AL", "Bank Digital", "Aladin Care (021) 85500947", [
    ['aladin-gpn', "Bank Aladin Syariah Debit GPN", 'GPN', '#EFF0FA', '#7D88A9', true, 'rings', 'assets/cards/aladin-gpn.webp']
  ]),
  rkMkCatalogBank('raya', "Bank Raya Indonesia", "Bank Raya", "RY", "Bank Digital", "Sapa Raya 1500494", [
    ['raya-gpn', "Bank Raya Debit GPN", 'GPN', '#456A94', '#17467D', false, 'wave', 'assets/cards/raya-gpn.webp']
  ]),
  rkMkCatalogBank('binadigital', "Bina Digital (Bank Ina)", "Bina Digital", "BD", "Bank Digital", "Call Bina 1500738", [
    ['binadigital-gpn', "Bina Digital Debit GPN", 'GPN', '#EC4247', '#B51920', false, 'wave', 'assets/cards/binadigital-gpn.webp']
  ]),
  rkMkCatalogBank('hibank', "hibank (BNI Group)", "hibank", "hi", "Bank Digital", "hi call 1500910", [
    ['hibank-debit', "hibank Debit GPN / Virtual", 'GPN', '#0D9488', '#115E59', false, 'wave']
  ]),
  rkMkCatalogBank('dki', "Bank DKI", "Bank DKI", "DKI", "BPD Utama", "JakOne Call 1500351", [
    ['dki-gold', "Bank DKI Debit GPN", 'GPN', '#A72F37', '#92161B', false, 'ribbon', 'assets/cards/dki-gpn.webp'],
    ['dki-silver', "Bank DKI Silver GPN", 'GPN', '#64748B', '#334155', false, 'wave'],
    ['dki-platinum', "Bank DKI Platinum GPN", 'GPN', '#1E293B', '#090D16', false, 'crest']
  ]),
  rkMkCatalogBank('bjb', "bank bjb", "bank bjb", "BJB", "BPD Utama", "bjb Call 14049", [
    ['bjb-silver', "bank bjb Silver Debit GPN", 'GPN', '#ACAAA2', '#6E6E6E', false, 'wave', 'assets/cards/bjb-silver.webp'],
    ['bjb-classic', "bank bjb Classic Debit GPN", 'GPN', '#1776AE', '#055186', false, 'wave', 'assets/cards/bjb-classic.webp'],
    ['bjb-gold', "bank bjb Gold Debit GPN", 'GPN', '#D2A82D', '#987A22', false, 'ribbon', 'assets/cards/bjb-gold.webp'],
    ['bjb-persib', "bank bjb Tandamata Persib Edition", 'GPN', '#457085', '#2D4258', false, 'crest', 'assets/cards/bjb-persib.webp'],
    ['bjb-platinum', "bjb Platinum Prioritas GPN", 'GPN', '#1E293B', '#0F172A', false, 'crest']
  ]),
  rkMkCatalogBank('bjbs', "bank bjb syariah", "bjb syariah", "BJBS", "BPD Utama", "SalaMaslahah 1500727", [
    ['bjbs-gpn', "bank bjb syariah Debit GPN", 'GPN', '#B62A22', '#871616', false, 'lattice', 'assets/cards/bjbs-gpn.webp']
  ]),
  rkMkCatalogBank('jateng', "Bank Jateng", "Jateng", "JTG", "BPD Utama", "Call Jateng 14066", [
    ['jateng-silver', "Bank Jateng BPD Card Silver GPN", 'GPN', '#909293', '#717376', false, 'wave', 'assets/cards/jateng-silver.webp'],
    ['jateng-gold', "Bank Jateng BPD Card Gold GPN", 'GPN', '#B47A2A', '#906527', false, 'lattice', 'assets/cards/jateng-gold.webp'],
    ['jateng-platinum', "Bank Jateng BPD Card Platinum GPN", 'GPN', '#484645', '#313132', false, 'crest', 'assets/cards/jateng-platinum.webp']
  ]),
  rkMkCatalogBank('jatim', "Bank Jatim", "Jatim", "JTM", "BPD Utama", "Info Jatim 14044", [
    ['jatim-silver', "Bank Jatim Debit GPN", 'GPN', '#A19F91', '#7D7C7B', false, 'wave', 'assets/cards/jatim-gpn.webp'],
    ['jatim-gold', "Bank Jatim Gold Simpeda GPN", 'GPN', '#CA8A04', '#854D0E', false, 'lattice'],
    ['jatim-prioritas', "Bank Jatim Prioritas GPN", 'GPN', '#18181B', '#09090B', false, 'crest']
  ]),
  rkMkCatalogBank('sumut', "Bank Sumut", "Sumut", "SMT", "BPD Utama", "Sumut Call 14002", [
    ['sumut-silver', "Bank Sumut Classic GPN", 'GPN', '#1D4ED8', '#1E3A8A', false, 'wave'],
    ['sumut-gold', "Bank Sumut Gold GPN", 'GPN', '#EA580C', '#1E3A8A', false, 'ribbon'],
    ['sumut-platinum', "Bank Sumut Platinum GPN", 'GPN', '#1E293B', '#090D16', false, 'crest']
  ]),
  rkMkCatalogBank('nagari', "Bank Nagari", "Nagari", "NGR", "BPD Utama", "Nagari Call 150234", [
    ['nagari-platinum', "Bank Nagari Debit GPN Platinum", 'GPN', '#3C3A36', '#484849', false, 'crest', 'assets/cards/nagari-platinum.webp'],
    ['nagari-silver', "Bank Nagari Silver GPN", 'GPN', '#047857', '#064E3B', false, 'wave'],
    ['nagari-gold', "Bank Nagari Gold GPN", 'GPN', '#B45309', '#064E3B', false, 'lattice']
  ]),
  rkMkCatalogBank('sulselbar', "Bank Sulselbar", "Sulselbar", "SSB", "BPD Utama", "Call Sulselbar 1500855", [
    ['sulselbar-platinum', "Bank Sulselbar Debit GPN Platinum", 'GPN', '#676E6F', '#4A5055', false, 'crest', 'assets/cards/sulselbar-platinum.webp'],
    ['sulselbar-silver', "Bank Sulselbar Silver GPN", 'GPN', '#0369A1', '#0C4A6E', false, 'wave'],
    ['sulselbar-gold', "Bank Sulselbar Gold GPN", 'GPN', '#CA8A04', '#0C4A6E', false, 'ribbon']
  ]),
  rkMkCatalogBank('bpdbali', "Bank BPD Bali", "BPD Bali", "BLI", "BPD Utama", "BPD Bali 1500844", [
    ['bpdbali-silver', "Bank BPD Bali Debit GPN", 'GPN', '#BDC1B7', '#939294', true, 'lattice', 'assets/cards/bpdbali-gpn.webp'],
    ['bpdbali-gold', "BPD Bali Gold GPN", 'GPN', '#D97706', '#78350F', false, 'lattice'],
    ['bpdbali-platinum', "BPD Bali Platinum GPN", 'GPN', '#1F2937', '#090E1A', false, 'crest']
  ]),
  rkMkCatalogBank('aceh', "Bank Aceh Syariah", "Bank Aceh", "ACH", "BPD Utama", "Contact Center 1500845", [
    ['aceh-seulanga-platinum', "Debit GPN Seulanga Platinum", 'GPN', '#222014', '#1A1814', false, 'lattice', 'assets/cards/aceh-seulanga-platinum.webp']
  ]),
  rkMkCatalogBank('banten', "Bank Banten", "Bank Banten", "BTN2", "BPD Utama", "Call Center 1500410", [
    ['banten-gpn', "Bank Banten Debit GPN", 'GPN', '#D04735', '#8D1C20', false, 'wave', 'assets/cards/banten-gpn.webp']
  ]),
  rkMkCatalogBank('bpddiy', "Bank BPD DIY", "BPD DIY", "DIY", "BPD Utama", "Contact Center 1500061", [
    ['bpddiy-gpn', "Bank BPD DIY Debit GPN", 'GPN', '#473B2D', '#221E1D', false, 'crest', 'assets/cards/bpddiy-gpn.webp']
  ]),
  rkMkCatalogBank('ntt', "Bank NTT", "Bank NTT", "NTT", "BPD Utama", "Call Center 14013", [
    ['ntt-gpn', "Bank NTT Debit GPN", 'GPN', '#75736C', '#626161', false, 'wave', 'assets/cards/ntt-gpn.webp']
  ]),
  rkMkCatalogBank('sumselbabel', "Bank Sumsel Babel", "Sumsel Babel", "SSB2", "BPD Utama", "Call Center 1500711", [
    ['sumselbabel-gpn', "Bank Sumsel Babel Debit GPN", 'GPN', '#27386E', '#112361', false, 'wave', 'assets/cards/sumselbabel-gpn.webp']
  ]),
  rkMkCatalogBank('ewallet', "E-Wallet Indonesia", "E-Wallet", "EW", "E-Wallet & Prabayar", "Layanan Dompet Digital", [
    ['ewallet-dana', "DANA Digital", 'GPN', '#238AD4', '#154E86', false, 'wave', 'assets/cards/ewallet-dana.webp'],
    ['ewallet-gopay', "GoPay Digital", 'GPN', '#19ADCD', '#14718B', false, 'wave', 'assets/cards/ewallet-gopay.webp'],
    ['ewallet-ovo', "OVO Digital", 'GPN', '#5A3391', '#382360', false, 'wave', 'assets/cards/ewallet-ovo.webp'],
    ['ewallet-shopeepay', "ShopeePay Digital", 'GPN', '#E6613D', '#A5462E', false, 'wave', 'assets/cards/ewallet-shopeepay.webp'],
    ['ewallet-linkaja', "LinkAja Digital", 'GPN', '#C8232B', '#7D171F', false, 'wave', 'assets/cards/ewallet-linkaja.webp']
  ])
];

function rkFindCardDesign(bankIdOrName, tierId) {
  var bQuery = String(bankIdOrName || '').toLowerCase();
  var tQuery = String(tierId || '').toLowerCase();
  var bank = null;
  if (bQuery) {
    bank = ID_DEBIT_CATALOG.filter(function (b) {
      return b.id === bQuery || b.name.toLowerCase() === bQuery || b.short.toLowerCase() === bQuery;
    })[0] || ID_DEBIT_CATALOG.filter(function (b) {
      return bQuery.indexOf(b.id) >= 0 || b.name.toLowerCase().indexOf(bQuery) >= 0;
    })[0];
  }
  if (!bank && tQuery) {
    ID_DEBIT_CATALOG.forEach(function (b) {
      b.tiers.forEach(function (tr) { if (!bank && tr.id === tQuery) bank = b; });
    });
  }
  if (!bank) {
    bank = ID_DEBIT_CATALOG.filter(function (b) { return b.id !== 'tunai'; })[0] || ID_DEBIT_CATALOG[0];
  }
  var tier = (tQuery && bank.tiers.filter(function (tr) {
    return tr.id === tQuery || tr.name.toLowerCase() === tQuery;
  })[0]) || bank.tiers[0];
  return { bank: bank, tier: tier };
}

function fmtCardSubline(card) {
  if (!card) return '';
  if (isCashCard(card)) return String(card.bank || 'Tunai') + ' \u00B7 Kas Fisik';
  var b = card.bank || 'Debit';
  var l4 = String(card.last4 || '').replace(/\D+/g, '');
  return l4 ? (b + ' \u00B7 \u2022\u2022\u2022\u2022 ' + l4) : b;
}

function fmtCardCompact(card) {
  if (!card) return '';
  if (isCashCard(card)) return String(card.alias || card.bank || 'Dompet Tunai');
  var l4 = String(card.last4 || '').replace(/\D+/g, '');
  return (card.alias || card.bank || 'Kartu Debit') + (l4 ? (' \u00B7 \u2022\u2022\u2022\u2022 ' + l4) : '');
}

function rkHydrateCard(raw, idx) {
  raw = raw && typeof raw === 'object' ? raw : {};
  var rawCash = isCashCard(raw);
  var d = rkFindCardDesign(rawCash ? 'tunai' : (raw.bankId || raw.bank), rawCash ? 'tunai-dompet' : raw.tierId);
  var cashCard = rawCash || d.bank.id === 'tunai';
  var l4 = '';
  if (!cashCard) {
    var digits = String(raw.last4 || '').replace(/\D+/g, '');
    l4 = digits ? ('0000' + digits).slice(-4) : '';
  }
  var customArt = (typeof raw.customArt === 'string' && raw.customArt.indexOf('data:image/') === 0) ? raw.customArt : '';
  var isLight = customArt ? false : (typeof raw.isLight === 'boolean' ? raw.isLight : !!d.tier.isLight);
  var bg = raw.bg || d.tier.bg || 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)';
  var backBg = raw.backBg || d.tier.backBg || bg;
  var hydrated = {
    id: String(raw.id || ('card-' + Date.now() + '-' + (idx || 0))),
    bankId: cashCard ? 'tunai' : (raw.bankId || d.bank.id),
    bank: raw.bank || d.bank.short,
    bankFull: raw.bankFull || (cashCard ? 'Tunai / Dompet Utama' : d.bank.name),
    mark: raw.mark || d.bank.mark,
    callCenter: raw.callCenter || d.bank.callCenter,
    tierId: cashCard ? 'tunai-dompet' : (raw.tierId || d.tier.id),
    tierName: raw.tierName || d.tier.name,
    isCash: cashCard,
    kind: cashCard ? 'cash' : 'debit',
    alias: raw.alias || (cashCard ? 'Dompet Tunai' : 'Kartu Debit'),
    last4: l4,
    exp: cashCard ? '' : (raw.exp || d.tier.expDefault || '12/30'),
    network: cashCard ? '' : (raw.network || d.tier.net || 'VISA'),
    virt: !cashCard && (typeof raw.virt === 'boolean' ? raw.virt : !!d.tier.virt),
    motif: raw.motif || d.tier.motif || 'wave',
    artImg: cashCard ? '' : (raw.artImg || d.tier.art || ''),
    customArt: customArt,
    solid: raw.solid || d.tier.solid || '#1E293B',
    bg: bg,
    backBg: backBg,
    isLight: isLight,
    ink: isLight ? '#0F172A' : '#FFFFFF',
    active: raw.active !== false,
    bal: Math.max(0, Math.round(+raw.bal || 0)),
    spent: Math.max(0, Math.round(+raw.spent || 0)),
    limit: Math.max(0, Math.round(+raw.limit || 0)),
    cats: Array.isArray(raw.cats) ? raw.cats.slice() : []
  };
  return typeof normCard === 'function' ? normCard(hydrated, idx) : hydrated;
}

function rkGetYearCards(year) {
  var yr = +(year != null ? year : (typeof S !== 'undefined' && S ? S.year : 2026));
  var Y = (typeof ALL !== 'undefined' && ALL && ALL.data && ALL.data[yr]) || (typeof S !== 'undefined' && S && +S.year === yr ? S : null);
  if (!Y || !Array.isArray(Y.cards)) return [];
  var out = [];
  var seen = {};
  Y.cards.forEach(function (raw, idx) {
    if (!raw || typeof raw !== 'object') return;
    var c = rkHydrateCard(raw, idx);
    if (!seen[c.id]) {
      seen[c.id] = true;
      out.push(c);
    }
  });
  return out;
}

function rkSyncYearSaldoFromCards(year) {
  var yr = +(year != null ? year : (typeof S !== 'undefined' && S ? S.year : 2026));
  var Y = (typeof ALL !== 'undefined' && ALL && ALL.data && ALL.data[yr]) || (typeof S !== 'undefined' && S && +S.year === yr ? S : null);
  if (!Y) return 0;
  var total = totalCardsInitialBal(Array.isArray(Y.cards) ? Y.cards : [], true);
  Y.saldo = total;
  if (typeof S !== 'undefined' && S && +S.year === yr) S.saldo = total;
  return total;
}

function rkFindLinkedKasProfile() {
  if (typeof kasLinked === 'function') return kasLinked();
  if (typeof ALL === 'undefined' || !ALL || !ALL.kas || !ALL.kas.pr) return null;
  var ids = Object.keys(ALL.kas.pr);
  for (var i = 0; i < ids.length; i++) {
    if (ALL.kas.pr[ids[i]] && ALL.kas.pr[ids[i]].link) return ALL.kas.pr[ids[i]];
  }
  return null;
}

function rkResolveTransferInfo(tx, year) {
  if (!tx || typeof tx !== 'object') return { isTrf: false, isFee: false };
  var isFee = tx.isTransferFee === true;
  var isTrf = !isFee && (tx.isTransfer === true || tx.cat === 'Pindah Saldo');
  if (!isTrf && !isFee) return { isTrf: false, isFee: false };
  var groupId = String(tx.transferGroupId || '');
  var role = String(tx.transferRole || (isFee ? 'fee' : (tx.t === '+' ? 'in' : 'out')));
  var P = rkFindLinkedKasProfile();
  var outTx = role === 'out' ? tx : null;
  var inTx = role === 'in' ? tx : null;
  var feeTx = role === 'fee' ? tx : null;
  if (groupId && P && Array.isArray(P.tx)) {
    for (var i = 0; i < P.tx.length; i++) {
      var peer = P.tx[i];
      if (!peer || String(peer.transferGroupId || '') !== groupId) continue;
      if (peer.isTransferFee === true || peer.transferRole === 'fee') feeTx = peer;
      else if (peer.transferRole === 'out' || peer.t === '-') outTx = peer;
      else if (peer.transferRole === 'in' || peer.t === '+') inTx = peer;
    }
  }
  var fromId = String(tx.transferFromCardId || (outTx && outTx.cardId) || (role === 'out' ? (tx.cardId || '') : ''));
  var toId = String(tx.transferToCardId || (inTx && inTx.cardId) || (role === 'in' ? (tx.cardId || '') : ''));
  var yr = +(year != null ? year : (tx.d && parseInt(String(tx.d).slice(0, 4), 10)) || (typeof S !== 'undefined' && S ? S.year : 2026));
  var cards = rkGetYearCards(yr);
  var fromCard = fromId ? (cards.filter(function (c) { return String(c.id) === fromId; })[0] || null) : null;
  var toCard = toId ? (cards.filter(function (c) { return String(c.id) === toId; })[0] || null) : null;
  var feeAmt = feeTx ? Math.max(0, Math.round(+feeTx.amt || 0)) : Math.max(0, Math.round(+tx.transferAdminFee || 0));
  return {
    isTrf: isTrf,
    isFee: isFee,
    groupId: groupId,
    role: role,
    fromId: fromId,
    toId: toId,
    fromCard: fromCard,
    toCard: toCard,
    fromName: fromCard ? (fromCard.alias || fromCard.bank || 'Kartu Asal') : 'Kartu Asal',
    toName: toCard ? (toCard.alias || toCard.bank || 'Kartu Tujuan') : 'Kartu Tujuan',
    outTx: outTx,
    inTx: inTx,
    feeTx: feeTx,
    feeAmt: feeAmt,
    adminFee: feeAmt
  };
}

function rkCreateTransferPair(opts) {
  opts = opts || {};
  var yr = +(opts.year != null ? opts.year : (typeof S !== 'undefined' && S ? S.year : 2026));
  var P = rkFindLinkedKasProfile();
  if (!P || !Array.isArray(P.tx)) {
    return { ok: false, code: 'NO_PROFILE', field: 'cards', error: 'Profil kas terhubung belum tersedia.' };
  }
  var cards = rkGetYearCards(yr);
  var fromCard = cards.filter(function (c) { return String(c.id) === String(opts.fromCardId); })[0] || null;
  var toCard = cards.filter(function (c) { return String(c.id) === String(opts.toCardId); })[0] || null;
  if (!fromCard || !toCard || !isCardActive(fromCard) || !isCardActive(toCard)) {
    return { ok: false, code: 'INVALID_CARD', field: 'cards', error: 'Pilih kartu asal dan kartu tujuan yang aktif.' };
  }
  if (fromCard.id === toCard.id) {
    return { ok: false, code: 'SAME_CARD', field: 'to', error: 'Kartu asal dan tujuan harus berbeda.' };
  }
  var amount = Math.round(+opts.amount || 0);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return { ok: false, code: 'INVALID_AMOUNT', field: 'amount', error: 'Masukkan nominal pindah saldo.' };
  }
  var rawFee = opts.adminFee == null || opts.adminFee === '' ? 0 : +opts.adminFee;
  if (!Number.isFinite(rawFee) || rawFee < 0) {
    return { ok: false, code: 'INVALID_FEE', field: 'fee', error: 'Biaya admin tidak boleh negatif.' };
  }
  var adminFee = Math.round(rawFee);
  var avail = cardCurrentBal(fromCard, yr, P);
  if (amount + adminFee > avail) {
    return {
      ok: false,
      code: 'INSUFFICIENT_BALANCE',
      field: 'amount',
      error: 'Saldo kartu asal (' + (typeof rp === 'function' ? rp(avail) : ('Rp ' + avail.toLocaleString('id-ID'))) + ') tidak mencukupi untuk nominal + biaya admin.'
    };
  }
  var iso = String(opts.date || (typeof todayISO === 'function' ? todayISO() : (yr + '-01-01'))).slice(0, 10);
  if (iso.slice(0, 4) !== String(yr) || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    iso = yr + '-01-01';
  }
  var userNote = String(opts.note || '').trim().slice(0, 40);
  var tsNow = Date.now();
  var grpId = 'trf-' + tsNow.toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  var clockD = new Date(tsNow);
  var hhmm = pad2(clockD.getHours()) + ':' + pad2(clockD.getMinutes());
  var fromName = fromCard.alias || fromCard.bank || 'Kartu Asal';
  var toName = toCard.alias || toCard.bank || 'Kartu Tujuan';
  var sn = typeof snap === 'function' ? snap('Sebelum pindah saldo') : null;

  var legOut = {
    id: grpId + '-out',
    d: iso,
    t: '-',
    amt: amount,
    cat: 'Pindah Saldo',
    note: userNote || ('Pindah saldo ' + fromName + ' -> ' + toName),
    cardId: fromCard.id,
    apkCardSource: true,
    isTransfer: true,
    isTransferFee: false,
    transferGroupId: grpId,
    transferRole: 'out',
    transferFromCardId: fromCard.id,
    transferToCardId: toCard.id,
    transferAdminFee: adminFee,
    time: hhmm,
    apkRecordedAt: tsNow
  };
  var legIn = {
    id: grpId + '-in',
    d: iso,
    t: '+',
    amt: amount,
    cat: 'Pindah Saldo',
    note: userNote || ('Terima dari ' + fromName),
    cardId: toCard.id,
    apkCardSource: true,
    isTransfer: true,
    isTransferFee: false,
    transferGroupId: grpId,
    transferRole: 'in',
    transferFromCardId: fromCard.id,
    transferToCardId: toCard.id,
    transferAdminFee: adminFee,
    time: hhmm,
    apkRecordedAt: tsNow + 1
  };
  P.tx.push(legOut, legIn);
  var createdIds = [legOut.id, legIn.id];
  var legFee = null;
  if (adminFee > 0) {
    legFee = {
      id: grpId + '-fee',
      d: iso,
      t: '-',
      amt: adminFee,
      cat: 'Biaya Admin',
      note: 'Biaya admin transfer (' + fromName + ' -> ' + toName + ')',
      cardId: fromCard.id,
      apkCardSource: true,
      isTransfer: false,
      isTransferFee: true,
      transferGroupId: grpId,
      transferRole: 'fee',
      transferFromCardId: fromCard.id,
      transferToCardId: toCard.id,
      transferAdminFee: adminFee,
      time: hhmm,
      apkRecordedAt: tsNow + 2
    };
    P.tx.push(legFee);
    createdIds.push(legFee.id);
  }
  if (typeof save === 'function') save();
  return {
    ok: true,
    groupId: grpId,
    outTx: legOut,
    inTx: legIn,
    feeTx: legFee,
    createdIds: createdIds,
    snapTs: sn ? sn.t : null
  };
}

function rkRollbackTransferGroup(groupId) {
  if (!groupId) return { ok: false, code: 'INVALID_GROUP', removedCount: 0 };
  var P = rkFindLinkedKasProfile();
  if (!P || !Array.isArray(P.tx)) return { ok: false, code: 'NO_PROFILE', removedCount: 0 };
  var gid = String(groupId);
  var matchCount = 0;
  P.tx.forEach(function (x) {
    if (x && String(x.transferGroupId || '') === gid) matchCount++;
  });
  if (!matchCount) return { ok: false, code: 'NOT_FOUND', removedCount: 0 };
  var sn = typeof snap === 'function' ? snap('Sebelum batalkan pindah saldo') : null;
  P.tx = P.tx.filter(function (x) {
    return !(x && String(x.transferGroupId || '') === gid);
  });
  if (typeof save === 'function') save();
  return {
    ok: true,
    groupId: gid,
    removedCount: matchCount,
    snapTs: sn ? sn.t : null
  };
}

function rkCancelTransferGroup(groupId) {
  return rkRollbackTransferGroup(groupId);
}

if (typeof window !== 'undefined') {
  window.ID_DEBIT_CATALOG = ID_DEBIT_CATALOG;
  window.rkFindCardDesign = rkFindCardDesign;
  window.rkHydrateCard = rkHydrateCard;
  window.fmtCardSubline = fmtCardSubline;
  window.fmtCardCompact = fmtCardCompact;
  window.rkGetYearCards = rkGetYearCards;
  window.rkSyncYearSaldoFromCards = rkSyncYearSaldoFromCards;
  window.rkResolveTransferInfo = rkResolveTransferInfo;
  window.rkCreateTransferPair = rkCreateTransferPair;
  window.rkRollbackTransferGroup = rkRollbackTransferGroup;
  window.rkCancelTransferGroup = rkCancelTransferGroup;
}
