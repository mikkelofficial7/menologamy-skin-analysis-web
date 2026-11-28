import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

// The real image hosts present across the full 24,941-row product catalog
// (sociolla_products.csv, 2026-10-29 reimport), verified via
// lib/rag/image-url.ts's extraction logic against every image_url value.
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.soco.id" },
      { protocol: "https", hostname: "s3-ap-southeast-1.amazonaws.com" },
      { protocol: "https", hostname: "soc-newplatform.s3.ap-southeast-1.amazonaws.com" },
      { protocol: "https", hostname: "id.laneige.com" },
      { protocol: "https", hostname: "www.mirai-skin.com" },
      { protocol: "https", hostname: "m.media-amazon.com" },
      { protocol: "https", hostname: "id-live-01.slatic.net" },
      { protocol: "https", hostname: "encrypted-tbn0.gstatic.com" },
      { protocol: "https", hostname: "id.timephoria.com" },
      { protocol: "https", hostname: "guardianindonesia.co.id" },
    ],
  },
};

export default withNextIntl(nextConfig);
