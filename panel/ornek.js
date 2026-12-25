// Örnek kat planı (cm) ve örnek kayıtlar. Hiçbiri kaydedilmez.
const P = (layer, ...v) => ({ type: 'LWPOLYLINE', layer, flag: 1, vertices: v.map(([x, y]) => ({ x, y })) });
const R = (layer, x, y, w, h) => P(layer, [x, y], [x + w, y], [x + w, y + h], [x, y + h]);
const T = (x, y, text, h = 24) => ({ type: 'TEXT', layer: 'YAZI', text, textHeight: h, startPoint: { x, y } });
const B = (layer, name, x, y, rotation = 0, yScale = 1) => ({ type: 'INSERT', layer, name, insertionPoint: { x, y }, rotation: rotation * Math.PI / 180, xScale: 1, yScale });
const L = (a, b, c, d) => ({ type: 'LINE', layer: '0', startPoint: { x: a, y: b }, endPoint: { x: c, y: d } });
const kolonlar = []; for (const x of [0, 420, 800, 1170]) for (const y of [0, 390, 740]) kolonlar.push(R('KOLON', x, y, 30, 60));
export const plan = {
  header: { INSUNITS: 5 },
  tables: { LAYER: { entries: [] }, BLOCK_RECORD: { entries: [
    { name: 'KAPI_90', basePoint: { x: 0, y: 0 }, entities: [L(0, 0, 0, 90), { type: 'ARC', layer: '0', center: { x: 0, y: 0 }, radius: 90, startAngle: 0, endAngle: Math.PI / 2 }] },
    { name: 'PENCERE_150', basePoint: { x: 0, y: 0 }, entities: [R('0', 0, 0, 150, 20), L(0, 10, 150, 10)] } ] } },
  entities: [
    ...kolonlar,
    R('DIS_DUVAR', 0, 0, 1200, 800), R('DIS_DUVAR', 20, 20, 1160, 760),
    R('IC_DUVAR', 430, 20, 10, 760), R('IC_DUVAR', 20, 410, 410, 10), R('IC_DUVAR', 440, 300, 740, 10), R('IC_DUVAR', 810, 310, 10, 470), R('IC_DUVAR', 820, 540, 360, 10),
    R('DOSEME', 20, 20, 410, 390), R('DOSEME', 20, 420, 410, 360), R('DOSEME', 440, 20, 740, 280), R('DOSEME', 440, 310, 370, 470), R('DOSEME', 820, 310, 360, 230), R('DOSEME', 820, 550, 360, 230),
    B('KAPI', 'KAPI_90', 440, 200, 0), B('KAPI', 'KAPI_90', 330, 420, 0), B('KAPI', 'KAPI_90', 700, 310, 0), B('KAPI', 'KAPI_90', 820, 330, 0), B('KAPI', 'KAPI_90', 820, 570, 0), B('KAPI', 'KAPI_90', 480, 20, 0),
    B('PENCERE', 'PENCERE_150', 150, 0), B('PENCERE', 'PENCERE_150', 700, 0), B('PENCERE', 'PENCERE_150', 950, 0), B('PENCERE', 'PENCERE_150', 150, 780), B('PENCERE', 'PENCERE_150', 550, 780), B('PENCERE', 'PENCERE_150', 930, 780),
    T(170, 210, 'YATAK ODASI'), T(150, 590, 'ÇOCUK ODASI'), T(760, 150, 'SALON'), T(580, 540, 'MUTFAK'), T(960, 420, 'BANYO'), T(960, 660, 'ÇALIŞMA'),
  ],
};
// a: bugüne göre ay farkı (0 bu ay), g: ay günü. Bu ayda bugünden ileri tarih verilmez.
const iki = n => String(n).padStart(2, '0'); export const gunT = (a, g) => { const b = new Date(), son = new Date(b.getFullYear(), b.getMonth() + a + 1, 0).getDate(), d = new Date(b.getFullYear(), b.getMonth() + a, Math.min(g, a ? son : b.getDate())); return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`; };
// [poz, ad, katman, yöntem, ek alanlar, fiyat, üç hakedişteki toplam miktar, yeşil defter satırları]
export const kalemler = [
  ['15.120.1101', 'Makine ile temel kazısı', '', 'elle', { q: 1848, br: 'm³' }, 210, [1848, 1848, 1848], [{ ad: 'Bodrum ve temel çukuru', b: 1, en: 22, boy: 28, yuk: 3 }]],
  ['15.150.1006', 'C30/37 beton, temel', '', 'elle', { q: 420, br: 'm³' }, 5600, [420, 420, 420], [{ ad: 'Radye temel', b: 1, en: 20, boy: 14, yuk: 1.5 }]],
  ['15.160.1003', 'Nervürlü inşaat demiri', '', 'elle', { q: 46, br: 'ton' }, 41000, [16, 30, 38], [{ ad: 'Temel donatısı', b: 16, en: '', boy: '', yuk: '' }, { ad: 'Kolon, kiriş ve döşeme donatısı', b: 22, en: '', boy: '', yuk: '' }]],
  ['15.150.1006', 'C30/37 beton, kolon', 'KOLON', 'hacim', { h: 3, benzer: 4 }, 5600, [0, 12.96, 25.92], [{ ad: 'Kolonlar, zemin ve 1. kat', b: 24, en: .3, boy: .6, yuk: 3 }, { ad: 'Kolonlar, 2. ve 3. kat', b: 24, en: .3, boy: .6, yuk: 3 }]],
  ['15.180.1003', 'Kolon kalıbı', 'KOLON', 'cevre', { h: 3, benzer: 4 }, 1150, [0, 129.6, 259.2], [{ ad: 'Kolon çevresi, 4 kat', b: 48, en: 1.8, boy: 3, yuk: '' }]],
  ['15.230.1006', '19 cm bims dış duvar', 'DIS_DUVAR', 'duvar', { h: 2.8, cift: true, benzer: 4, minha: 50.4 }, 1250, [0, 0, 194.32], [{ ad: 'Zemin ve 1. kat dış duvar', b: 2, en: '', boy: 39.2, yuk: 2.8 }, { ad: 'Pencere boşlukları', b: 12, en: '', boy: 1.5, yuk: 1.4, minha: true }]],
  ['15.230.1002', '10 cm bims iç duvar', 'IC_DUVAR', 'duvar', { h: 2.8, cift: true, benzer: 4, minha: 37.8 }, 540, [0, 0, 67.27], [{ ad: 'Zemin kat iç duvar', b: 1, en: '', boy: 27.4, yuk: 2.8 }, { ad: 'Kapı boşlukları', b: 5, en: '', boy: .9, yuk: 2.1, minha: true }]],
  ['15.250.1111', 'Şap, 2,5 cm', 'DOSEME', 'alan', { benzer: 4 }, 310, [0, 0, 0], []],
  ['15.510.1001', 'Ahşap iç kapı', 'KAPI', 'blok', { benzer: 4 }, 6500, [0, 0, 0], []],
];
export const plan1 = [3200000, 900000, 800000, 500000, 400000, 170000];
// [ad, görev, ekip, ücret yöntemi, ücret, ikinci ücret]
export const isciler = [['Hasan Yıldız', 'Kalıpçı', 'Kalıp ekibi', 'gunluk', 3200, 0], ['Murat Demir', 'Demirci', 'Demir ekibi', 'gunluk', 3000, 0], ['Yusuf Kaya', 'Düz işçi', 'Genel ekip', 'gunluk', 2100, 0], ['Serkan Aksoy', 'Forman', 'Genel ekip', 'aylik', 78000, 0], ['Ali Şahin', 'Sıvacı', 'Sıva ekibi', 'm2', 160, 0], ['Kemal Öztürk', 'Şoför', 'Genel ekip', 'aylikS', 52000, 350], ['İbrahim Çelik', 'Kalıpçı', 'Kalıp ekibi', 'gunluk', 3200, 0], ['Osman Koç', 'Demirci', 'Demir ekibi', 'gunluk', 2900, 0], ['Recep Arslan', 'Duvarcı', 'Duvar ekibi', 'gunluk', 2800, 0], ['Veli Doğan', 'Düz işçi', 'Genel ekip', 'gunluk', 2100, 0], ['Emre Polat', 'Operatör', 'Genel ekip', 'saat', 380, 0]];
export const firmalar = [['Yıldız Kalıp', 'Taşeron'], ['Örnek Beton', 'Tedarikçi'], ['Örnek Yapı Market', 'Tedarikçi'], ['Örnek Demir Çelik', 'Tedarikçi']];
// [firma sırası, tür, kategori, açıklama, tutar, ay farkı, gün]
export const hareketler = [[1, 'alis', 'Malzeme', '420 m³ C30/37 beton', 1302000, -2, 14], [3, 'alis', 'Malzeme', '16 ton nervürlü demir', 432000, -2, 8], [1, 'odeme', '', 'Havale', 1000000, -2, 28], [3, 'odeme', '', 'Çek', 432000, -1, 5], [3, 'alis', 'Malzeme', '14 ton nervürlü demir', 385000, -1, 9], [0, 'alis', 'Taşeron', 'Kalıp işçiliği, 1. dönem', 88000, -1, 24], [1, 'alis', 'Malzeme', '26 m³ C30/37 beton', 84500, 0, 3], [2, 'alis', 'Malzeme', 'Bims blok ve harç', 118400, 0, 9], [0, 'odeme', '', 'Havale', 60000, 0, 12], [2, 'odeme', '', 'Çek', 70000, 0, 18]];
export const kalem2 = [['15.120.1101', 'Makine ile kazı', 'm³', 3200, 210, 3200, [{ ad: 'Saha tesviyesi ve temel', b: 1, en: 40, boy: 80, yuk: 1 }]], ['15.150.1006', 'C30/37 beton, tekil temel ve bağ kirişi', 'm³', 310, 5600, 180, [{ ad: 'Tekil temeller, A aksı', b: 20, en: 3, boy: 3, yuk: 1 }]], ['15.160.1003', 'Nervürlü inşaat demiri', 'ton', 34, 41000, 12, [{ ad: 'Temel donatısı', b: 12, en: '', boy: '', yuk: '' }]], ['15.540.1201', 'Çelik karkas imalatı ve montajı', 'ton', 96, 78000, 0, []], ['15.340.1101', 'Sandviç çatı paneli', 'm²', 3100, 1650, 0, []]];
export const isci2 = [['Selim Yavuz', 'Forman', 'Genel ekip', 'aylik', 76000, 0], ['Burak Tan', 'Demirci', 'Demir ekibi', 'gunluk', 2950, 0], ['Cemal Uçar', 'Kalıpçı', 'Kalıp ekibi', 'gunluk', 3100, 0], ['Tarık Eren', 'Düz işçi', 'Genel ekip', 'gunluk', 2100, 0]];
