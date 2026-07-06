import type { MetadataRoute } from "next";
import { getBaseUrl } from "@/lib/utils/url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();
  const entries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];

  try {
    const { getPrisma } = await import("@/lib/db/prisma");
    const users = await getPrisma().user.findMany({
      where: { active: true },
      select: { username: true, createdAt: true },
    });

    for (const user of users) {
      entries.push({
        url: `${baseUrl}/u/${user.username}`,
        lastModified: new Date(user.createdAt),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      });
    }
  } catch {
    // sitemap available without user pages when DB is unreachable
  }

  return entries;
}
