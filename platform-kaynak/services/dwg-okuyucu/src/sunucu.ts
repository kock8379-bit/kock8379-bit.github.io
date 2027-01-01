/** POST /oku  (gövde: DWG dosyası)  →  CadCizim JSON. Dosya diske yazılmaz. */
import { createServer } from "node:http";
import { LibreDwg } from "@mlightcad/libredwg-web";
import { dwgOku } from "./cevir.ts";

const PORT = Number(process.env.PORT ?? 8787), SINIR = 40 * 1024 * 1024;
const IZINLI = (process.env.IZINLI_SITE ?? "http://localhost:3000").split(",");

createServer(async (ist, yan) => {
  const site = ist.headers.origin;
  if (site && IZINLI.includes(site)) { yan.setHeader("Access-Control-Allow-Origin", site); yan.setHeader("Vary", "Origin"); yan.setHeader("Access-Control-Allow-Headers", "content-type"); }
  const json = (kod: number, v: unknown) => { yan.writeHead(kod, { "content-type": "application/json; charset=utf-8" }); yan.end(JSON.stringify(v)); };
  if (ist.method === "OPTIONS") { yan.writeHead(204); yan.end(); return; }
  if (ist.method !== "POST" || ist.url !== "/oku") return json(404, { hata: "Bulunamadı." });
  try {
    const parca: Buffer[] = [];
    let boy = 0;
    for await (const p of ist) { boy += p.length; if (boy > SINIR) { json(413, { hata: "Dosya 40 MB'tan büyük." }); ist.destroy(); return; } parca.push(p as Buffer); }
    const b = Buffer.concat(parca);
    // Her istekte yeni örnek: bozuk bir dosya sonraki kullanıcıyı etkilemesin.
    const k = await LibreDwg.create();
    json(200, dwgOku(k, b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer));
  } catch (h) { json(422, { hata: h instanceof Error ? h.message : "Dosya okunamadı." }); }
}).listen(PORT, () => console.log(`DWG okuyucu: http://localhost:${PORT}`));
