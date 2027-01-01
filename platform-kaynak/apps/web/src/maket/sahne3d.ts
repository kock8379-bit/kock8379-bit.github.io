/** Şantiye maketi. Bütün parçalar burada koddan üretilir, dışarıdan model dosyası yoktur. */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Hedef } from "./hedef.ts";

/** Yaka üstü, ayağın yeri, tabliye parçası boyu, ayak yüksekliği, suyun yarı genişliği. */
const YU = 2.4, AX = 4.2, PB = 0.7, AY = 9.8, SU = 7;
const kutu = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z);
const mat = (c: string, o: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...o });
const ara = (a: number, b: number, t: number) => a + (b - a) * t, sik = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Günün ışığı: saat, gök üst, gök alt, güneş rengi, güneş gücü, ortam gücü, gece. */
const GUN: [number, string, string, string, number, number, number][] = [
  [0, "#0e1a38", "#2b3c69", "#9fb4ff", 0.7, 0.75, 1], [5, "#1b2850", "#6a5f8c", "#9fb4ff", 0.7, 0.8, 1], [6.5, "#f6b998", "#fdebd3", "#ffc08a", 2.3, 1.5, 0], [8, "#b9def5", "#fdf3df", "#ffe3b8", 2.7, 1.7, 0],
  [12, "#9ed8fb", "#e9f6fd", "#fff6e2", 3, 1.9, 0], [16, "#b5dcf3", "#fdf0d4", "#ffe2ad", 2.8, 1.7, 0], [18, "#f7ba7c", "#fde6bf", "#ffb56b", 2.5, 1.4, 0], [19.3, "#5a4a86", "#e58f78", "#ff9a6b", 1.1, 1, 0.7], [20.5, "#0e1a38", "#2b3c69", "#9fb4ff", 0.7, 0.75, 1], [24, "#0e1a38", "#2b3c69", "#9fb4ff", 0.7, 0.75, 1]];
const r1 = new T.Color(), r2 = new T.Color();
const renk = (a: string, b: string, t: number) => r1.set(a).lerp(r2.set(b), t);
function gun(s: number) { let i = 0; while (i < GUN.length - 2 && s > GUN[i + 1]![0]) i++; const a = GUN[i]!, b = GUN[i + 1]!, t = sik((s - a[0]) / (b[0] - a[0]));
  return { ust: `#${renk(a[1], b[1], t).getHexString()}`, alt: `#${renk(a[2], b[2], t).getHexString()}`, gunes: renk(a[3], b[3], t).getHex(), guc: ara(a[4], b[4], t), ortam: ara(a[5], b[5], t), gece: ara(a[6], b[6], t) }; }

/** Kafes çubuklar: vincin kulesi ve kolu. */
function kafes(boy: number, en: number, adim: number) {
  const g: T.BufferGeometry[] = []; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) g.push(kutu(0.09, boy, 0.09, (x * en) / 2, boy / 2, (z * en) / 2));
  const c = Math.hypot(en, adim), a = Math.atan2(en, adim);
  for (let y = 0, k = 1; y < boy - adim / 2; y += adim, k = -k) { for (const s of [-1, 1]) { g.push(new T.BoxGeometry(0.05, c, 0.05).rotateZ(k * a).translate(0, y + adim / 2, (s * en) / 2), new T.BoxGeometry(0.05, c, 0.05).rotateX(k * a).translate((s * en) / 2, y + adim / 2, 0)); } }
  return mergeGeometries(g);
}

