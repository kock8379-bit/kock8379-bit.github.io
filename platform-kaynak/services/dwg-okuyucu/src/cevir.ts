/**
 * DWG → CadCizim. LibreDWG (GPL-3.0) kullanır; bu klasör bu yüzden ana uygulamadan ayrıdır
 * ve kendi lisansıyla durur. Ana uygulama buraya yalnızca HTTP ile bağlanır.
 */
import { Dwg_File_Type, type LibreDwgEx } from "@mlightcad/libredwg-web";
import type { CadCizim, HamNesne, Kose, Nokta } from "@santiye/core";
import { aynala, daireKoseleri, elipsKoseleri, gecisEgrisi, kenarYayi, splineKoseleri, yayKoseleri, yaziTemizle } from "@santiye/files";

const GECILEN = new Set(["DIMENSION", "POINT", "VIEWPORT", "ATTDEF", "ATTRIB", "LEADER", "MULTILEADER", "XLINE", "RAY", "TOLERANCE", "WIPEOUT", "IMAGE", "SEQEND", "BLOCK", "ENDBLK", "VERTEX_2D"]);

export function dwgOku(kutuphane: LibreDwgEx, veri: ArrayBuffer): CadCizim {
  const imza = new TextDecoder("latin1").decode(new Uint8Array(veri, 0, Math.min(6, veri.byteLength)));
  if (!/^AC\d{4}$|^AC1\.|^AC2\./.test(imza)) throw new Error("Bu dosya DWG değil.");
  const d = kutuphane.dwg_read_data(veri, Dwg_File_Type.DWG);
  if (!d) throw new Error("DWG açılamadı. Dosya bozuk, parolalı veya desteklenmeyen bir sürüm olabilir.");
  try {
    const db = kutuphane.convertEx(d).database;
    if (!db.entities.length && !db.tables.LAYER.entries.length) throw new Error("DWG'nin içi okunamadı. Dosya yarım inmiş veya bozuk olabilir.");
    const atlanan: Record<string, number> = {};
    const cevir = (liste: unknown[], say: boolean) => liste.flatMap((e) => {
      const n = nesne(e as Ham);
      if (n === undefined && say) { const t = (e as Ham).type; atlanan[t] = (atlanan[t] ?? 0) + 1; }
      return n ? [n] : [];
    });
    const bloklar: CadCizim["bloklar"] = {};
    for (const b of db.tables.BLOCK_RECORD.entries as unknown as { name: string; entities?: Ham[]; basePoint?: P }[]) {
      if (/^\*(Model|Paper)_Space/i.test(b.name)) continue;
      bloklar[b.name] = { taban: [b.basePoint?.x ?? 0, b.basePoint?.y ?? 0], nesneler: cevir(b.entities ?? [], false) };
    }
    return {
      birimKodu: Number(db.header.INSUNITS ?? 0),
      katmanlar: db.tables.LAYER.entries.map((k) => ({ ad: k.name, kapali: !!k.off || !!k.frozen })),
      nesneler: cevir(db.entities.filter((e) => !e.isInPaperSpace), true),
      bloklar, atlanan,
    };
  } finally { kutuphane.dwg_free(d); }
}

interface P { x: number; y: number; z?: number }
// Kütüphanenin nesne tipleri çok geniş bir birleşim; burada yalnız okunan alanlar adlandırılır.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ham = { type: string; layer: string; extrusionDirection?: P } & Record<string, any>;

function nesne(e: Ham): HamNesne | null | undefined {
  const n = duz(e);
  return n && (e.extrusionDirection?.z ?? 1) < 0 && e.type !== "LINE" && e.type !== "ELLIPSE" && e.type !== "SPLINE" && e.type !== "MTEXT" ? aynala(n) : n;
}

