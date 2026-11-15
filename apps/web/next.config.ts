import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    useTypeScriptCli: true,
  },
  // my Iphone
  allowedDevOrigins: ["127.0.0.1", "192.168.1.73"],
  // Uncomment for static export (GitHub Pages, etc.):
  // output: "export",
  transpilePackages: ["nuartz"],
  serverExternalPackages: [
    "@beoe/rehype-graphviz",
    "@beoe/rehype-d2",
    "@beoe/rehype-code-hook",
    "@beoe/rehype-code-hook-img",
    "@hpcc-js/wasm",
    "@node-rs/xxhash",
    "node-datachannel",
    "@libp2p/webrtc",
  ],
};

export default nextConfig;
