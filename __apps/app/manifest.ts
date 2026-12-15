import type { MetadataRoute } from "next";
import { SITE_DESC } from "@/data/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cakra Tools & Portfolio",
    short_name: "Cakra Tools",
    description: SITE_DESC,
    start_url: "/tools/",
    scope: "/",
    display: "standalone",
    background_color: "#F6F5F0",
    theme_color: "#111111",
    lang: "id",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
