// Elektrik ve mekanik: sembol (blok) sayımı, hat boyu ve çap/ölçü ayrımı. Kural sözlüğü blok ve katman adına bakar.
import { boy, yuv } from './motor.js';
const TR = { İ: 'I', Ş: 'S', Ğ: 'G', Ü: 'U', Ö: 'O', Ç: 'C', Â: 'A', Î: 'I', Û: 'U' };
export const sade = s => String(s).split(/\$\d+\$/).pop().replace(/([a-zçğıöşü])([A-ZÇĞİÖŞÜ])/g, '$1 $2').toLocaleUpperCase('tr').replace(/[İŞĞÜÖÇÂÎÛ]/g, c => TR[c]).replace(/[^A-Z0-9Ø]+/g, ' ').trim();
const E = 'elektrik', M = 'mekanik';
// Sıra önemlidir: özel olan üstte.
const SEMBOL = [
  [E, 'Yangın alarm butonu', /YANGIN.*(BUTON|IHBAR)|IHBAR BUTON|FIRE.*(BUTTON|CALL)/], [E, 'Siren ve flaşör', /\bSIREN|FLASOR|SOUNDER/], [E, 'Yangın dedektörü', /DEDEKTOR|DETEKTOR|DETECTOR/],
  [E, 'Data prizi', /\b(DATA|RJ ?45|CAT ?\d\w?|NETWORK|INTERNET)\b/], [E, 'TV prizi', /\b(TV|UYDU|ANTEN|TELEVIZYON)\b.*PRIZ|PRIZ.*\bTV\b/], [E, 'Telefon prizi', /\b(TEL|TELEFON|TLF)\b.*PRIZ|PRIZ.*\b(TEL|TELEFON|TLF)\b/], [E, 'Yer (döşeme) prizi', /\b(YER|DOSEME)\b.*PRIZ|DOSEME ?BUATI/], [E, 'Priz', /\bPRIZ|SOCKET|\bOUTLET/],
  [E, 'Vaviyen anahtar', /VAVI?Y?EN|VAEVIEN/], [E, 'Komütatör anahtar', /KOMU?TATOR/], [E, 'Dimmer', /DIMMER/], [E, 'Anahtar', /\bANAHTAR(?! ?KAPI)|\bSWITCH/],
  [E, 'Acil aydınlatma ve yönlendirme', /\bACIL\b|\bEXIT\b|EMERGENCY|YONLENDIRME/], [E, 'Aydınlatma armatürü', /ARMATUR(?!.*(LAVABO|EVIYE|BATARYA|DUS))|\bLAMBA|\bAPLIK|\bAVIZE|FLORESAN|\bSPOT\b|ETANJ|DOWNLIGHT|PROJEKTOR|LUMINAIRE|\bLED\b|PLAFONYER/],
  [E, 'Elektrik panosu', /\bPANO\b|\bPANOSU|\b(ADP|DP|UPS DP|TP|AP|KP)\b ?\d*$|ELEKTRIK (DAGITIM )?TABLO/], [E, 'Buat ve kasa', /\bBUAT|JUNCTION/], [E, 'Paratoner', /PARATONER/], [E, 'Topraklama çubuğu', /TOPRAKLAMA|\bGROUND ROD/], [E, 'Elektrik sayacı', /ELEKTRIK SAYA/],
  [E, 'Trafo ve jeneratör', /\bTRAFO|JENERATOR|GENERATOR/], [E, 'Güvenlik kamerası', /\bKAMERA|\bCCTV|\bCAMERA/], [E, 'Hoparlör', /HOPARLOR|SPEAKER/], [E, 'Kart okuyucu', /KART ?OKUYUCU|CARD READER/], [E, 'Zil ve diyafon', /\bZIL\b|DIYAFON|INTERKOM/], [E, 'Fotovoltaik panel', /\bPV ?PANEL|FOTOVOLTAIK|SOLAR PANEL/], [E, 'Araç şarj ünitesi', /ARAC SARJ/],
  [M, 'Yangın damperi', /YANGIN DAMPER|FIRE DAMPER/], [M, 'Damper', /\bDAMPER/], [M, 'Sprinkler', /SPRINKLER|SPRINK|SPRINGER/], [M, 'Yangın dolabı', /YANGIN DOLA/], [M, 'Hidrant', /HIDRANT|HYDRANT/], [M, 'Çek valf', /CEK ?VA(LF|NA)|CHECK VALVE/], [M, 'Pislik tutucu', /PISLIK TUTUCU|STRAINER/], [M, 'Kelebek vana', /KELEBEK/], [M, 'Küresel vana', /KURESEL/], [M, 'Vana', /\bVANA|\bVALF|VALVE/],
  [M, 'Menfez', /MENFEZ|\bGRILLE/], [M, 'Anemostad ve difüzör', /ANEMOSTA|DIFUZOR|DIFFUSER/], [M, 'Fan ve aspiratör', /\bFAN\b(?! ?COIL)|ASPIRATOR|VANTILATOR/], [M, 'Fan coil', /FAN ?COIL|\bFCU\b/], [M, 'Klima iç/dış ünite', /\bKLIMA(?! SANTRAL)|\bVRF|\bVRV|\bSPLIT\b|IC UNITE|DIS UNITE/], [M, 'Klima santrali', /KLIMA SANTRAL|\bAHU\b/],
  [M, 'Radyatör', /RADYATOR|\bPETEK\b(?! TEMEL)|HAVLUPAN/], [M, 'Pompa', /\bPOMPA|\bHIDROFOR|\bPUMP\b/], [M, 'Kazan ve kombi', /\bKAZAN(?!I)\b|\bKOMBI|\bBOILER/], [M, 'Boyler', /\bBOYLER/], [M, 'Genleşme tankı', /GENLESME T/], [M, 'Su sayacı', /SU SAYA/], [M, 'Doğalgaz sayacı', /GAZ SAYA/],
  [M, 'Lavabo', /\bLAVABO|WASHBASIN/], [M, 'Klozet', /KLOZET|\bWC ?TASI|\bTOILET/], [M, 'Hela taşı', /\bHELA\b/], [M, 'Pisuvar', /PISUVAR|PISUAR|URINAL/], [M, 'Eviye', /\bEVIYE|\bSINK\b/], [M, 'Duş teknesi ve küvet', /\bDUS ?(TEKNE|KABIN)|\bDUSAKABIN|\bKUVET|BATHTUB/], [M, 'Batarya', /\bBATARYA(?!S)/], [M, 'Yer süzgeci', /SUZGEC|FLOOR DRAIN/], [M, 'Yağmur iniş borusu', /YAGMUR INIS/], [M, 'Rögar', /\bROGAR|\bMANHOLE/],
];
const HAT = [
  [E, 'Kablo tavası', /KABLO ?(TAVA|MERDIVEN)|CABLE ?TRAY|\bTAVA(SI)?\b(?!N)/, 2], [E, 'Kablo kanalı', /KABLO ?KANAL/, 2], [E, 'Busbar', /BUSBAR|\bBARA\b/], [E, 'Topraklama iletkeni', /TOPRAKLAMA|PARATONER/], [E, 'Zayıf akım hattı', /ZAYIF ?AKIM|(DATA|TELEFON|KAMERA|CCTV|\bTV|YANGIN ALGILAMA|YANGIN IHBAR).*(HAT|KABLO|LINYE)/], [E, 'Priz linye ve sortisi', /PRIZ.*(HAT|LINYE|SORTI|KABLO)|(LINYE|SORTI|KABLO).*PRIZ/], [E, 'Aydınlatma linye ve sortisi', /(AYDINLATMA|ARMATUR|LAMBA|ISIK).*(HAT|LINYE|SORTI|KABLO)|(LINYE|SORTI|KABLO).*(AYDINLATMA|ARMATUR|LAMBA)/], [E, 'Kolon hattı', /KOLON ?HAT/], [E, 'Linye hattı', /\bLINYE|\bSORTI|ELEKTRIK.*(HAT|KABLO)|^KABLO\b/],
  [M, 'Hava kanalı', /(HAVA|HAVALANDIRMA|KLIMA|TAZE|EGZOZ|EGSOZ|EMIS|UFLEME|DONUS|DUMAN).*KANAL|KANAL.*(HAVA|TAZE|EGZOZ|EMIS|UFLEME)|\bDUCT/, 2], [M, 'Sprinkler ve yangın borusu', /SPRINK.*(BORU|HAT)|YANGIN.*(BORU|HAT|TESISAT)|SPRINK\w*$/], [M, 'Yağmur suyu borusu', /YAGMUR/], [M, 'Pis su borusu', /PIS ?SU|ATIK ?SU|\bWASTE/], [M, 'Sıcak su borusu', /SICAK ?SU|KULLANMA SICAK/], [M, 'Sirkülasyon borusu', /SIRKULASYON/], [M, 'Temiz su borusu', /TEMIZ ?SU|SOGUK ?SU|\bPPRC\b/], [M, 'Doğalgaz borusu', /DOGAL ?GAZ|\bGAZ ?(BORU|HAT)/], [M, 'Isıtma borusu', /(ISITMA|KALORIFER|RADYATOR|YERDEN ISIT).*(BORU|HAT|GIDIS|DONUS|TESISAT)|^(ISITMA|KALORIFER)|(GIDIS|DONUS)(.*BORU|$)/], [M, 'Soğutma borusu', /(SOGUTMA|CHILLER|FAN ?COIL|KLIMA|VRF).*(BORU|HAT|GIDIS|DONUS)|BAKIR BORU/], [M, 'Drenaj borusu', /DRENAJ.*(BORU|HAT)|^DRENAJ/], [M, 'Boru', /\bBORU\b|\bPIPE/],
];
const YAZI_KAT = /YAZI|TEXT|ETIKET|OLCU|\bDIM\b|ANTET|LEJANT|TARAMA|HATCH|\bNOT\b/;
const cap = s => { const t = s.toLocaleUpperCase('tr'); let m = t.match(/(?:Ø|%%C|\bDN|ɸ|Φ|∅)\s?(\d{2,3})(?!\d)/); if (m) return (/DN/.test(m[0]) ? 'DN' : 'Ø') + m[1]; m = t.match(/(?:^|[\s(])((?:\d\s)?\d\/\d|\d(?:[.,]\d)?)\s?(?:"|''|”)/); return m ? m[1].trim() + '"' : null; };
const kesit = s => { const m = s.match(/(?:^|[^\d])(\d{2,4})\s?[xX×*\/]\s?(\d{2,4})(?!\d)/); return m && +m[1] && +m[2] ? `${m[1]}x${m[2]}` : null; };
/** Kesit yazısı metreye: 400x200 mm, 40x20 cm. */
const kesitM = s => { const [a, b] = s.split('x').map(Number), mm = Math.min(a, b) >= 100 || Math.max(a, b) >= 200; return [a, b].map(v => v / (mm ? 1000 : 100)); };
const uz2 = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l)) : 0; return Math.hypot(p[0] - a[0] - t * x, p[1] - a[1] - t * y); };
/** Kanal ve tava çoğu çizimde iki kenar çizgisiyle gösterilir: karşılığı olan boyun oranı. */
function ciftOran(yol, k) {
  const s = []; for (const { p, k: kp } of yol) for (let i = 0; i + 1 < p.length + (kp ? 1 : 0); i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l * k > .3) s.push([a, b, l]); }
  if (s.length < 2 || s.length > 5000) return 0; let t = 0, e = 0;
  for (const q of s) { t += q[2]; const ux = (q[1][0] - q[0][0]) / q[2], uy = (q[1][1] - q[0][1]) / q[2]; if (s.some(z => { if (z === q) return false; const c = ux * (z[1][1] - z[0][1]) - uy * (z[1][0] - z[0][0]); if (Math.abs(c) > .03 * z[2]) return false; const d = Math.abs(ux * (z[0][1] - q[0][1]) - uy * (z[0][0] - q[0][0])) * k; if (d < .04 || d > 1.6) return false; const a = [z[0], z[1]].map(r => (r[0] - q[0][0]) * ux + (r[1] - q[0][1]) * uy).sort((x, y) => x - y); return Math.min(a[1], q[2]) - Math.max(a[0], 0) > .5 * q[2]; })) e += q[2]; }
  return e / t;
}
// Tesisat olmadığı adından belli olan bloklar sorulmaz.
const DEGIL = /KAPI|PENCERE|\bCAM\b|KOLON|\bAKS|\bKOT\b|KOLTUK|SANDALYE|\bMASA|YATAK|DOLAP|\bARAC|ARABA|OTO\b|AGAC|QUERCUS|\bADAM|INSAN|ANTET|\bMAHAL|MERDIVEN|ASANSOR|KUZEY|\bNORTH|\bPAFTA|KESIT|DOOR|WINDOW|CHAIR|TREE|\bCAR\b|KORKULUK|KUPESTE|OBLIQUE|ARCHTICK|^DOT$/;
export const sembolAd = ad => { const s = sade(ad); return s ? SEMBOL.find(q => q[2].test(s)) : null; };
/**
 * @param c okunan çizim, @param k çizim birimi → metre, @param w yalnız bu alan (yoksa hepsi)
 * @returns {{ sembol, hat, bilinmeyen, uyari }}
 */
