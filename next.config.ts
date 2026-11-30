import type { NextConfig } from "next";
const remotePatterns = process.env.STORAGE_PUBLIC_URL
  ? [
      {
        protocol: "https" as const,
        hostname: new URL(process.env.STORAGE_PUBLIC_URL).hostname,
        pathname: "/**",
      },
    ]
  : [];
const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: { remotePatterns },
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
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(process.env.APP_URL?.startsWith("https:")
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains",
                },
              ]
            : []),
          {
            key: "Content-Security-Policy",
            value: `default-src 'self'; script-src 'self' 'unsafe-inline' https://checkout.razorpay.com ${process.env.NODE_ENV === "development" ? "'unsafe-eval'" : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.razorpay.com ${process.env.STORAGE_PUBLIC_URL ? new URL(process.env.STORAGE_PUBLIC_URL).origin : ""}; font-src 'self'; connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com ${process.env.NODE_ENV === "development" ? "ws: wss:" : ""}; frame-src https://api.razorpay.com https://checkout.razorpay.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`,
          },
        ],
      },
    ];
  },
};
export default config;
