import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // This app lives in a subfolder of a repo that has its own lockfile.
  outputFileTracingRoot: path.join(__dirname),
};
export default nextConfig;
