# Şantiye Platformu

Hazır olan: genel bakış, şantiyeler, poz kütüphanesi, DWG'den metraj, metraj cetveli, puantaj, sözleşme ve hakediş.
Kayıtlar şimdilik tarayıcıda durur; giriş ve ortak veritabanı henüz yok.

## Çalıştırma

```
npm install
npm run servis    # DWG okuyucu, http://localhost:8787
NEXT_PUBLIC_DWG_SERVIS=http://localhost:8787 npm run dev    # site, http://localhost:3000
```

Servis olmadan site yalnızca DXF açar. `npm test` testleri, `npm run build` statik siteyi (`apps/web/out`) üretir.

## Yayın

`sh araclar/yayin.sh /platform HEDEF` siteyi `/platform` adresi için hazırlar ve DWG okuyucuyu içine koyar.

## Klasörler

| Klasör | İş |
|---|---|
| `packages/core` | Metraj hesabı ve çizimden metraj kuralları (`src/cad`) |
| `packages/files` | DXF okuyucu |
| `packages/data` | Kayıt katmanı; şimdilik tarayıcıda saklar |
| `services/dwg-okuyucu` | DWG okuyucu servis (GPL-3.0, LibreDWG) |
| `apps/web` | Next.js arayüzü |
| `araclar/onizleme` | Sunucusuz deneme sayfası; LibreDWG'yi içine gömdüğü için o da GPL-3.0'a tabidir |

## Kuralları değiştirmek

- Katman adından imalat tahmini: `packages/core/src/cad/katman.ts`, `KURALLAR`
- Duvar kalınlığı ve eksen boyu: `packages/core/src/cad/duvar.ts`
- Minha, kolon, mahal, alan kuralları: `packages/core/src/cad/cikar.ts`

## DWG lisansı

LibreDWG GPL-3.0 lisanslıdır. Bu yüzden `services/dwg-okuyucu` ayrı tutulur ve siteye gömülmez.
Satıştan önce bu ayrımı bir hukukçuya onaylat.
