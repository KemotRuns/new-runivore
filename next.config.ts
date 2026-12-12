import type { NextConfig } from "next";

// Static export: Netlify serves the out/ folder. Redirects live in public/_redirects,
// generated from data/redirects.csv by scripts/build-redirects.ts.
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default config;
