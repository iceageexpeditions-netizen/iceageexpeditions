import type { NextConfig } from "next";

// Ops accepts photos up to 10 MB plus multipart overhead when Vercel Blob is not connected.
// Videos are links, so nothing larger is ever posted.
const MEDIA_UPLOAD_BODY_LIMIT = "12mb";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // Staff uploads in Vercel Blob (lib/media-blob.ts). Optimizing them saves Blob data transfer.
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/media/**", search: "" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/expeditions/**", search: "" },
    ],
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  experimental: {
    serverActions: {
      bodySizeLimit: MEDIA_UPLOAD_BODY_LIMIT,
    },
    // proxy.ts matches /ops/*, so it buffers every ops Server Action body. Past this limit the
    // body is silently truncated (default 10 MB), which corrupts larger photo uploads.
    proxyClientMaxBodySize: MEDIA_UPLOAD_BODY_LIMIT,
  },
};

export default nextConfig;
