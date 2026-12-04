import type { NextConfig } from "next";

/**
 * Where the app lives now (docs/HOSTING.md). Vercel's production address,
 * super-reader-wine.vercel.app, is retired: an old bookmark or home-screen
 * icon pointing there is sent on, path and query kept.
 */
const MOVED_TO = "https://super-reader.cloud.run";

const nextConfig: NextConfig = {
  /**
   * Only Vercel's production build redirects. Vercel previews still serve
   * the branch under review, and the Cloud Run image never sets VERCEL_ENV.
   * Temporary, not permanent: a browser would remember a permanent one for
   * good, and the address may yet change again.
   */
  async redirects() {
    if (process.env.VERCEL_ENV !== "production") return [];
    return [{ source: "/:path*", destination: `${MOVED_TO}/:path*`, permanent: false }];
  },
  /**
   * The container build (Dockerfile, for Google Cloud Run) asks for a
   * standalone server: only the files the app needs, in one folder, run with
   * `node server.js`. Vercel builds its own way and is left to it.
   */
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  images: { unoptimized: true },
  /**
   * pdf.js resolves its worker relative to its own file on disk. Bundled into
   * a server chunk that path no longer exists, and reading a PDF fails with
   * "Setting up fake worker failed"; left external, it is required from
   * node_modules at runtime and resolves normally.
   */
  serverExternalPackages: ["pdfjs-dist"],
  /**
   * ...and the worker has to be traced into the function explicitly. It is
   * only ever imported dynamically, so nothing static points at it and file
   * tracing leaves it out: PDFs then fail in the deployed app while working
   * under `next start`, which has the whole of node_modules on disk.
   */
  /**
   * Basic hardening for every page: never framed by another site (no
   * clickjacking a sign-in or a restore), no MIME sniffing, no full URLs
   * leaked as referrers, and no device features this app never uses.
   */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          /**
           * The parts of a Content-Security-Policy that cannot break a page:
           * no <base> rewriting where links resolve, no plugins, no form
           * posting off-site, and the same no-framing rule for browsers that
           * read CSP rather than X-Frame-Options. Scripts are left alone —
           * Next's inline bootstrap would need nonces on every page.
           */
          {
            key: "Content-Security-Policy",
            value: "base-uri 'self'; object-src 'none'; form-action 'self'; frame-ancestors 'none'",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
    ];
  },
  outputFileTracingIncludes: {
    "/api/article": ["./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"],
  },
};

export default nextConfig;