export function tesisatOku(c, k, w) {
  const ic = (x, y) => !w || x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1, S = new Map(), B = new Map(), H = new Map(), tanin = new Set();
  for (const l of c.katman) { if (l.gizli) continue; for (const [ad, x, y] of l.blokYer || []) { if (!ic(x, y)) continue; const q = sembolAd(ad), key = q ? q[1] : ad, T = q ? S : B; let r = T.get(key); if (q) tanin.add(ad); if (!r) T.set(key, r = q ? { dal: q[0], ad: q[1], br: 'ad', q: 0, kay: {} } : { ad, n: 0, x, y }); if (q) { r.q++; r.kay[ad] = (r.kay[ad] || 0) + 1; } else r.n++; } }
  const say = new Map(); for (const l of c.katman) for (const ad in l.blok) say.set(ad, (say.get(ad) || 0) + l.blok[ad]);
  const lej = []; for (const l of c.katman) for (const t of l.yazi) if (/^(LEJANT|LEJAND|SEMBOLLER|SEMBOL LISTESI|LEGEND|ISARETLER)/.test(sade(t.s)) && ic(t.x, t.y)) lej.push(t);
  for (const l of c.katman) {
    if (l.gizli) continue; const ks = sade(l.ad.replace(/ \/ (renk \d+|bloklar)$/, '')); if (YAZI_KAT.test(ks)) continue; const h = HAT.find(q => q[2].test(ks)); if (!h) continue;
    // Sembol bloklarının kendi çizgileri hat boyuna girmez.
    const yol = l.yol.filter(y => !(y.b && (tanin.has(y.b) || say.get(y.b) > 2)) && y.p.every(q => ic(q[0], q[1]))); if (!yol.length) continue;
    let r = H.get(h[1]); if (!r) H.set(h[1], r = { dal: h[0], ad: h[1], cift: h[3] === 2, yol: [], kat: new Set() }); const kc = h[3] === 2 ? kesit(l.ad) : cap(l.ad); for (const y of yol) r.yol.push({ ...y, et: kc }); r.kat.add(l.ad);
  }
  const hs = [...H.values()], yz = []; if (hs.length) for (const l of c.katman) if (!l.gizli) for (const t of l.yazi) { const a = cap(t.s), b = kesit(t.s); if ((a || b) && ic(t.x, t.y)) yz.push({ t, a, b }); }
  for (const { t, a, b } of yz) { const p = [t.x, t.y]; let en = .8 / k, y0 = null; for (const h of hs) { const e = h.cift ? b || a : a; if (!e) continue; for (const y of h.yol) { for (let i = 0; i + 1 < y.p.length; i++) { const d = uz2(p, y.p[i], y.p[i + 1]); if (d < en) { en = d; y0 = [y, e, h]; } } } } if (!y0) continue; y0[0].et = y0[1]; if (y0[2].cift) for (const y of y0[2].yol) if (!y.et && y.p.some((q, i) => i && uz2(p, y.p[i - 1], q) * k < 1.2)) y.et = y0[1]; }
  const hat = [];
  for (const h of hs) {
    const cf = h.cift && ciftOran(h.yol, k) > .6, G = new Map(); for (const y of h.yol) { const e = y.et || ''; G.set(e, (G.get(e) || 0) + boy(y.p, y.k) * k / (cf ? 2 : 1)); }
    if ([...G.values()].reduce((a, b) => a + b, 0) < .5) continue;
    for (const [e, m] of [...G].sort((a, b) => b[1] - a[1])) { if (m < .05) continue; const sac = h.ad === 'Hava kanalı' && /x/.test(e) && kesitM(e); hat.push({ dal: h.dal, ad: h.ad + (e ? ` ${e}` : ''), eksik: !e && G.size > 1, br: sac ? 'm²' : 'm', q: sac ? m * 2 * (sac[0] + sac[1]) : m, m, sac, cift: cf, kat: [...h.kat] }); }
  }
  const uyari = []; if (lej.length) uyari.push('Çizimde lejant var, içindeki örnek semboller de sayıldı'); if (hat.length) uyari.push('Boylar plandaki yatay ölçüdür, kat arası iniş çıkışlar dahil değil');
  return { sembol: [...S.values()].sort((a, b) => a.dal.localeCompare(b.dal) || b.q - a.q), hat, bilinmeyen: [...B.values()].filter(b => b.n > 1 && !DEGIL.test(sade(b.ad))).sort((a, b) => b.n - a.n).slice(0, 60), uyari };
}
/** Seçilen satırları metraj kalemine çevirir. */
export function tesisatKalem(l, dosya, pay = 0) {
  const n2 = x => x.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
  return l.map(r => { const f = r.br === 'ad' ? 1 : 1 + pay / 100, q = yuv(r.q * f, 2), ek = f > 1 ? ` + %${n2(pay)} pay` : ''; return { anahtar: `tes|${dosya}|${r.ad}`, tur: 'tes|' + r.ad, dal: r.dal, ad: r.ad, br: r.br, q, detay: r.br === 'ad' ? Object.entries(r.kay || {}).map(([ad, n]) => ({ ad, olcu: 'blok sayısı', q: n })) : [{ ad: (r.kat || []).join(', '), olcu: (r.sac ? `${n2(r.m)} m × 2 × (${n2(r.sac[0])} + ${n2(r.sac[1])})` : 'hat boyu') + (r.cift ? ', çift çizgi yarıya bölündü' : '') + ek, q }] }; });
}
/** Metraj kalemlerinin iş grubu. */
export const DAL = [['kaba', 'Kaba inşaat'], ['ince', 'İnce işler'], ['elektrik', 'Elektrik'], ['mekanik', 'Mekanik'], ['diger', 'Diğer']];
const KABA = /BETON|BLOKAJ|MEMBRAN|TEMEL ALTI|KALIP|DEMIR|DONATI|KOLON|KIRIS|PERDE|\bTEMEL|RADYE|HATIL|\bDUVAR|TUGLA|BIMS|KAZI|DOLGU|\bCELIK|ISKELE|CATI/, INCE = /SIVA|BOYA|SERAMIK|PARKE|\bSAP\b|KAPLAMA|TAVAN|ALCI|KAPI|PENCERE|DOGRAMA|MERMER|GRANIT|SUPURGELIK|KORKULUK|YALITIM|MANTOLAMA|CAM\b|FAYANS|MENFEZ|\bMIM\b/;
export function dalBul(r) { if (r.dal) return r.dal; const a = sade(r.ad || ''), t = r.tur || ''; if (/^mim\|duvar/.test(t)) return 'kaba'; if (/^mim\|/.test(t)) return 'ince'; if (/^(kolon|kiris|doseme|mer|temel|rad|hatil|grob|demir)/.test(t)) return 'kaba'; if (/BOYA|SIVA|KAPLAMA/.test(a)) return 'ince'; if (KABA.test(a)) return 'kaba'; if (INCE.test(a)) return 'ince'; const s = SEMBOL.find(q => q[2].test(a)) || HAT.find(q => q[2].test(a)); return s ? s[0] : 'diger'; }
