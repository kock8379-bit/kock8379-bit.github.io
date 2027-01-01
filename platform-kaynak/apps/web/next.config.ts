import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export", // GitHub Pages ve Capacitor aynı çıktıyı kullanır
  basePath: process.env.NEXT_PUBLIC_KOK || undefined, // alt klasörde yayın için, örn. /santiye
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ["@santiye/core", "@santiye/files", "@santiye/data"],
  turbopack: { root: path.resolve(import.meta.dirname, "../..") },
};
export default config;
