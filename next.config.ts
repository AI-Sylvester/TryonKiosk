import os from "node:os";
import type { NextConfig } from "next";

function getLocalNetworkHosts(): string[] {
  const hosts = new Set<string>(["localhost", "127.0.0.1", "192.168.1.24"]);
  const nets = os.networkInterfaces();
  for (const entries of Object.values(nets)) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal && entry.address) {
        hosts.add(entry.address);
      }
    }
  }
  return Array.from(hosts);
}

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: getLocalNetworkHosts(),
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
