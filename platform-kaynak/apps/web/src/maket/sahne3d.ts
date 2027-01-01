/** Şantiye maketi. Bütün parçalar burada koddan üretilir, dışarıdan model dosyası yoktur. */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { KAT, type Hedef } from "./hedef.ts";

const W = 8, D = 5.6, FH = 1.3, NX = 4, NZ = 3, TABAN = 0.3;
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

  // Zemin tepsisi
  ekle(kutu(25, 0.9, 20, 0, -0.46, 0), mat("#a87c4e")); ekle(kutu(25, 0.12, 20, 0, 0, 0), cim, s, false); ekle(kutu(18, 0.1, 12.6, 0, 0.05, -1.6), toprak, s, false);
  ekle(kutu(25.02, 0.1, 3, 0, 0.05, 7.4), asfalt, s, false); ekle(mergeGeometries(Array.from({ length: 9 }, (_, i) => kutu(1.3, 0.02, 0.12, -11 + i * 2.75, 0.11, 7.4))), beyaz, s, false);
  // Ağaçlar
  const tac = mergeGeometries(([[-11, -8], [-8.4, -8.9], [10.8, -8.2], [11, -4.6], [-11.2, 4.2], [8.2, -9]] as const).map(([x, z], i) => new T.IcosahedronGeometry(0.95 + (i % 3) * 0.18, 1).toNonIndexed().scale(1, 1.25, 1).translate(x, 2.1, z)));
  ekle(tac, yesil); ekle(mergeGeometries(([[-11, -8], [-8.4, -8.9], [10.8, -8.2], [11, -4.6], [-11.2, 4.2], [8.2, -9]] as const).map(([x, z]) => kutu(0.24, 1.3, 0.24, x, 0.65, z))), govde);
  // Bariyerler
  const b1: T.BufferGeometry[] = [], b2: T.BufferGeometry[] = []; for (let i = 0; i < 20; i++) { const x = -8.6 + i * 0.9; if (x > 1.5 && x < 5) continue; (i % 2 ? b1 : b2).push(kutu(0.9, 0.42, 0.14, x, 0.62, 5.45)); b2.push(kutu(0.1, 0.5, 0.3, x, 0.28, 5.45)); } ekle(mergeGeometries(b1), kirmizi); ekle(mergeGeometries(b2), beyaz);
  // Şantiye ofisi ve tabela
  const ofis = new T.Group(); ofis.position.set(-7.2, 0.1, 2.6); ofis.rotation.y = Math.PI / 2; s.add(ofis); ekle(kutu(3.6, 1.55, 1.7, 0, 0.9, 0), mavi, ofis); ekle(kutu(3.8, 0.14, 1.9, 0, 1.74, 0), beyaz, ofis); ekle(mergeGeometries([kutu(0.8, 0.6, 0.06, -0.9, 1.05, 0.86), kutu(0.8, 0.6, 0.06, 0.1, 1.05, 0.86)]), cam, ofis, false); ekle(kutu(0.6, 1.15, 0.06, 1.15, 0.7, 0.86), beyaz, ofis, false);
  // Kum yığını
  ekle(new T.ConeGeometry(1.25, 1.1, 9).translate(7.2, 0.6, -5.2), mat("#e9d08f")); ekle(new T.ConeGeometry(0.85, 0.75, 8).translate(5.7, 0.45, -5.9), mat("#b8b4a8"));

  // Temel ve plan paftası
  ekle(kutu(W + 1, TABAN, D + 1, 0, TABAN / 2, 0), beton);
  const pc = document.createElement("canvas"); pc.width = 720; pc.height = 528; const c = pc.getContext("2d")!; c.fillStyle = "#1f4f8a"; c.fillRect(0, 0, 720, 528); c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 1; for (let i = 0; i <= 720; i += 24) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 528); c.moveTo(0, i); c.lineTo(720, i); c.stroke(); }
  c.strokeStyle = "#fff"; c.lineWidth = 11; c.strokeRect(50, 50, 620, 428); c.lineWidth = 7; for (const [x, y, x2, y2] of [[260, 50, 260, 210], [260, 290, 260, 478], [460, 50, 460, 170], [460, 250, 460, 478], [50, 290, 190, 290], [460, 250, 670, 250], [260, 290, 390, 290]] as const) { c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); }
  c.strokeStyle = "#f6cf3a"; c.lineWidth = 3; for (const [x, y] of [[260, 210], [460, 170]] as const) { c.beginPath(); c.arc(x, y, 76, Math.PI / 2, 0, true); c.stroke(); } c.beginPath(); c.moveTo(50, 505); c.lineTo(670, 505); c.stroke();
  const pt = new T.CanvasTexture(pc); pt.colorSpace = T.SRGBColorSpace; pt.anisotropy = 4; const planM = new T.MeshStandardMaterial({ map: pt, roughness: 0.9, transparent: true }); const plan = ekle(new T.PlaneGeometry(W + 0.9, D + 0.9).rotateX(-Math.PI / 2).translate(0, TABAN + 0.03, 0), planM, s, false);

  // Bina: her kat aynı parçalardan
  const ax = W / NX, bz = D / NZ, isk: T.BufferGeometry[] = [kutu(W + 0.3, 0.16, D + 0.3, 0, FH - 0.08, 0)];
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) isk.push(kutu(0.26, FH - 0.16, 0.26, -W / 2 + i * ax, (FH - 0.16) / 2, -D / 2 + j * bz));
  const dv: T.BufferGeometry[] = [], cr: T.BufferGeometry[] = [], yanan: T.BufferGeometry[][] = [[], [], []];
  const cephe = (en: number, n: number, don: number, uzak: number, tohum: number) => { for (let i = 0; i < n; i++) { const g = en / n, x = -en / 2 + g * (i + 0.5), pw = g * 0.52, ph = 0.66, ya = 0.34, H = FH - 0.16;
    const koy = (l: T.BufferGeometry[], q: T.BufferGeometry) => l.push(q.translate(0, 0, uzak).rotateY(don));
    koy(dv, kutu(g, ya, 0.2, x, ya / 2)); koy(dv, kutu(g, H - ya - ph, 0.2, x, (H + ya + ph) / 2)); for (const k of [-1, 1]) koy(dv, kutu((g - pw) / 2, ph, 0.2, x + (k * (g + pw)) / 4, ya + ph / 2));
    koy(cr, kutu(pw + 0.12, 0.07, 0.3, x, ya)); koy(cr, kutu(0.06, ph, 0.1, x, ya + ph / 2)); koy(yanan[(i * 2 + tohum) % 3]!, kutu(pw, ph, 0.05, x, ya + ph / 2)); } };
  cephe(W, NX, 0, D / 2, 0); cephe(W, NX, Math.PI, D / 2, 1); cephe(D, NZ, Math.PI / 2, W / 2, 2); cephe(D, NZ, -Math.PI / 2, W / 2, 1);
  const iskG = mergeGeometries(isk), dvG = mergeGeometries(dv), crG = mergeGeometries(cr), ynG = yanan.map((x) => mergeGeometries(x));
  const bal = [-1, 1].flatMap((k) => [kutu(1.75, 0.1, 0.85, k * ax * 1.5, 0.03, D / 2 + 0.5), kutu(1.75, 0.07, 0.06, k * ax * 1.5, 0.46, D / 2 + 0.9), ...[-0.84, -0.42, 0, 0.42, 0.84].map((q) => kutu(0.05, 0.42, 0.05, k * ax * 1.5 + q, 0.25, D / 2 + 0.9))]), balG = mergeGeometries(bal);
  const camlar = [0, 1, 2].map(() => mat("#8fd0f0", { roughness: 0.25, emissive: "#ffc65c", emissiveIntensity: 0 }));
  const katlar = Array.from({ length: KAT }, (_, i) => { const y = TABAN + i * FH, k = new T.Group(), du = new T.Group(), bo = new T.Group(); for (const g of [k, du, bo]) { g.position.y = y; s.add(g); }
    const dm = mat("#d8774a"); ekle(iskG, beton, k); ekle(dvG, dm, du); ynG.forEach((g, n) => ekle(g, camlar[(n + i) % 3]!, du, false)); ekle(crG, beyaz, du, false); if (i) ekle(balG, beyaz, bo); return { k, du, bo, dm, boyali: new T.Color(i === 0 ? "#3b6f5b" : i % 2 ? "#fbe9b0" : "#f6d35e"), tugla: new T.Color("#d8774a") }; });
  const cati = new T.Group(); cati.position.y = TABAN + KAT * FH; s.add(cati); ekle(mergeGeometries([kutu(W + 0.3, 0.36, 0.16, 0, 0.18, D / 2 + 0.07), kutu(W + 0.3, 0.36, 0.16, 0, 0.18, -D / 2 - 0.07), kutu(0.16, 0.36, D + 0.3, W / 2 + 0.07, 0.18, 0), kutu(0.16, 0.36, D + 0.3, -W / 2 - 0.07, 0.18, 0), kutu(1.9, 1, 1.5, 2.2, 0.5, -1.2)]), beyaz, cati);
  ekle(mergeGeometries([-2.6, -1.1, 0.4].map((x) => new T.BoxGeometry(1.25, 0.06, 2).rotateX(0.38).translate(x, 0.55, 0.5))), mat("#234a78", { roughness: 0.3 }), cati);

  // Vinç
  const vinc = new T.Group(); vinc.position.set(-6.1, 0.1, -3.6); s.add(vinc); const VB = 11; ekle(kutu(2, 0.4, 2, 0, 0.2, 0), beton, vinc); ekle(kafes(VB, 0.8, 0.85), sari, vinc);
  const kol = new T.Group(); kol.position.y = VB; vinc.add(kol); ekle(kafes(11, 0.6, 0.8).rotateZ(-Math.PI / 2).translate(0.2, 0.3, 0), sari, kol); ekle(kafes(3.6, 0.6, 0.8).rotateZ(Math.PI / 2).translate(-0.2, 0.3, 0), sari, kol); ekle(kafes(2.2, 0.5, 0.7).translate(0, 0.5, 0), sari, kol); ekle(kutu(1.1, 1.3, 1.1, -3.1, 0, 0), koyu, kol); ekle(kutu(0.9, 0.95, 0.85, 0.55, -0.35, 0.65), beyaz, kol); ekle(kutu(0.06, 0.5, 0.62, 1.02, -0.25, 0.65), cam, kol, false); ekle(kutu(0.5, 0.64, 0.64, 11.1, 0.3, 0), kirmizi, kol);
  const halat = (x: number) => { const a = new T.Vector3(0, 2.6, 0), b = new T.Vector3(x, 0.6, 0), l = a.distanceTo(b); ekle(new T.BoxGeometry(0.05, l, 0.05).rotateZ(-Math.atan2(b.x, b.y - a.y)).translate(x / 2, 1.6, 0), koyu, kol, false); }; halat(8); halat(-3);
  const kanca = new T.Group(); kol.add(kanca); const ip = ekle(kutu(0.05, 1, 0.05, 0, -0.5, 0), koyu, kanca, false), yuk = new T.Group(); kanca.add(yuk); ekle(kutu(0.5, 0.3, 0.5, 0, 0, 0), kirmizi, yuk); ekle(mergeGeometries([kutu(1.9, 0.14, 1.1, 0, -1, 0), kutu(1.7, 0.5, 0.9, 0, -0.68, 0)]), turuncu, yuk);

  // Malzeme paletleri
  const palet = Array.from({ length: 12 }, (_, i) => { const p = ekle(kutu(0.95, 0.62, 0.95, 5.9 + (i % 3) * 1.12, 0.42 + Math.floor(i / 6) * 0.66, 0.4 + (Math.floor(i / 3) % 2) * 1.2), i % 3 === 1 ? turuncu : i % 3 ? beyaz : sari); return p; });

  // Beton mikseri
  const kamyon = new T.Group(); kamyon.position.set(20, 0.1, 7.4); s.add(kamyon); ekle(kutu(5, 0.25, 1.3, 0, 0.72, 0), koyu, kamyon); ekle(kutu(1.25, 1.5, 1.45, -2.1, 1.35, 0), mavi, kamyon); ekle(mergeGeometries([kutu(0.06, 0.6, 1.2, -2.74, 1.65, 0), kutu(0.7, 0.5, 1.5, -2.2, 1.65, 0)]), cam, kamyon, false); ekle(kutu(0.1, 0.18, 1.1, -2.76, 0.95, 0), beyaz, kamyon, false);
  const teker = [-2, 0.5, 1.6].flatMap((x) => [-0.62, 0.62].map((z) => { const t = ekle(new T.CylinderGeometry(0.44, 0.44, 0.3, 14).rotateX(Math.PI / 2), koyu, kamyon); t.position.set(x, 0.44, z); ekle(new T.CylinderGeometry(0.2, 0.2, 0.32, 8).rotateX(Math.PI / 2), beton, t, false); return t; }));
  const kazan = new T.Group(); kazan.position.set(0.65, 1.85, 0); kazan.rotation.z = Math.PI / 2 - 0.2; kamyon.add(kazan); const dondur = new T.Group(); kazan.add(dondur); ekle(mergeGeometries([new T.CylinderGeometry(0.88, 0.62, 1.1, 12).translate(0, -0.95, 0), new T.CylinderGeometry(0.88, 0.88, 0.9, 12).translate(0, 0.05, 0), new T.CylinderGeometry(0.42, 0.88, 1.3, 12).translate(0, 1.15, 0)]), beyaz, dondur); ekle(mergeGeometries([0, 1, 2].map((i) => new T.BoxGeometry(0.3, 0.92, 0.1).rotateZ(0.5).translate(0, 0.05, 0.87).rotateY((i * Math.PI * 2) / 3))), turuncu, dondur, false);

  // Çalışanlar
  const tenR = ["#eab58c", "#c98d62", "#f1c7a4"], yelek = ["#f0702a", "#a5cf3a", "#2f9fd6"], baretR = [sari, beyaz, mavi];
  const ekip = Array.from({ length: 12 }, (_, i) => { const g = new T.Group(); s.add(g); const bac = [-0.11, 0.11].map((x) => { const b = ekle(kutu(0.17, 0.46, 0.19, 0, -0.23, 0), mat("#33496b"), g); b.position.set(x, 0.48, 0); return b; }); ekle(kutu(0.48, 0.52, 0.3, 0, 0.74, 0), mat(yelek[i % 3]!), g); ekle(mergeGeometries([kutu(0.5, 0.07, 0.32, 0, 0.68, 0)]), beyaz, g, false);
    const kollar = [-0.31, 0.31].map((x) => { const k = ekle(kutu(0.13, 0.48, 0.15, 0, -0.2, 0), mat(yelek[i % 3]!), g); k.position.set(x, 0.96, 0); return k; }); ekle(new T.IcosahedronGeometry(0.2, 2).translate(0, 1.2, 0), mat(tenR[i % 3]!, { flatShading: false }), g); ekle(mergeGeometries([new T.SphereGeometry(0.25, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().translate(0, 1.24, 0), new T.CylinderGeometry(0.31, 0.31, 0.04, 12).toNonIndexed().translate(0, 1.24, 0.04)]), baretR[i % 3]!, g);
    g.scale.setScalar(0); const sira = i % 4; return { g, bac, kollar, hiz: 0.35 + (i % 5) * 0.07, faz: i * 2.4, z: 3.75 + sira * 0.42, orta: -3.5 + (i * 2.9) % 8, gen: 1.5 + (i % 3) * 0.7, durgun: i % 3 === 1 }; });

  // Gece lambaları
  const lamba = mat("#fff3c9", { emissive: "#ffd98a", emissiveIntensity: 0 }), nokta: T.PointLight[] = []; for (const x of [-9, 9.4]) { ekle(kutu(0.14, 3.6, 0.14, x, 1.9, 5.3), koyu); ekle(kutu(0.7, 0.16, 0.34, x, 3.7, 5.4), lamba, s, false); const l = new T.PointLight("#ffcf80", 0, 14, 1.6); l.position.set(x, 3.4, 5.7); s.add(l); nokta.push(l); }

  const d: Hedef = { ...al() }; let don = 0, donH = 0, en = 0, boy = 0, acik = true, kare = 0, son = 0, bitti = false; const t0 = performance.now();
  const cerceve = () => { const g = tuval.parentElement!, w = g.clientWidth, h = g.clientHeight; if (!w || !h) return; if (w !== en || h !== boy) { en = w; boy = h; r.setSize(w, h, false); }
    const k = kadraj?.() ?? { x: 0, y: 0, olcek: 1 }, a = w / h; kam.aspect = a; const tn = Math.tan((kam.fov * Math.PI) / 360), uz = Math.max(17.5 / (2 * tn), 29 / (2 * tn * a)) / k.olcek, el = 0.43, ac = d.aci + don;
    kam.position.set(Math.sin(ac) * Math.cos(el) * uz, Math.sin(el) * uz + 3.4, Math.cos(ac) * Math.cos(el) * uz); kam.far = uz + 60; kam.lookAt(0, 3.4, 0); if (k.x || k.y) kam.setViewOffset(w, h, -k.x * w, -k.y * h, w, h); else kam.clearViewOffset(); kam.updateProjectionMatrix(); };
  const ciz = (simdi: number) => {
    if (bitti) return; kare = requestAnimationFrame(ciz); if (!acik || simdi - son < 30) return; const dt = Math.min(0.1, (simdi - son) / 1000); son = simdi;
    const h = al(), y = az ? 1 : 1 - Math.exp(-dt * 4.5), t = az ? 0 : (simdi - t0) / 1000; for (const k of Object.keys(d) as (keyof Hedef)[]) d[k] = ara(d[k], h[k], y); don = ara(don, donH, y);
    const g = gun(d.saat); if (gok) gok.style.background = `linear-gradient(${g.ust}, ${g.alt})`;
    gunes.color.setHex(g.gunes); gunes.intensity = g.guc; ortam.intensity = g.ortam; const gp = ((sik(d.saat, 6, 19) - 6) / 13) * Math.PI; gunes.position.set(Math.cos(gp) * 22 * (1 - g.gece) + 12 * g.gece, 10 + Math.sin(gp) * 16, 15); camlar.forEach((m, i) => { m.emissiveIntensity = g.gece * [1.1, 0.9, 0.12][i]!; }); lamba.emissiveIntensity = g.gece * 1.6; nokta.forEach((l) => { l.intensity = g.gece * 60; });
    planM.opacity = d.plan; plan.visible = d.plan > 0.02;
    katlar.forEach((k, i) => { const a = sik(d.kat - i), b = sik(d.duvar - i), e = sik(d.boya - i); k.k.visible = a > 0.01; k.k.scale.y = Math.max(0.01, a); k.du.visible = b > 0.01; k.du.scale.y = Math.max(0.01, b); k.dm.color.copy(k.tugla).lerp(k.boyali, e); k.bo.visible = e > 0.05; k.bo.scale.set(1, 1, Math.max(0.01, e)); });
    const ct = sik(d.boya - KAT + 0.4, 0, 0.4) / 0.4; cati.visible = ct > 0.01; cati.scale.y = Math.max(0.01, ct);
    kol.rotation.y = -0.42 + Math.sin(t * 0.22) * 0.34; const kx = 6.6 + Math.sin(t * 0.31) * 1.7, ustY = TABAN + Math.max(d.kat, 1) * FH + 1.9 + (1 - Math.min(1, d.kisi)) * sik(d.kat - 1) * 2, ky = Math.min(-1.2, ustY - VB - 0.1 + Math.sin(t * 0.5) * 0.35); kanca.position.x = kx; ip.scale.y = -ky; yuk.position.y = ky; 
    palet.forEach((p, i) => { const q = sik(d.stok * 12 - i); p.visible = q > 0.02; p.scale.setScalar(Math.max(0.01, q)); });
    const kmx = ara(21, 3.3, d.kamyon); teker.forEach((w) => { w.rotation.z = -kmx / 0.44; }); kamyon.position.x = kmx; kamyon.visible = kmx < 15 || kmx < 11.5; kamyon.scale.setScalar(sik((15 - kmx) / 3, 0.01, 1)); dondur.rotation.y = t * 1.3;
    ekip.forEach((e, i) => { const q = sik(d.kisi - i); e.g.visible = q > 0.02; if (!e.g.visible) return; const f = t * e.hiz + e.faz, yon = Math.cos(f); e.g.scale.setScalar(Math.max(0.01, q) * 1.12); e.g.position.set(e.orta + (e.durgun ? 0 : Math.sin(f) * e.gen), 0.1, e.z); e.g.rotation.y = e.durgun ? Math.PI + 0.5 * Math.sin(e.faz) : yon > 0 ? Math.PI / 2 : -Math.PI / 2; const sl = e.durgun ? 0 : Math.sin(t * 7 + e.faz) * 0.55 * Math.min(1, Math.abs(yon) * 2); e.bac[0]!.rotation.x = sl; e.bac[1]!.rotation.x = -sl; e.kollar[0]!.rotation.x = e.durgun ? -1.2 + Math.sin(t * 4 + i) * 0.35 : -sl; e.kollar[1]!.rotation.x = e.durgun ? -0.3 : sl; });
    cerceve(); r.render(s, kam);
  };
  const gz = new IntersectionObserver(([e]) => { acik = !!e?.isIntersecting; }); gz.observe(tuval); kare = requestAnimationFrame(ciz);
  let bx = 0, tut = false; const bas = (e: PointerEvent) => { tut = true; bx = e.clientX; tuval.setPointerCapture(e.pointerId); }, git = (e: PointerEvent) => { if (tut) { donH -= (e.clientX - bx) * 0.008; bx = e.clientX; } }, birak = () => { tut = false; };
  if (surukle) { tuval.style.touchAction = "pan-y"; tuval.style.cursor = "grab"; tuval.addEventListener("pointerdown", bas); tuval.addEventListener("pointermove", git); tuval.addEventListener("pointerup", birak); tuval.addEventListener("pointercancel", birak); }
  return () => { bitti = true; cancelAnimationFrame(kare); gz.disconnect(); tuval.removeEventListener("pointerdown", bas); tuval.removeEventListener("pointermove", git); tuval.removeEventListener("pointerup", birak); tuval.removeEventListener("pointercancel", birak); s.traverse((o) => { if (o instanceof T.Mesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: T.Material) => m.dispose()); } }); pt.dispose(); r.dispose(); };
}