export interface Secenek { /** Kadrajın kayması, tuvalin kesri. Artı x sahneyi sağa, artı y aşağı iter. */ kadraj?: () => { x: number; y: number; olcek: number }; surukle?: boolean; gok?: HTMLElement }
export function maketKur(tuval: HTMLCanvasElement, al: () => Hedef, { kadraj, surukle, gok }: Secenek) {
  const az = matchMedia("(prefers-reduced-motion: reduce)").matches, kucuk = innerWidth < 700;
  const r = new T.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true, powerPreference: "low-power" });
  r.setPixelRatio(Math.min(devicePixelRatio, kucuk ? 1.75 : 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping;
  const s = new T.Scene(), kam = new T.PerspectiveCamera(24, 1, 1, 200);
  const ekle = (g: T.BufferGeometry, m: T.Material, ust: T.Object3D = s, golge = true) => { const x = new T.Mesh(g, m); x.castShadow = golge; x.receiveShadow = true; ust.add(x); return x; };
  const ortam = new T.HemisphereLight("#ffffff", "#d9c6a0", 1.7), gunes = new T.DirectionalLight("#fff", 3); s.add(ortam, gunes, gunes.target);
  gunes.castShadow = true; gunes.shadow.mapSize.setScalar(kucuk ? 1024 : 2048); Object.assign(gunes.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 }); gunes.shadow.bias = -0.0006; gunes.shadow.normalBias = 0.04; gunes.shadow.radius = 4;

  const beton = mat("#c9c5ba"), sari = mat("#f0bf1a"), koyu = mat("#2b2b28"), beyaz = mat("#fbfaf5"), turuncu = mat("#e0702c"), mavi = mat("#2f6fb5"), yesil = mat("#5fae62"), govde = mat("#8a5f3c"), toprak = mat("#dfc593"), cim = mat("#8cc474"), asfalt = mat("#6d6c68"), kirmizi = mat("#d2432f"), cam = mat("#8fd0f0", { roughness: 0.25 });

  // Su ve iki yaka
  ekle(kutu(27, 0.4, 13, 0, -1.6, 0), mat("#7d5a3a")); ekle(kutu(SU * 2, 1.5, 12.98, 0, -0.65, 0), mat("#3291bd"), s, false);
  const suG = new T.PlaneGeometry(SU * 2, 12.98, 22, 20).rotateX(-Math.PI / 2).translate(0, 0.16, 0), suP = suG.getAttribute("position"); ekle(suG, mat("#58bbdf", { roughness: 0.35 }), s, false);
  ekle(mergeGeometries([-1, 1].map((k) => kutu(6.5, YU + 1.3, 13, k * 10.25, (YU - 1.5) / 2, 0))), mat("#b98a5a")); ekle(mergeGeometries([-1, 1].map((k) => kutu(6.7, 0.24, 13.02, k * 10.16, YU - 0.15, 0))), cim);
  ekle(kutu(5.4, 0.06, 4.6, -10, YU, 3.6), toprak, s, false); ekle(mergeGeometries([-1, 1].map((k) => kutu(6.72, 0.06, 2.7, k * 10.16, YU, 0))), asfalt, s, false); ekle(mergeGeometries([-1, 1].flatMap((k) => [0, 1, 2, 3].map((i) => kutu(0.8, 0.02, 0.1, k * (7.8 + i * 1.6), YU + 0.04, 0)))), beyaz, s, false);
  ekle(mergeGeometries(Array.from({ length: 18 }, (_, i) => new T.IcosahedronGeometry(0.32 + ((i * 7) % 5) * 0.11, 0).rotateY(i * 1.3).translate((i % 2 ? 1 : -1) * (6.85 - ((i * 3) % 4) * 0.1), 0.2, -6 + i * 0.7))), mat("#9c9486"));
  // Ağaçlar
  const yer = [[-12.3, -5], [-8.1, -5.4], [-12.6, -2.6], [8.2, -5.3], [12.4, -1.9], [8.1, 2.5], [12.6, 5.4], [8.3, 5.6]] as const;
  ekle(mergeGeometries(yer.map(([x, z], i) => new T.IcosahedronGeometry(0.72 + (i % 3) * 0.14, 1).scale(1, 1.25, 1).translate(x, YU + 1.55, z))), yesil); ekle(mergeGeometries(yer.map(([x, z]) => kutu(0.2, 1, 0.2, x, YU + 0.5, z))), govde);
  // Şantiye ofisi
  const ofis = new T.Group(); ofis.position.set(-10.2, YU, -3.6); s.add(ofis); ekle(kutu(3, 1.35, 1.5, 0, 0.7, 0), mavi, ofis); ekle(kutu(3.2, 0.13, 1.7, 0, 1.43, 0), beyaz, ofis); ekle(mergeGeometries([kutu(0.7, 0.5, 0.06, -0.85, 0.85, 0.75), kutu(0.7, 0.5, 0.06, 0.05, 0.85, 0.75)]), cam, ofis, false); ekle(kutu(0.5, 1, 0.06, 1, 0.55, 0.75), beyaz, ofis, false);
  // Karşı yakadaki köy
  const camlar = [0, 1].map(() => mat("#8fd0f0", { roughness: 0.25, emissive: "#ffc65c", emissiveIntensity: 0 }));
  ([[10.4, -3.9, "#fbf3df", 0], [12.1, -4.6, "#f6c9a8", 1], [10.3, 3.9, "#f8e08a", 1], [12.2, 3.3, "#fbf3df", 0]] as const).forEach(([x, z, c, n]) => { const e = new T.Group(); e.position.set(x, YU, z); s.add(e); ekle(kutu(1.35, 1.15, 1.3, 0, 0.57, 0), mat(c), e); ekle(new T.CylinderGeometry(0.02, 1.12, 0.8, 4).rotateY(Math.PI / 4).translate(0, 1.54, 0), kirmizi, e); ekle(mergeGeometries([kutu(0.3, 0.36, 0.05, -0.36, 0.68, 0.65), kutu(0.3, 0.36, 0.05, 0.36, 0.68, 0.65), kutu(0.05, 0.36, 0.3, -0.68, 0.68, 0)]), camlar[n]!, e, false); ekle(kutu(0.28, 0.6, 0.05, 0, 0.3, 0.65), govde, e, false); });

  // Köprünün parçaları. Aynı parçalardan önce çizim hali, sonra gerçeği kurulur.
  const egik = (a: number, h: number, k: number) => { const g = kutu(0.62, h, 0.5, 0, a + h / 2, 0), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + k * (1.95 - (p.getY(i) / AY) * 1.45)); g.computeVertexNormals(); return g; };
  const PN = 10, ph = AY / PN, ayakG = Array.from({ length: PN }, (_, i) => mergeGeometries([egik(i * ph, ph, 1), egik(i * ph, ph, -1), ...(i === 1 ? [kutu(0.6, 0.4, 3.2, 0, 1.78, 0)] : i === 8 ? [kutu(0.5, 0.45, 1.5, 0, 8.3, 0)] : [])]));
  const parcaG = mergeGeometries([kutu(PB * 0.97, 0.2, 3.2, 0, YU - 0.09, 0), kutu(PB * 0.97, 0.2, 2, 0, YU - 0.28, 0), kutu(PB * 0.97, 0.16, 0.2, 0, YU + 0.08, 1.5), kutu(PB * 0.97, 0.16, 0.2, 0, YU + 0.08, -1.5)]);
  const halatG = (i: number, yon: number) => mergeGeometries([-1, 1].map((k) => { const a = new T.Vector3(0, 9.3 - i * 0.42, k * 0.6), b = new T.Vector3(yon * ((i + 1) * PB - 0.15), YU + 0.1, k * 1.5), f = b.clone().sub(a); return new T.CylinderGeometry(0.035, 0.035, f.length(), 5).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), f.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); }));
  const halatM = mat("#ffffff", { emissive: "#ffd98a", emissiveIntensity: 0 }), griR = new T.Color("#c9c5ba"), sariR = new T.Color("#f0bf1a"), cizim: T.BufferGeometry[] = [];
  const kule = [-1, 1].map((k) => { const x = k * AX; ekle(new T.CylinderGeometry(1, 1.15, 0.9, 10).scale(1, 1, 2.3).translate(x, 0.1, 0), beton);
    const ayak = ayakG.map((g, i) => { const m = mat("#c9c5ba"), o = ekle(g, m); o.position.x = x; cizim.push(g.clone().translate(x, 0, 0)); return { o, m, i }; });
    const parca = Array.from({ length: 6 }, (_, i) => [-k, k].filter((y) => y !== k || i < 4).map((y) => { const o = ekle(parcaG, beton); o.position.x = x + y * (i + 0.5) * PB; cizim.push(parcaG.clone().translate(o.position.x, 0, 0)); return o; }));
    const halat = Array.from({ length: 6 }, (_, i) => { const g = mergeGeometries([halatG(i, 1), halatG(i, -1)]), o = ekle(g, halatM, s, false); o.position.x = x; cizim.push(g.clone().translate(x, 0, 0)); return o; });
    return { ayak, parca, halat }; });
  const cizG = mergeGeometries(cizim.map((g) => g.toNonIndexed())), cizM = new T.MeshBasicMaterial({ color: "#2f7fd0", transparent: true, depthWrite: false }), cizL = new T.LineBasicMaterial({ color: "#0f3f7d", transparent: true }), hayal = new T.Group(), kenar = new T.EdgesGeometry(cizG, 40); s.add(hayal); const hm = new T.Mesh(cizG, cizM); hayal.add(hm, new T.LineSegments(kenar, cizL));
  // Yol, korkuluk ve ışıklar en son gelir
  const yol = ekle(kutu(SU * 2, 0.06, 2.7, 0, YU + 0.03, 0), asfalt, s, false), serit = ekle(mergeGeometries(Array.from({ length: 9 }, (_, i) => kutu(0.8, 0.02, 0.1, -6.4 + i * 1.6, YU + 0.07, 0))), beyaz, s, false), kork = new T.Group(); kork.position.y = YU + 0.14; s.add(kork);
  ekle(mergeGeometries([-1, 1].flatMap((k) => [kutu(SU * 2, 0.06, 0.06, 0, 0.42, k * 1.5), kutu(SU * 2, 0.04, 0.04, 0, 0.24, k * 1.5), ...Array.from({ length: 21 }, (_, i) => kutu(0.05, 0.42, 0.05, -7 + i * 0.7, 0.21, k * 1.5))])), beyaz, kork);
  // Yol kapalıyken iki başta bariyer
  const bariyer = new T.Group(); bariyer.position.y = YU; s.add(bariyer); for (const k of [-1, 1]) { const b: T.BufferGeometry[][] = [[], []]; for (let i = 0; i < 6; i++) b[i % 2]!.push(kutu(0.13, 0.3, 0.48, k * 7.35, 0.5, -1.2 + i * 0.48)); b[0]!.push(kutu(0.3, 0.4, 0.1, k * 7.35, 0.2, -1.1), kutu(0.3, 0.4, 0.1, k * 7.35, 0.2, 1.1)); ekle(mergeGeometries(b[0]!), beyaz, bariyer); ekle(mergeGeometries(b[1]!), kirmizi, bariyer); }

  // Yüzer vinç
  const duba = new T.Group(); s.add(duba); ekle(kutu(3.4, 0.7, 2.6, 0, 0.2, 0), mavi, duba); ekle(kutu(3.5, 0.14, 2.7, 0, 0.6, 0), koyu, duba); ekle(mergeGeometries([-1, 1].flatMap((k) => [-1, 0, 1].map((i) => new T.CylinderGeometry(0.2, 0.2, 0.16, 8).rotateX(Math.PI / 2).translate(i * 1.1, 0.25, k * 1.38)))), koyu, duba);
  const ust = new T.Group(); ust.position.set(0, 0.67, 0.35); duba.add(ust); ekle(kutu(1.5, 0.9, 1.3, 0, 0.5, 0.35), turuncu, ust); ekle(kutu(1.3, 0.7, 0.5, 0, 0.5, 1.1), koyu, ust); ekle(kutu(0.6, 0.85, 0.7, -0.95, 0.55, -0.35), beyaz, ust); ekle(kutu(0.5, 0.45, 0.06, -0.95, 0.7, -0.72), cam, ust, false);
  const BB = 8.6, BA = 0.44, bomU = new T.Vector3(0, Math.cos(BA) * BB + 0.7, -Math.sin(BA) * BB - 0.2); ekle(kafes(BB, 0.5, 0.72).rotateX(-BA).translate(0, 0.7, -0.2), turuncu, ust); { const a = new T.Vector3(0, 1, 1.2), f = bomU.clone().sub(a), l = f.length(); ekle(new T.CylinderGeometry(0.03, 0.03, l, 5).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), f.normalize())).translate(0, (a.y + bomU.y) / 2, (a.z + bomU.z) / 2), koyu, ust, false); }
  const kanca = new T.Group(); kanca.position.copy(bomU); ust.add(kanca); const ip = ekle(kutu(0.05, 1, 0.05, 0, -0.5, 0), koyu, kanca, false), yuk = new T.Group(); kanca.add(yuk); ekle(kutu(0.34, 0.3, 0.34), kirmizi, yuk); const tasinan = ekle(mergeGeometries([kutu(PB, 0.3, 2.4, 0, -0.95, 0), kutu(0.04, 0.8, 0.04, 0, -0.45, 0)]), beton, yuk);
  // Tekne ve martılar
  const tekne = new T.Group(); s.add(tekne); ekle(mergeGeometries([kutu(0.85, 0.36, 1.9, 0, 0.3, 0), new T.CylinderGeometry(0.02, 0.6, 0.7, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(1, 0.42, 1).translate(0, 0.3, 1.28)]), mavi, tekne); ekle(mergeGeometries([kutu(0.6, 0.45, 0.8, 0, 0.7, -0.25), kutu(0.75, 0.07, 1, 0, 0.95, -0.25)]), beyaz, tekne); ekle(kutu(0.18, 0.35, 0.18, 0, 1.15, -0.4), kirmizi, tekne);
  const kanat = kutu(0.42, 0.03, 0.16, 0.21, 0, 0), marti = Array.from({ length: 4 }, (_, i) => { const g = new T.Group(); s.add(g); ekle(kutu(0.13, 0.11, 0.38), beyaz, g, false); const k = [0, 1].map((n) => { const o = new T.Group(); o.rotation.y = n * Math.PI; g.add(o); const c = new T.Group(); o.add(c); ekle(kanat, beyaz, c, false); return c; }); return { g, k, i }; });
  // Köprü açılınca geçen arabalar
  const araba = [turuncu, beyaz, mavi, sari].map((m, i) => { const g = new T.Group(); s.add(g); ekle(kutu(1.25, 0.32, 0.62, 0, 0.34, 0), m, g); ekle(kutu(0.66, 0.28, 0.54, -0.05, 0.62, 0), cam, g, false); ekle(mergeGeometries([-0.38, 0.38].flatMap((x) => [-0.3, 0.3].map((z) => new T.CylinderGeometry(0.16, 0.16, 0.1, 10).rotateX(Math.PI / 2).translate(x, 0.16, z)))), koyu, g, false); return { g, i }; });

  // Malzeme yığını: inşaat demiri ve kalıp
  const palet = Array.from({ length: 12 }, (_, i) => ekle(i % 3 === 1 ? mergeGeometries([0, 1, 2, 3, 4].map((n) => new T.CylinderGeometry(0.08, 0.08, 1.3, 6).rotateX(Math.PI / 2).translate(-0.32 + n * 0.16, 0, 0))) : kutu(0.82, 0.46, 1.1), i % 3 === 1 ? govde : i % 3 ? beyaz : turuncu)); palet.forEach((p, i) => p.position.set(-12.3 + (i % 3) * 1.05, YU + 0.27 + Math.floor(i / 6) * 0.5, 4 + (Math.floor(i / 3) % 2) * 1.35));

  // Beton mikseri
  const kamyon = new T.Group(); kamyon.position.set(-14, YU, 0); kamyon.rotation.y = Math.PI; s.add(kamyon); ekle(kutu(5, 0.25, 1.3, 0, 0.72, 0), koyu, kamyon); ekle(kutu(1.25, 1.5, 1.45, -2.1, 1.35, 0), mavi, kamyon); ekle(mergeGeometries([kutu(0.06, 0.6, 1.2, -2.74, 1.65, 0), kutu(0.7, 0.5, 1.5, -2.2, 1.65, 0)]), cam, kamyon, false); ekle(kutu(0.1, 0.18, 1.1, -2.76, 0.95, 0), beyaz, kamyon, false);
  const teker = [-2, 0.5, 1.6].flatMap((x) => [-0.62, 0.62].map((z) => { const t = ekle(new T.CylinderGeometry(0.44, 0.44, 0.3, 14).rotateX(Math.PI / 2), koyu, kamyon); t.position.set(x, 0.44, z); ekle(new T.CylinderGeometry(0.2, 0.2, 0.32, 8).rotateX(Math.PI / 2), beton, t, false); return t; }));
  const kazan = new T.Group(); kazan.position.set(0.65, 1.85, 0); kazan.rotation.z = Math.PI / 2 - 0.2; kamyon.add(kazan); const dondur = new T.Group(); kazan.add(dondur); ekle(mergeGeometries([new T.CylinderGeometry(0.88, 0.62, 1.1, 12).translate(0, -0.95, 0), new T.CylinderGeometry(0.88, 0.88, 0.9, 12).translate(0, 0.05, 0), new T.CylinderGeometry(0.42, 0.88, 1.3, 12).translate(0, 1.15, 0)]), beyaz, dondur); ekle(mergeGeometries([0, 1, 2].map((i) => new T.BoxGeometry(0.3, 0.92, 0.1).rotateZ(0.5).translate(0, 0.05, 0.87).rotateY((i * Math.PI * 2) / 3))), turuncu, dondur, false);

  // Çalışanlar
  const tenR = ["#eab58c", "#c98d62", "#f1c7a4"], yelek = ["#f0702a", "#a5cf3a", "#2f9fd6"], baretR = [sari, beyaz, mavi];
  const ekip = Array.from({ length: 12 }, (_, i) => { const g = new T.Group(); s.add(g); const bac = [-0.11, 0.11].map((x) => { const b = ekle(kutu(0.17, 0.46, 0.19, 0, -0.23, 0), mat("#33496b"), g); b.position.set(x, 0.48, 0); return b; }); ekle(kutu(0.48, 0.52, 0.3, 0, 0.74, 0), mat(yelek[i % 3]!), g); ekle(mergeGeometries([kutu(0.5, 0.07, 0.32, 0, 0.68, 0)]), beyaz, g, false);
    const kollar = [-0.31, 0.31].map((x) => { const k = ekle(kutu(0.13, 0.48, 0.15, 0, -0.2, 0), mat(yelek[i % 3]!), g); k.position.set(x, 0.96, 0); return k; }); ekle(new T.IcosahedronGeometry(0.2, 2).translate(0, 1.2, 0), mat(tenR[i % 3]!, { flatShading: false }), g); ekle(mergeGeometries([new T.SphereGeometry(0.25, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().translate(0, 1.24, 0), new T.CylinderGeometry(0.31, 0.31, 0.04, 12).toNonIndexed().translate(0, 1.24, 0.04)]), baretR[i % 3]!, g);
    g.scale.setScalar(0); const sira = i % 4; return { g, bac, kollar, hiz: 0.35 + (i % 5) * 0.07, faz: i * 2.4, z: [2, 2.7, -2, 3.2, 2.3, -2.5][i % 6]!, orta: i < 7 ? -8.9 + (i % 3) * 0.5 : 9.6, gen: 0.9 + (i % 3) * 0.25, durgun: i % 3 === 1 }; });

  // Gece lambaları
  const lamba = mat("#fff3c9", { emissive: "#ffd98a", emissiveIntensity: 0 }), nokta: T.PointLight[] = [];
  const direk = (x: number, z: number, ust: T.Object3D, y = 0) => { ekle(kutu(0.08, 1.5, 0.08, x, y + 0.75, z), koyu, ust); ekle(kutu(0.16, 0.1, 0.44, x, y + 1.5, z - Math.sign(z) * 0.14), lamba, ust, false); }; for (const x of [-6, -2, 2, 6]) for (const z of [-1.5, 1.5]) direk(x, z, kork); for (const k of [-1, 1]) direk(k * 9.3, 1.65, s, YU);
  for (const [x, y, z] of [[-9.3, 4.4, 2.4], [9.8, 4.4, 2.2], [0, 4.6, 0]] as const) { const l = new T.PointLight("#ffcf80", 0, 13, 1.5); l.position.set(x, y, z); s.add(l); nokta.push(l); }

  const d: Hedef = { ...al() }; let don = 0, donH = 0, en = 0, boy = 0, acik = true, kare = 0, son = 0, bitti = false; const t0 = performance.now();
  const cerceve = () => { const g = tuval.parentElement!, w = g.clientWidth, h = g.clientHeight; if (!w || !h) return; if (w !== en || h !== boy) { en = w; boy = h; r.setSize(w, h, false); }
    const k = kadraj?.() ?? { x: 0, y: 0, olcek: 1 }, a = w / h; kam.aspect = a; const tn = Math.tan((kam.fov * Math.PI) / 360), uz = Math.max(17.5 / (2 * tn), 30 / (2 * tn * a)) / k.olcek, el = 0.43, ac = d.aci + don;
    kam.position.set(Math.sin(ac) * Math.cos(el) * uz, Math.sin(el) * uz + 4, Math.cos(ac) * Math.cos(el) * uz); kam.far = uz + 60; kam.lookAt(0, 4, 0); if (k.x || k.y) kam.setViewOffset(w, h, -k.x * w, -k.y * h, w, h); else kam.clearViewOffset(); kam.updateProjectionMatrix(); };
  const ciz = (simdi: number) => {
    if (bitti) return; kare = requestAnimationFrame(ciz); if (!acik || simdi - son < 30) return; const dt = Math.min(0.1, (simdi - son) / 1000); son = simdi;
    const h = al(), y = az ? 1 : 1 - Math.exp(-dt * 4.5), t = az ? 0 : (simdi - t0) / 1000; for (const k of Object.keys(d) as (keyof Hedef)[]) d[k] = ara(d[k], h[k], y); don = ara(don, donH, y);
    const g = gun(d.saat); if (gok) gok.style.background = `linear-gradient(${g.ust}, ${g.alt})`;
    gunes.color.setHex(g.gunes); gunes.intensity = g.guc; ortam.intensity = g.ortam; const gp = ((sik(d.saat, 6, 19) - 6) / 13) * Math.PI; gunes.position.set(Math.cos(gp) * 22 * (1 - g.gece) + 12 * g.gece, 10 + Math.sin(gp) * 16, 15); camlar.forEach((m, i) => { m.emissiveIntensity = g.gece * [1.1, 0.8][i]!; }); lamba.emissiveIntensity = g.gece * 1.6; nokta.forEach((l) => { l.intensity = g.gece * 34; });
    for (let i = 0; i < suP.count; i++) { const x = suP.getX(i), z = suP.getZ(i), ic = Math.abs(x) < SU - 0.1 && Math.abs(z) < 6.4; suP.setY(i, ic ? 0.17 + Math.sin(x * 1.3 + t * 1.1) * 0.035 + Math.sin(z * 1.7 - t * 0.9 + x) * 0.035 : 0.115); } suP.needsUpdate = true;
    hayal.visible = d.plan > 0.02; cizM.opacity = d.plan * 0.2; cizL.opacity = Math.min(1, d.plan * 1.1);
    for (const k of kule) { k.ayak.forEach(({ o, m, i }) => { const a = sik(d.ayak * PN - i); o.visible = a > 0.01; o.scale.y = Math.max(0.01, a); o.position.y = (1 - o.scale.y) * i * ph; m.color.copy(griR).lerp(sariR, sik(d.tabliye * PN * 1.25 - i)); });
      k.parca.forEach((l, i) => { const a = sik(d.tabliye * 6 - i), e = a * a * (3 - 2 * a); for (const o of l) { o.visible = a > 0.02; o.position.y = (e - 1) * 1.7; o.scale.z = 0.4 + 0.6 * e; } k.halat[i]!.visible = a > 0.97; }); }
    const bt = sik(d.bitis * 1.6), kb = sik(d.bitis * 2 - 0.8); yol.visible = serit.visible = bt > 0.01; yol.scale.x = serit.scale.x = Math.max(0.01, bt); kork.visible = kb > 0.01; kork.scale.y = Math.max(0.01, kb); bariyer.visible = d.bitis < 0.85; halatM.emissiveIntensity = g.gece * 0.45;
    const cal = 1 - sik(d.tabliye * 6 - 5), uc = AX - sik(d.tabliye * 6, 0.5, 5.5) * PB; duba.position.set(ara(2.4, Math.min(2.4, Math.max(1.5, uc)), cal) + Math.sin(t * 0.3) * 0.12, Math.sin(t * 0.9) * 0.05, ara(5, 4.3, cal)); duba.rotation.z = Math.sin(t * 0.7) * 0.012; { const gt = 1 - sik(d.bitis * 3 - 0.5); duba.visible = gt > 0.02; duba.scale.setScalar(Math.max(0.01, gt)); } ust.rotation.y = ara(-0.9, Math.sin(t * 0.25) * 0.1, cal); const ky = -(bomU.y - 3.2) + Math.sin(t * 0.45) * 0.5; ip.scale.y = -ky; yuk.position.y = ky; tasinan.visible = cal > 0.5;
    const tz = ((t * 0.55 + 4) % 15) - 7.5; tekne.position.set(-1.7, Math.sin(t * 1.4) * 0.04, tz); tekne.scale.setScalar(sik((6 - Math.abs(tz)) / 0.8, 0.01, 1)); tekne.visible = Math.abs(tz) < 6;
    marti.forEach((m) => { const a = t * 0.28 + m.i * 1.5, y = 5.2 + m.i * 0.4; m.g.visible = g.gece < 0.5; m.g.position.set(Math.cos(a) * y, 7.6 + m.i * 0.7 + Math.sin(a * 2) * 0.4, Math.sin(a) * 3.4); m.g.rotation.y = Math.atan2(-Math.sin(a) * y, Math.cos(a) * 3.4); m.k.forEach((k) => { k.rotation.z = Math.sin(t * 7 + m.i) * 0.5 + 0.15; }); });
    const ac = sik(d.bitis * 10 - 9); araba.forEach(({ g: o, i }) => { const yon = i % 2 ? -1 : 1, x = (((t * 2.1 + i * 6.7) % 27) - 13.5) * yon; o.visible = ac > 0.02; o.position.set(x, YU + 0.06, yon * 0.68); o.rotation.y = yon > 0 ? 0 : Math.PI; o.scale.setScalar(Math.max(0.01, ac * sik((13.3 - Math.abs(x)) / 0.9, 0.01, 1))); });
    palet.forEach((p, i) => { const q = sik(d.stok * 12 - i); p.visible = q > 0.02; p.scale.setScalar(Math.max(0.01, q)); });
    const kmx = ara(-14, -10.1, d.kamyon); teker.forEach((w) => { w.rotation.z = kmx / 0.44; }); kamyon.position.x = kmx; kamyon.visible = d.kamyon > 0.03; kamyon.scale.setScalar(Math.max(0.01, sik(d.kamyon * 1.5)) * 0.86); dondur.rotation.y = t * 1.3;
    ekip.forEach((e, i) => { const q = sik(d.kisi - i); e.g.visible = q > 0.02; if (!e.g.visible) return; const f = t * e.hiz + e.faz, yon = Math.cos(f); e.g.scale.setScalar(Math.max(0.01, q) * 1.12); const ustte = e.durgun && i < 5 && d.tabliye > 0.2 && d.bitis < 0.4; e.g.position.set(ustte ? -AX + (i === 1 ? 0.9 : -1) : e.orta + (e.durgun ? 0 : Math.sin(f) * e.gen), YU + 0.03, ustte ? 0.5 : e.z); e.g.rotation.y = e.durgun ? Math.PI + 0.5 * Math.sin(e.faz) : yon > 0 ? Math.PI / 2 : -Math.PI / 2; const sl = e.durgun ? 0 : Math.sin(t * 7 + e.faz) * 0.55 * Math.min(1, Math.abs(yon) * 2); e.bac[0]!.rotation.x = sl; e.bac[1]!.rotation.x = -sl; e.kollar[0]!.rotation.x = e.durgun ? -1.2 + Math.sin(t * 4 + i) * 0.35 : -sl; e.kollar[1]!.rotation.x = e.durgun ? -0.3 : sl; });
    cerceve(); r.render(s, kam);
  };
  const gz = new IntersectionObserver(([e]) => { acik = !!e?.isIntersecting; }); gz.observe(tuval); kare = requestAnimationFrame(ciz);
  let bx = 0, tut = false; const bas = (e: PointerEvent) => { tut = true; bx = e.clientX; tuval.setPointerCapture(e.pointerId); }, git = (e: PointerEvent) => { if (tut) { donH -= (e.clientX - bx) * 0.008; bx = e.clientX; } }, birak = () => { tut = false; };
  if (surukle) { tuval.style.touchAction = "pan-y"; tuval.style.cursor = "grab"; tuval.addEventListener("pointerdown", bas); tuval.addEventListener("pointermove", git); tuval.addEventListener("pointerup", birak); tuval.addEventListener("pointercancel", birak); }
  return () => { bitti = true; cancelAnimationFrame(kare); gz.disconnect(); tuval.removeEventListener("pointerdown", bas); tuval.removeEventListener("pointermove", git); tuval.removeEventListener("pointerup", birak); tuval.removeEventListener("pointercancel", birak); s.traverse((o) => { if (o instanceof T.Mesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: T.Material) => m.dispose()); } }); cizG.dispose(); cizM.dispose(); cizL.dispose(); kenar.dispose(); r.dispose(); };
}
