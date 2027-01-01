#!/bin/sh
# Tek başına çalışan deneme sayfası (sunucusuz). Çıktı: onizleme-cikti/
set -e
cd "$(dirname "$0")/../.."; C=onizleme-cikti; rm -rf $C; mkdir $C
npx esbuild araclar/onizleme/giris.tsx --bundle --minify --jsx=automatic --charset=utf8 --define:process.env.NODE_ENV='"production"' --define:process.env.NEXT_PUBLIC_DWG_SERVIS=undefined --define:process.env.NEXT_PUBLIC_DWG_ISCI=undefined --define:process.env.NEXT_PUBLIC_KOK=undefined --outfile=$C/uygulama.js
npx esbuild araclar/onizleme/isci.ts --bundle --minify --format=iife --platform=browser '--external:node:*' --external:module --define:import.meta.url=self.location.href --charset=utf8 --outfile=$C/isci.js
npx @tailwindcss/cli -i apps/web/src/app/globals.css -o $C/stil.css --minify
cp araclar/onizleme/index.html $C/; cp node_modules/@mlightcad/libredwg-web/wasm/libredwg-web.wasm $C/; cp tests/ornekler/kat-plani.dwg $C/kat-plani.dwg.bin
