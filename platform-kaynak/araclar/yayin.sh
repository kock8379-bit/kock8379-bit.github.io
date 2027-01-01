#!/bin/sh
# Siteyi alt klasörde yayına hazırlar. Kullanım: sh araclar/yayin.sh /platform HEDEF_KLASOR
# DWG okuyucuyu (GPL-3.0) siteye koyar; bu yüzden kaynak kodu da yayınlanmalıdır.
set -e
KOK="$1"; HEDEF="$(realpath -m "$2")"; cd "$(dirname "$0")/.."
sh araclar/onizleme/derle.sh >/dev/null 2>&1
(cd apps/web && NEXT_PUBLIC_KOK="$KOK" NEXT_PUBLIC_DWG_ISCI="$KOK/okuyucu" npx next build)
mkdir -p "$HEDEF"; cp -r apps/web/out/. "$HEDEF"/
mkdir -p "$HEDEF/okuyucu"; cp onizleme-cikti/isci.js onizleme-cikti/libredwg-web.wasm "$HEDEF/okuyucu/"; cp tests/ornekler/kat-plani.dwg "$HEDEF/okuyucu/"