function duz(e: Ham): HamNesne | null | undefined {
  const katman = e.layer || "0";
  switch (e.type) {
    case "LINE": return { t: "yol", katman, kapali: false, koseler: [[e.startPoint.x, e.startPoint.y, 0], [e.endPoint.x, e.endPoint.y, 0]] };
    case "ARC": return { t: "yol", katman, kapali: false, koseler: yayKoseleri(e.center.x, e.center.y, e.radius, e.startAngle, e.endAngle) };
    case "CIRCLE": return { t: "yol", katman, kapali: true, koseler: daireKoseleri(e.center.x, e.center.y, e.radius) };
    case "ELLIPSE": return { t: "yol", katman, ...elipsKoseleri(e.center.x, e.center.y, e.majorAxisEndPoint.x, e.majorAxisEndPoint.y, e.axisRatio, e.startAngle, e.endAngle) };
    // DWG'de kapalı bayrağı 512, DXF'te 1'dir.
    case "LWPOLYLINE": return { t: "yol", katman, kapali: (e.flag & 513) !== 0, koseler: e.vertices.map((v: P & { bulge?: number }) => [v.x, v.y, v.bulge ?? 0] as Kose) };
    case "POLYLINE2D": case "POLYLINE3D": {
      if (e.flag & 80) return undefined;
      const k = e.vertices.filter((v: { flag?: number }) => !((v.flag ?? 0) & 16)).map((v: P & { bulge?: number }) => [v.x, v.y, v.bulge ?? 0] as Kose);
      return { t: "yol", katman, kapali: (e.flag & 1) === 1, koseler: k };
    }
    case "SPLINE": {
      const kp: Nokta[] = (e.controlPoints ?? []).map((p: P) => [p.x, p.y]), fp: Nokta[] = (e.fitPoints ?? []).map((p: P) => [p.x, p.y]);
      if (kp.length) return { t: "yol", katman, kapali: false, koseler: splineKoseleri(e.degree, e.knots ?? [], kp, e.weights?.length === kp.length ? e.weights : undefined) };
      return fp.length ? { t: "yol", katman, kapali: false, koseler: gecisEgrisi(fp, [e.startTangent?.x ?? 0, e.startTangent?.y ?? 0], [e.endTangent?.x ?? 0, e.endTangent?.y ?? 0]) } : undefined;
    }
    case "TEXT": { const m = yaziTemizle(e.text ?? ""); return m ? { t: "yazi", katman, x: e.startPoint.x, y: e.startPoint.y, metin: m, boy: e.textHeight } : null; }
    case "MTEXT": { const m = yaziTemizle(e.text ?? ""); return m ? { t: "yazi", katman, x: e.insertionPoint.x, y: e.insertionPoint.y, metin: m, boy: e.textHeight } : null; }
    case "INSERT": return { t: "blok", katman, ad: e.name, x: e.insertionPoint.x, y: e.insertionPoint.y, sx: e.xScale, sy: e.yScale, aci: e.rotation, kolon: e.columnCount || 1, satir: e.rowCount || 1, dx: e.columnSpacing || 0, dy: e.rowSpacing || 0 };
    case "HATCH": {
      const sinirlar: Kose[][] = e.boundaryPaths.map((b: Ham) => b.vertices
        ? b.vertices.map((v: P & { bulge?: number }) => [v.x, v.y, v.bulge ?? 0])
        : (b.edges ?? []).flatMap((k: Ham) => kenar(k)));
      return { t: "tarama", katman, sinirlar };
    }
    default: return GECILEN.has(e.type) ? null : undefined;
  }
}

function kenar(k: Record<string, any>): Kose[] { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (k.type === 1) return [[k.start.x, k.start.y, 0]];
  if (k.type === 2) return kenarYayi(k.center.x, k.center.y, k.radius, k.startAngle, k.endAngle, k.isCCW !== false);
  if (k.type === 3) {
    const ccw = k.isCCW !== false, oran = k.lengthOfMinorAxis;
    const e = elipsKoseleri(k.center.x, k.center.y, k.end.x, k.end.y, oran, ccw ? k.startAngle : -k.endAngle, ccw ? k.endAngle : -k.startAngle).koseler;
    return ccw ? e : e.reverse();
  }
  return splineKoseleri(k.degree, k.knots, k.controlPoints.map((p: P) => [p.x, p.y])).slice(0, -1);
}
