import type { MetadataRoute } from "next";
import { READY_TOOLS } from "@/data/tools";
import { SITE_URL } from "@/data/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/tools/`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...READY_TOOLS.map((t) => ({
      url: `${SITE_URL}${t.href}/`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
