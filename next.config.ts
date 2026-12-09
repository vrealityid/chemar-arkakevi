import type { NextConfig } from "next";

const isWorksheet = process.env.NEXT_PUBLIC_VARIANT === "worksheet";

const nextConfig: NextConfig = {
  experimental: {
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  async headers() {
    const baseHeaders = [
      {
        key: "Content-Security-Policy",
        value: "frame-ancestors *",
      },
      {
        key: "Permissions-Policy",
        value: "camera=*, xr-spatial-tracking=*, fullscreen=*",
      },
    ];
    if (isWorksheet) {
      baseHeaders.push({
        key: "X-Robots-Tag",
        value: "noindex, nofollow",
      });
    }
    return [
      {
        source: "/(.*)",
        headers: baseHeaders,
      },
    ];
  },
};

export default nextConfig;
