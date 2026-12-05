import type { NextConfig } from "next";
import path from "node:path";

// `npm run export` builds a plain static site in `out/` for shared hosting (e.g. Hostinger hPanel).
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  // This app lives in a subfolder of a repo that has its own lockfile.
  outputFileTracingRoot: path.join(__dirname),
  ...(staticExport ? { output: "export" as const, trailingSlash: true } : {}),
};
export default nextConfig;
