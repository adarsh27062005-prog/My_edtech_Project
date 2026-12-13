import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Let phones and laptops on the same home/office Wi-Fi open the dev server by IP
  // (private network ranges only). Wi-Fi IPs change, so match the whole range.
  // 127.0.0.1 is this same computer, but Next only trusts the name "localhost" by default,
  // so opening 127.0.0.1:3000 left the page blank.
  allowedDevOrigins: ["127.0.0.1", "10.*.*.*", "192.168.*.*", "172.*.*.*"],
  // Typeface files never change under the same name.
  headers: async () => [{ source: "/fonts/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }],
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
