import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  headers: () => [
    {
      // Token link kelola ada setelah "#", jadi tidak pernah sampai ke server.
      // Halamannya tetap tidak boleh disimpan, diindeks, atau dibingkai.
      source: "/kelola/:sisa*",
      headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        { key: "X-Frame-Options", value: "DENY" },
      ],
    },
    {
      // Token ada di alamat, jadi jangan ikut terkirim ke situs lain atau diindeks.
      source: "/:jalur(t|g)/:sisa*",
      headers: [
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "X-Frame-Options", value: "DENY" },
      ],
    },
  ],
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
