import { getPrisma } from "@/lib/db/prisma";

export type ProfileAnalyticsSummary = {
  views: number;
  totalClicks: number;
  ctr: number;
  topLink: {
    id: string;
    title: string;
    clicks: number;
    icon: string | null;
    icone: string | null;
    iconBlob: string | null;
    isCustomIcon: boolean;
  } | null;
  topSocials: Array<{
    id: string;
    title: string;
    clicks: number;
    icon: string | null;
    icone: string | null;
    iconBlob: string | null;
    isCustomIcon: boolean;
  }>;
  lastSevenDays: Array<{ date: string; label: string; views: number }>;
  clicksByLink: Array<{ id: string; title: string; clicks: number }>;
};

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export async function getProfileAnalyticsSummary(
  userId: string,
): Promise<ProfileAnalyticsSummary> {
  const prisma = getPrisma();
  const today = startOfUtcDay(new Date());
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setUTCDate(today.getUTCDate() - 6);

  const [views, totalClicks, recentViews, clickGroups, socialGroups, links] =
    await Promise.all([
      prisma.profileView.count({ where: { userId } }),
      prisma.click.count({ where: { userId } }),
      prisma.profileView.findMany({
        where: { userId, createdAt: { gte: sevenDaysAgo } },
        select: { createdAt: true },
      }),
      prisma.click.groupBy({
        by: ["linkId"],
        where: { userId },
        _count: { _all: true },
        orderBy: { _count: { linkId: "desc" } },
        take: 5,
      }),
      prisma.click.groupBy({
        by: ["linkId"],
        where: { userId, eventType: "social_click" },
        _count: { _all: true },
        orderBy: { _count: { linkId: "desc" } },
        take: 3,
      }),
      prisma.link.findMany({
        where: { userId },
        select: {
          id: true,
          title: true,
          icon: true,
          icone: true,
          iconBlob: true,
          isCustomIcon: true,
        },
      }),
    ]);

  const linksById = new Map(links.map((link) => [link.id, link]));
  const dailyCounts = new Map<string, number>();
  for (const view of recentViews) {
    const key = view.createdAt.toISOString().slice(0, 10);
    dailyCounts.set(key, (dailyCounts.get(key) ?? 0) + 1);
  }

  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(sevenDaysAgo);
    date.setUTCDate(sevenDaysAgo.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return {
      date: key,
      label: new Intl.DateTimeFormat("pt-BR", {
        weekday: "short",
        timeZone: "UTC",
      })
        .format(date)
        .replace(".", ""),
      views: dailyCounts.get(key) ?? 0,
    };
  });

  const rankedLinks = clickGroups.flatMap((group) => {
    const link = linksById.get(group.linkId);
    return link ? [{ ...link, clicks: group._count._all }] : [];
  });
  const topSocials = socialGroups.flatMap((group) => {
    const link = linksById.get(group.linkId);
    return link ? [{ ...link, clicks: group._count._all }] : [];
  });

  return {
    views,
    totalClicks,
    ctr: views > 0 ? Number(((totalClicks / views) * 100).toFixed(1)) : 0,
    topLink: rankedLinks[0] ?? null,
    topSocials,
    lastSevenDays,
    clicksByLink: rankedLinks.map(({ id, title, clicks }) => ({
      id,
      title,
      clicks,
    })),
  };
}
