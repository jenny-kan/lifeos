import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Framing policy: by default the app refuses to be embedded in frames
// (clickjacking protection). Set FRAME_ANCESTORS (e.g. "https://*.example.com")
// if you deliberately embed the app in a trusted parent page.
const frameAncestors = process.env.FRAME_ANCESTORS?.trim() || "'none'";

// Content-Security-Policy. Next.js App Router injects inline bootstrap
// scripts, so script-src requires 'unsafe-inline' unless a nonce-based CSP
// is implemented via middleware (documented in docs/SECURITY.md).
// 'unsafe-eval' is only required by the dev server (HMR / refresh).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  // Tailwind CSS and Next.js inline critical styles.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  isDev ? "connect-src 'self' ws: wss:" : "connect-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  `frame-ancestors ${frameAncestors}`,
  // Only enforce HTTPS upgrades outside the dev server.
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // X-Frame-Options cannot express an allowlist; when one is configured the
  // CSP frame-ancestors directive alone governs framing.
  ...(frameAncestors === "'none'" ? [{ key: "X-Frame-Options", value: "DENY" }] : []),
  // HSTS is only meaningful for HTTPS deployments.
  ...(isDev
    ? []
    : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  output: "standalone",
  // Do not advertise the framework via the X-Powered-By header.
  poweredByHeader: false,
  reactStrictMode: true,
  typescript: {
    // Production builds must be type-clean.
    ignoreBuildErrors: false,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
