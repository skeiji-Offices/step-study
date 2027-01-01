import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const ENGLISH_APP_URL = (
  process.env.ENGLISH_APP_URL ||
  (isProd ? "https://step-english-teal.vercel.app" : "http://localhost:3002")
).replace(/\/+$/, "");

const SYAKAI_APP_URL = (
  process.env.SYAKAI_APP_URL ||
  process.env.SOCIAL_APP_URL ||
  (isProd ? "https://step-syakai.vercel.app" : "http://localhost:3001")
).replace(/\/+$/, "");

const SUGAKU_APP_URL = (
  process.env.SUGAKU_APP_URL ||
  (isProd ? "https://step-sugaku.vercel.app" : "http://localhost:3003")
).replace(/\/+$/, "");

const KOKUGO_APP_URL = (
  process.env.KOKUGO_APP_URL ||
  (isProd ? "https://step-kokugo.vercel.app" : "http://localhost:3004")
).replace(/\/+$/, "");

const RIKA_APP_URL = (
  process.env.RIKA_APP_URL ||
  (isProd ? "https://step-rika.vercel.app" : "http://localhost:3005")
).replace(/\/+$/, "");

const cspDirectives = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"} https://apis.google.com https://www.gstatic.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://lh3.googleusercontent.com https://*.googleusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://step-english-84431.firebaseapp.com",
  "frame-src 'self' https://step-english-84431.firebaseapp.com https://accounts.google.com https://*.firebaseapp.com",
  "media-src 'self' blob: data:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  async rewrites() {
    return [
      {
        source: "/english",
        destination: `${ENGLISH_APP_URL}/english`,
      },
      {
        source: "/english/:path*",
        destination: `${ENGLISH_APP_URL}/english/:path*`,
      },
      {
        source: "/syakai",
        destination: `${SYAKAI_APP_URL}/syakai`,
      },
      {
        source: "/syakai/:path*",
        destination: `${SYAKAI_APP_URL}/syakai/:path*`,
      },
      {
        source: "/sugaku",
        destination: `${SUGAKU_APP_URL}/sugaku`,
      },
      {
        source: "/sugaku/:path*",
        destination: `${SUGAKU_APP_URL}/sugaku/:path*`,
      },
      {
        source: "/kokugo",
        destination: `${KOKUGO_APP_URL}/kokugo`,
      },
      {
        source: "/kokugo/:path*",
        destination: `${KOKUGO_APP_URL}/kokugo/:path*`,
      },
      {
        source: "/rika",
        destination: `${RIKA_APP_URL}/rika`,
      },
      {
        source: "/rika/:path*",
        destination: `${RIKA_APP_URL}/rika/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
          { key: "Content-Security-Policy", value: cspDirectives },
        ],
      },
    ];
  },
};

export default nextConfig;
