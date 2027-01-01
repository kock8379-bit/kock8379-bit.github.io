/** Dört bloklu site şantiyesi. Bütün parçalar burada koddan üretilir, dışarıdan model dosyası yoktur. */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { blokIs, cevreIs, KATLAR, type Hedef } from "./hedef.ts";
import { ara, gun, kafes, kutu, mat, sik, studyo, type Secenek } from "./temel.ts";

/** Kat yüksekliği, blok eni ve derinliği, yolun yeri, vincin boyu. */
const KH = 1.02, BE = 3.7, BD = 2.8, YZ = 5.35, VY = 9.3;
/** Blokların yeri ve duruşu: avluyu saran hafif bir yay. */
const YER = [[-9.2, -0.9, 0.3], [-3.3, -3.4, 0.08], [3.3, -3.4, -0.08], [9.2, -0.9, -0.3]] as const;
const yum = (x: number) => { const t = sik(x); return t * t * (3 - 2 * t); };
const goster = (o: T.Object3D, q: number) => { o.visible = q > 0.02; o.scale.setScalar(Math.max(0.01, q)); };
const uzat = (o: T.Object3D, q: number) => { o.visible = q > 0.02; o.scale.y = Math.max(0.01, q); };
export function maketKur(tuval: HTMLCanvasElement, al: () => Hedef, secenek: Secenek) {
  const { s, M, ekle, kisi, basla, atilacak } = studyo(tuval, secenek, { boy: 17.5, en: 30, orta: 3.4 }), { beton, sari, koyu, beyaz, turuncu, mavi, yesil, govde, toprak, cim, asfalt, kirmizi, cam } = M;

  // Arsa ve önünden geçen yol
  ekle(kutu(27, 1.1, 14, 0, -0.69, 0), mat("#a8764a")); ekle(kutu(27.02, 0.14, 14.02, 0, -0.07, 0), cim, s, false); ekle(kutu(24.4, 0.05, 9.9, 0, 0.01, -1.3), toprak, s, false);
  ekle(kutu(27.04, 0.05, 2.5, 0, 0.01, YZ), asfalt, s, false); ekle(mergeGeometries(Array.from({ length: 13 }, (_, i) => kutu(1, 0.02, 0.1, -12.6 + i * 2.1, 0.05, YZ))), beyaz, s, false); ekle(kutu(27.02, 0.1, 0.35, 0, 0.03, YZ - 1.4), beton, s, false);
  const agac = (l: readonly (readonly [number, number])[], ust: T.Object3D = s, b = 1) => { ekle(mergeGeometries(l.map(([x, z], i) => new T.IcosahedronGeometry((0.66 + (i % 3) * 0.13) * b, 1).scale(1, 1.25, 1).translate(x, 1.45 * b, z))), yesil, ust); ekle(mergeGeometries(l.map(([x, z]) => kutu(0.18, 0.95 * b, 0.18, x, 0.47 * b, z))), govde, ust); };
  agac([[-12.8, -5.6], [-12.9, 2.9], [12.8, -5.5], [12.9, 2.8], [-0.1, -6.3], [9.6, -6.1], [-9.7, -6.2]]);

  // Pencereler akşam ayrı ayrı yanar
  const camlar = [0, 1, 2].map(() => mat("#8fd0f0", { roughness: 0.25, emissive: "#ffc65c", emissiveIntensity: 0 })), camGuc = [1.15, 0.85, 0.06];
  const iskeletG = mergeGeometries([kutu(BE, 0.12, BD, 0, KH - 0.06, 0), ...[-1.7, -0.57, 0.57, 1.7].flatMap((x) => [-1.25, 1.25].map((z) => kutu(0.2, KH - 0.12, 0.2, x, (KH - 0.12) / 2, z))), kutu(0.9, KH - 0.12, 0.9, 0, (KH - 0.12) / 2, -0.3)]);
  const duvarG = mergeGeometries([kutu(BE - 0.06, KH - 0.1, BD - 0.06, 0, (KH - 0.1) / 2, 0)]), kusakG = mergeGeometries([kutu(1.05, KH, BD + 0.04, 0, KH / 2, 0), kutu(BE + 0.04, 0.1, BD + 0.06, 0, KH - 0.05, 0)]);
  const pencere = (l: number[], z: number, e = 0.5) => l.map((x) => kutu(e, 0.5, 0.05, x, 0.5, z));
  const onCam = mergeGeometries([...pencere([-1.48, 1.48], BD / 2), ...pencere([-1.3, 1.3], -BD / 2)]), yanCam = mergeGeometries([-1, 1].flatMap((k) => [-0.65, 0.65].map((z) => kutu(0.05, 0.5, 0.6, (k * BE) / 2, 0.5, z)))), ortaCam = mergeGeometries([...pencere([0], BD / 2 + 0.03, 0.66), ...pencere([-0.83, 0.83], BD / 2, 0.42)]);
  const balkonG = mergeGeometries([-1.15, 1.15].map((x) => kutu(1.25, 0.09, 0.62, x, 0.06, BD / 2 + 0.3))), korkG = mergeGeometries([-1.15, 1.15].flatMap((x) => [kutu(1.25, 0.3, 0.04, x, 0.26, BD / 2 + 0.6), kutu(0.04, 0.3, 0.6, x - 0.6, 0.26, BD / 2 + 0.3), kutu(0.04, 0.3, 0.6, x + 0.6, 0.26, BD / 2 + 0.3)]));
  const ix = [-2, -1, 0, 1, 2], iskeleG = mergeGeometries([...ix.flatMap((x) => [0.75, 1.15].map((z) => kutu(0.05, KH, 0.05, x, KH / 2, BD / 2 + z))), ...[0.75, 1.15].map((z) => kutu(4.05, 0.05, 0.05, 0, KH * 0.55, BD / 2 + z)), ...[-1, 1].map((k) => new T.BoxGeometry(0.04, 1.4, 0.04).rotateZ(k * 0.78).translate(k * 1.5, KH / 2, BD / 2 + 1.15))]), tahtaG = kutu(4.05, 0.05, 0.45, 0, KH - 0.03, BD / 2 + 0.95);
  const RENK = ["#e98a5b", "#3f8f8a", "#e5b53a", "#5b7fc0"], HARF = ["A", "B", "C", "D"], cizim: T.BufferGeometry[] = [], iskeleM = mat("#8f9aa6"), duvarM = mat("#f6f0e2");
  const blok = YER.map(([x, z, don], i) => { const g = new T.Group(), n = KATLAR[i]!, renk = mat(RENK[i]!); g.position.set(x, 0.05, z); g.rotation.y = don; s.add(g);
    const temel = ekle(kutu(BE + 0.9, 0.16, BD + 0.9, 0, 0.06, 0), beton, g), t0 = 0.14;
    const kat = Array.from({ length: n }, (_, j) => { const a = new T.Group(), b = new T.Group(), c = new T.Group(); for (const o of [a, b, c]) { o.position.y = t0 + j * KH; g.add(o); } ekle(iskeletG, beton, a); ekle(duvarG, duvarM, b); ekle(kusakG, renk, b); [onCam, yanCam, ortaCam].forEach((q, k) => ekle(q, camlar[(i + j * 2 + k) % 3]!, b, false)); if (j) { ekle(balkonG, beyaz, b); ekle(korkG, cam, b, false); } else ekle(mergeGeometries([kutu(1.5, 0.1, 0.8, 0, 0.86, BD / 2 + 0.35), kutu(0.66, 0.74, 0.08, 0, 0.37, BD / 2 + 0.04)]), koyu, b);
      ekle(iskeleG, iskeleM, c); ekle(tahtaG, sari, c);
      cizim.push(kutu(BE, KH, BD, 0, t0 + (j + 0.5) * KH, 0).applyMatrix4(new T.Matrix4().makeRotationY(don).setPosition(x, 0.05, z))); if (j) cizim.push(balkonG.clone().applyMatrix4(new T.Matrix4().makeRotationY(don).multiply(new T.Matrix4().makeTranslation(0, t0 + j * KH, 0)).setPosition(new T.Vector3(0, t0 + j * KH, 0).applyAxisAngle(new T.Vector3(0, 1, 0), don).add(new T.Vector3(x, 0.05, z))))); return { a, b, c }; });
    // Çatı: korkuluk, güneş panelleri, merdiven evi ve bloğun harfi
    const cati = new T.Group(); cati.position.y = t0 + n * KH; g.add(cati); ekle(mergeGeometries([-1, 1].flatMap((k) => [kutu(BE + 0.1, 0.24, 0.12, 0, 0.12, (k * BD) / 2), kutu(0.12, 0.24, BD + 0.1, (k * BE) / 2, 0.12, 0)])), beyaz, cati); ekle(kutu(1, 0.55, 0.9, 0.9, 0.28, -0.5), renk, cati); ekle(mergeGeometries([-1.2, -0.4].flatMap((p) => [-0.7, 0.1].map((q) => new T.BoxGeometry(0.68, 0.05, 0.6).rotateX(0.45).translate(p, 0.22, q)))), mavi, cati);
    const c = document.createElement("canvas"); c.width = c.height = 128; const k = c.getContext("2d")!; k.fillStyle = RENK[i]!; k.fillRect(0, 0, 128, 128); k.fillStyle = "#fff"; k.font = "800 100px system-ui, sans-serif"; k.textAlign = "center"; k.textBaseline = "middle"; k.fillText(HARF[i]!, 64, 70); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; atilacak.push(tx);
    ekle(mergeGeometries([kutu(0.06, 0.5, 0.06, -0.35, 0.25, 1.1), kutu(0.06, 0.5, 0.06, 0.35, 0.25, 1.1)]), koyu, cati); ekle(kutu(1.05, 1.05, 0.1, 0, 0.9, 1.1), renk, cati); const hm = new T.MeshStandardMaterial({ map: tx, roughness: 0.9, emissive: "#ffffff", emissiveMap: tx, emissiveIntensity: 0 }); ekle(new T.PlaneGeometry(1.05, 1.05).translate(0, 0.9, 1.16), hm, cati, false);
    return { g, temel, kat, cati, hm, n, t0, x, z, don }; });
  // Çizim hali
  const cizG = mergeGeometries(cizim.map((g) => g.index ? g.toNonIndexed() : g)), cizM = new T.MeshBasicMaterial({ color: "#2f7fd0", transparent: true, depthWrite: false }), cizL = new T.LineBasicMaterial({ color: "#0f3f7d", transparent: true }), hayal = new T.Group(), kenar = new T.EdgesGeometry(cizG, 40); s.add(hayal); hayal.add(new T.Mesh(cizG, cizM), new T.LineSegments(kenar, cizL));

  // Kule vinçler
  const vinc = ([[-6.4, -4.6, 1], [6.4, -4.6, -1]] as const).map(([x, z, yon]) => { const g = new T.Group(); g.position.set(x, 0, z); s.add(g); ekle(kutu(1.3, 0.3, 1.3, 0, 0.15, 0), beton, g); ekle(kafes(VY, 0.5, 0.66), sari, g); const ust = new T.Group(); ust.position.y = VY; g.add(ust);
    ekle(kafes(5.6, 0.4, 0.56).rotateZ(-Math.PI / 2), sari, ust); ekle(kafes(1.9, 0.4, 0.56).rotateZ(Math.PI / 2), sari, ust); ekle(kafes(1.3, 0.4, 0.6), sari, ust); ekle(kutu(0.6, 0.75, 0.7, -1.7, -0.35, 0), beton, ust); ekle(kutu(0.5, 0.6, 0.5, 0.4, -0.45, 0.4), turuncu, ust); ekle(kutu(0.06, 0.35, 0.4, 0.66, -0.4, 0.4), cam, ust, false);
    ekle(mergeGeometries([[4.4, 1], [-1.6, 1]].map(([u]) => { const l = Math.hypot(u!, 1.1); return new T.BoxGeometry(l, 0.04, 0.04).rotateZ(-Math.sign(u!) * Math.atan2(1.1, Math.abs(u!))).translate(u! / 2, 0.75, 0); })), koyu, ust, false);
    const kanca = new T.Group(); ust.add(kanca); ekle(kutu(0.4, 0.12, 0.4, 0, -0.25, 0), koyu, kanca); const ip = ekle(kutu(0.04, 1, 0.04, 0, -0.5, 0), koyu, kanca, false), yuk = new T.Group(); kanca.add(yuk); ekle(kutu(0.24, 0.24, 0.24), kirmizi, yuk); ekle(yon > 0 ? mergeGeometries([0, 1, 2].map((i) => kutu(1.5, 0.08, 0.12, 0, -0.5 - (i % 2) * 0.09, -0.15 + i * 0.15))) : kutu(1.1, 0.5, 0.14, 0, -0.55, 0), yon > 0 ? turuncu : beyaz, yuk); return { g, ust, kanca, ip, yuk, yon }; });

  // Kepçe, son blok başlayana kadar temel kazar
  const kepce = new T.Group(); kepce.position.set(8.6, 0.05, 0.6); s.add(kepce); ekle(mergeGeometries([-0.5, 0.5].map((z) => kutu(1.9, 0.4, 0.4, 0, 0.22, z))), koyu, kepce); const kUst = new T.Group(); kUst.position.y = 0.45; kepce.add(kUst); ekle(kutu(1.5, 0.65, 1.1, -0.15, 0.38, 0), turuncu, kUst); ekle(kutu(0.7, 0.75, 0.55, 0.3, 0.95, 0.25), cam, kUst); ekle(kutu(0.78, 0.08, 0.63, 0.3, 1.35, 0.25), turuncu, kUst); const bom = new T.Group(); bom.position.set(0.55, 0.5, -0.25); kUst.add(bom); ekle(kutu(1.8, 0.22, 0.2, 0.9, 0, 0), turuncu, bom); const kol = new T.Group(); kol.position.x = 1.75; bom.add(kol); ekle(kutu(1.2, 0.17, 0.17, 0.6, 0, 0), turuncu, kol); ekle(mergeGeometries([kutu(0.42, 0.45, 0.6, 1.2, -0.14, 0)]), koyu, kol); ekle(mergeGeometries([new T.ConeGeometry(0.85, 0.75, 8).translate(11.4, 0.4, 1.7), new T.ConeGeometry(0.6, 0.5, 7).translate(10.5, 0.28, 2.1)]).translate(-8.6, 0, -0.6), mat("#b98a5a"), kepce);

  // Şantiye ofisi, çevre panosu ve malzeme
  const gecici = new T.Group(); s.add(gecici); const ofis = new T.Group(); ofis.position.set(-9.6, 0.04, 2.7); gecici.add(ofis); ekle(kutu(2.9, 1.15, 1.3, 0, 0.6, 0), mavi, ofis); ekle(kutu(3.1, 0.12, 1.5, 0, 1.22, 0), beyaz, ofis); ekle(mergeGeometries([-0.85, 0.05].map((x) => kutu(0.65, 0.42, 0.06, x, 0.72, 0.65))), cam, ofis, false); ekle(kutu(0.45, 0.85, 0.06, 0.95, 0.48, 0.65), beyaz, ofis, false);
  { const p: T.BufferGeometry[][] = [[], []]; for (let i = 0; i < 22; i++) { const x = -11.6 + i * 1.1; if (Math.abs(x + 2.4) < 1.5) continue; p[i % 2]!.push(kutu(1.06, 0.5, 0.06, x, 0.3, 3.72)); } ekle(mergeGeometries(p[0]!), sari, gecici); ekle(mergeGeometries(p[1]!), beyaz, gecici); }
  const palet = Array.from({ length: 12 }, (_, i) => ekle(i % 3 === 1 ? mergeGeometries([0, 1, 2, 3, 4].map((n) => new T.CylinderGeometry(0.08, 0.08, 1, 6).rotateX(Math.PI / 2).translate(-0.32 + n * 0.16, 0, 0))) : kutu(0.8, 0.42, 0.9), i % 3 === 1 ? govde : i % 3 ? beyaz : turuncu, gecici)); palet.forEach((p, i) => p.position.set(3.2 + (i % 3) * 0.98, 0.25 + Math.floor(i / 6) * 0.46, 1.5 + (Math.floor(i / 3) % 2) * 1.1));

  // Site bitince: havuz, park, yürüyüş yolu ve ağaçlar
  const cevre = new T.Group(); cevre.position.y = 0.035; s.add(cevre); ekle(kutu(24.5, 0.03, 9.95, 0, 0.01, -1.3), cim, cevre, false); ekle(mergeGeometries([kutu(1.3, 0.03, 4.4, -2.4, 0.04, 1.6), kutu(17.5, 0.03, 0.9, 0, 0.042, -0.75), kutu(17.5, 0.03, 0.8, 0, 0.041, 3.1)]), mat("#eadfc8"), cevre, false);
  const hx = 1.9, hz = 1.2, suM = mat("#45b7e3", { roughness: 0.3, emissive: "#1f8fd0", emissiveIntensity: 0 }); ekle(mergeGeometries([kutu(5.2, 0.14, 2.9, hx, 0.07, hz)]), beyaz, cevre); const suG = new T.PlaneGeometry(4.7, 2.4, 14, 8).rotateX(-Math.PI / 2).translate(hx, 0.17, hz), suP = suG.getAttribute("position"); ekle(suG, suM, cevre, false);
  ekle(mergeGeometries([0, 1, 2].map((i) => kutu(0.4, 0.12, 0.95, 5 + i * 0.62, 0.14, hz + 0.2))), turuncu, cevre); ekle(mergeGeometries([5.3, 6.5].map((x) => new T.ConeGeometry(0.75, 0.4, 8).translate(x, 1.35, hz - 0.5))), sari, cevre); ekle(mergeGeometries([5.3, 6.5].map((x) => kutu(0.05, 1.2, 0.05, x, 0.6, hz - 0.5))), beyaz, cevre);
  ekle(mergeGeometries([new T.BoxGeometry(1.7, 0.07, 0.5).rotateZ(0.62).translate(-5.9, 0.62, 1.1)]), kirmizi, cevre); ekle(mergeGeometries([kutu(0.6, 0.08, 0.6, -4.95, 1.1, 1.1), ...[-5.2, -4.7].flatMap((x) => [0.85, 1.35].map((z) => kutu(0.07, 1.1, 0.07, x, 0.55, z)))]), mavi, cevre); ekle(mergeGeometries([new T.ConeGeometry(0.55, 0.4, 4).rotateY(Math.PI / 4).translate(-4.95, 1.85, 1.1), ...[-5.2, -4.7].map((x) => kutu(0.05, 0.6, 0.05, x, 1.4, 0.85))]), sari, cevre);
  const salinc = new T.Group(); salinc.position.set(-7.4, 1.35, 1.9); cevre.add(salinc); ekle(mergeGeometries([kutu(1.5, 0.08, 0.08), ...[-0.72, 0.72].flatMap((x) => [-1, 1].map((k) => new T.BoxGeometry(0.07, 1.45, 0.07).rotateX(k * 0.3).translate(x, -0.68, -k * 0.2)))]), turuncu, salinc); const oturak = [-0.35, 0.35].map((x) => { const o = new T.Group(); o.position.x = x; salinc.add(o); ekle(mergeGeometries([kutu(0.03, 0.95, 0.03, -0.14, -0.48, 0), kutu(0.03, 0.95, 0.03, 0.14, -0.48, 0), kutu(0.36, 0.05, 0.2, 0, -0.95, 0)]), koyu, o); return o; });
  const fidan = [[-11.3, 2.6], [-9.4, 2.2], [-0.4, 2.5], [-0.6, 0.1], [8.3, 2.5], [10.2, 2.3], [-6.2, -3.2], [6.2, -3.2], [0, -3.6], [11.6, 1.6]].map(([x, z]) => { const g = new T.Group(); g.position.set(x!, 0, z!); cevre.add(g); agac([[0, 0]], g, 0.9); return g; });

  // Beton mikseri
  const kamyon = new T.Group(); kamyon.rotation.y = Math.PI; s.add(kamyon); ekle(kutu(5, 0.25, 1.3, 0, 0.72, 0), koyu, kamyon); ekle(kutu(1.25, 1.5, 1.45, -2.1, 1.35, 0), mavi, kamyon); ekle(mergeGeometries([kutu(0.06, 0.6, 1.2, -2.74, 1.65, 0), kutu(0.7, 0.5, 1.5, -2.2, 1.65, 0)]), cam, kamyon, false); ekle(kutu(0.1, 0.18, 1.1, -2.76, 0.95, 0), beyaz, kamyon, false);
  const teker = [-2, 0.5, 1.6].flatMap((x) => [-0.62, 0.62].map((z) => { const t = ekle(new T.CylinderGeometry(0.44, 0.44, 0.3, 14).rotateX(Math.PI / 2), koyu, kamyon); t.position.set(x, 0.44, z); ekle(new T.CylinderGeometry(0.2, 0.2, 0.32, 8).rotateX(Math.PI / 2), beton, t, false); return t; }));
  const kazan = new T.Group(); kazan.position.set(0.65, 1.85, 0); kazan.rotation.z = Math.PI / 2 - 0.2; kamyon.add(kazan); const dondur = new T.Group(); kazan.add(dondur); ekle(mergeGeometries([new T.CylinderGeometry(0.88, 0.62, 1.1, 12).translate(0, -0.95, 0), new T.CylinderGeometry(0.88, 0.88, 0.9, 12).translate(0, 0.05, 0), new T.CylinderGeometry(0.42, 0.88, 1.3, 12).translate(0, 1.15, 0)]), beyaz, dondur); ekle(mergeGeometries([0, 1, 2].map((i) => new T.BoxGeometry(0.3, 0.92, 0.1).rotateZ(0.5).translate(0, 0.05, 0.87).rotateY((i * Math.PI * 2) / 3))), turuncu, dondur, false);

  // Site açılınca geçen arabalar ve kuşlar
  const araba = [turuncu, beyaz, mavi, sari].map((m, i) => { const g = new T.Group(); s.add(g); ekle(kutu(1.25, 0.32, 0.62, 0, 0.34, 0), m, g); ekle(kutu(0.66, 0.28, 0.54, -0.05, 0.62, 0), cam, g, false); ekle(mergeGeometries([-0.38, 0.38].flatMap((x) => [-0.3, 0.3].map((z) => new T.CylinderGeometry(0.16, 0.16, 0.1, 10).rotateX(Math.PI / 2).translate(x, 0.16, z)))), koyu, g, false); return { g, i }; });
  const kanat = kutu(0.42, 0.03, 0.16, 0.21, 0, 0), kus = Array.from({ length: 4 }, (_, i) => { const g = new T.Group(); s.add(g); ekle(kutu(0.13, 0.11, 0.38), beyaz, g, false); const k = [0, 1].map((n) => { const o = new T.Group(); o.rotation.y = n * Math.PI; g.add(o); const c = new T.Group(); o.add(c); ekle(kanat, beyaz, c, false); return c; }); return { g, k, i }; });

  // Çalışanlar. Duranlar yükselen blokların en üst katında çalışır.
  const ekip = Array.from({ length: 12 }, (_, i) => ({ ...kisi(i), hiz: 0.35 + (i % 5) * 0.07, faz: i * 2.4, z: [1.2, 0.4, 2, 2.8, 1.6, 2.4][i % 6]!, orta: [-4.5, 0, 0.6, -2, 0, 7][i % 6]!, gen: 1.3 + (i % 3) * 0.3, durgun: i % 3 === 1 })), tepe = new T.Vector3(), yukari = new T.Vector3(0, 1, 0);

  // Gece lambaları
  const lamba = mat("#fff3c9", { emissive: "#ffd98a", emissiveIntensity: 0 }), lx = [-12, -7, 1.2, 6.5, 12]; ekle(mergeGeometries(lx.map((x) => kutu(0.08, 1.7, 0.08, x, 0.85, 3.98))), koyu); ekle(mergeGeometries(lx.map((x) => kutu(0.16, 0.1, 0.5, x, 1.7, 4.15))), lamba, s, false);
  const nokta = ([[-6.5, 2.6, 2.6], [0.5, 2.8, 2.4], [7, 2.6, 2.6]] as const).map(([x, y, z]) => { const l = new T.PointLight("#ffcf80", 0, 12, 1.5); l.position.set(x, y, z); s.add(l); return l; });

  atilacak.push(cizG, cizM, cizL, kenar);
  const d: Hedef = { ...al() };
  return basla((y, t) => {
    const h = al(); for (const k of Object.keys(d) as (keyof Hedef)[]) d[k] = ara(d[k], h[k], y); const g = gun(d.saat), son = cevreIs(d.is);
    camlar.forEach((m, i) => { m.emissiveIntensity = g.gece * camGuc[i]!; }); lamba.emissiveIntensity = g.gece * 1.6; nokta.forEach((l) => { l.intensity = g.gece * 26; }); suM.emissiveIntensity = g.gece * 0.9;
    hayal.visible = d.plan > 0.02; cizM.opacity = d.plan * 0.16; cizL.opacity = Math.min(1, d.plan * 1.1);
    const ust = blok.map((b, i) => { const p = blokIs(d.is, i), kaba = (p / 0.68) * (b.n + 0.5) - 0.5, ince = ((p - 0.26) / 0.7) * b.n; b.temel.visible = p > 0.001; b.temel.scale.y = sik(p * 30, 0.01, 1); b.hm.emissiveIntensity = g.gece * 0.7;
      b.kat.forEach(({ a, b: w, c }, j) => { uzat(a, sik(kaba - j)); uzat(w, sik(ince - j)); uzat(c, Math.min(sik(kaba - j), 1 - sik((p - 0.88) / 0.07), 1 - sik(ince - b.n * 0.55 - (b.n - 1 - j) * 0.45))); }); goster(b.cati, yum((p - 0.95) / 0.05)); return { p, kat: Math.floor(sik(kaba, 0, b.n)) }; });
    const kur = sik(d.is * 25) * (1 - sik((d.is - 0.9) / 0.04)); vinc.forEach((v, i) => { v.g.visible = kur > 0.02; v.g.scale.set(1, Math.max(0.01, kur), 1); v.ust.rotation.y = (v.yon > 0 ? -0.6 : Math.PI + 0.6) + Math.sin(t * 0.22 + i * 2) * 0.75; v.kanca.position.x = 3.6 + Math.sin(t * 0.3 + i) * 1.1; const ip = 1.1 + (Math.sin(t * 0.4 + i * 1.7) + 1) * 0.35; v.ip.scale.y = ip; v.yuk.position.y = -ip; });
    goster(kepce, 1 - sik((d.is - 0.27) / 0.05)); kUst.rotation.y = -0.5 + Math.sin(t * 0.5) * 0.7; bom.rotation.z = 0.55 + Math.sin(t * 0.9) * 0.18; kol.rotation.z = -1.7 + Math.sin(t * 0.9 + 1) * 0.35;
    uzat(gecici, 1 - sik(son * 3)); palet.forEach((p, i) => goster(p, sik(d.stok * 12 - i)));
    const ac = yum(son * 1.4 - 0.2); cevre.visible = ac > 0.02; cevre.scale.set(1, Math.max(0.01, ac), 1); fidan.forEach((f, i) => goster(f, yum(son * 2.2 - 0.6 - i * 0.06))); oturak.forEach((o, i) => { o.rotation.x = Math.sin(t * 2 + i * 1.4) * 0.5; });
    if (cevre.visible) { for (let i = 0; i < suP.count; i++) suP.setY(i, 0.165 + Math.sin(suP.getX(i) * 2.2 + t * 1.4) * 0.018 + Math.sin(suP.getZ(i) * 2.6 - t) * 0.018); suP.needsUpdate = true; }
    kus.forEach((m) => { const a = t * 0.28 + m.i * 1.5, y = 5.2 + m.i * 0.4; m.g.visible = g.gece < 0.5; m.g.position.set(Math.cos(a) * y, 9.8 + m.i*0.5 + m.i * 0.7 + Math.sin(a * 2) * 0.4, Math.sin(a) * 3.4); m.g.rotation.y = Math.atan2(-Math.sin(a) * y, Math.cos(a) * 3.4); m.k.forEach((k) => { k.rotation.z = Math.sin(t * 7 + m.i) * 0.5 + 0.15; }); });
    const gec = sik(d.is * 50 - 49); araba.forEach(({ g: o, i }) => { const yon = i % 2 ? -1 : 1, x = (((t * 2.1 + i * 6.7) % 27) - 13.5) * yon; o.visible = gec > 0.02; o.position.set(x, 0.05, YZ + yon * 0.6); o.rotation.y = yon > 0 ? 0 : Math.PI; o.scale.setScalar(Math.max(0.01, gec * sik((13.3 - Math.abs(x)) / 0.9, 0.01, 1))); });
    const kmx = ara(-13.5, -3.4, d.kamyon); teker.forEach((w) => { w.rotation.z = kmx / 0.44; }); kamyon.position.set(kmx, 0.04, YZ); goster(kamyon, sik(d.kamyon * 4) * 0.8); dondur.rotation.y = t * 1.3;
    ekip.forEach((e, i) => { const q = sik(d.kisi - i); e.g.visible = q > 0.02; if (!e.g.visible) return; const f = t * e.hiz + e.faz, yon = Math.cos(f), bi = [1, 0, 2, 3][(i - 1) / 3] ?? 0, b = blok[bi]!, u = ust[bi]!, ustte = e.durgun && u.kat > 0 && u.p < 0.9; e.g.scale.setScalar(Math.max(0.01, q) * 0.92);
      if (ustte) { tepe.set(0.9, b.t0 + u.kat * KH + 0.05, 0.85).applyAxisAngle(yukari, b.don); e.g.position.set(b.x + tepe.x, tepe.y, b.z + tepe.z); } else e.g.position.set(e.orta + (e.durgun ? i * 0.35 : Math.sin(f) * e.gen), 0.05, ara(e.z, 3.1 + (i % 3) * 0.12, sik(son * 2))); e.g.rotation.y = e.durgun ? 0.5 * Math.sin(e.faz) : yon > 0 ? Math.PI / 2 : -Math.PI / 2; const sl = e.durgun ? 0 : Math.sin(t * 7 + e.faz) * 0.55 * Math.min(1, Math.abs(yon) * 2); e.bac[0]!.rotation.x = sl; e.bac[1]!.rotation.x = -sl; e.kollar[0]!.rotation.x = e.durgun ? -1.2 + Math.sin(t * 4 + i) * 0.35 : -sl; e.kollar[1]!.rotation.x = e.durgun ? -0.3 : sl; });
    return d;
  });
}
