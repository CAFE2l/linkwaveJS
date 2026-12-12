import { redirect } from "next/navigation";
import FullDashboard from "@/components/customize/FullDashboard";
import { getCurrentUser } from "@/lib/firebase/auth-server";
import { getPrisma } from "@/lib/db/prisma";
import { ensureUserRecord } from "@/lib/db/upsert-user";
import { ThemeProvider } from "@/components/landing/theme-provider";
import { BlobBackground } from "@/components/landing/blob-background";
import { listIconsAction, type IconInfo } from "@/lib/actions/icons";
import { VerifyEmailBanner } from "@/components/dashboard/verify-email-banner";
import type { Link } from "@prisma/client";
import { getProfileAnalyticsSummary } from "@/lib/analytics/profile-summary";

export const metadata = { title: "Dashboard | LinkWave" };

export default async function DashboardPage() {
  const authUser = await getCurrentUser();
  if (!authUser) redirect("/login");

  const record =
    (await getPrisma().user.findUnique({ where: { id: authUser.uid } })) ??
    (await ensureUserRecord(authUser.uid, authUser.email ?? ""));

  const profile = await getPrisma().profile.findFirst({
    where: { userId: authUser.uid },
    select: { bio: true },
  });
  const rawLinks: Link[] = await getPrisma().link.findMany({
    where: { userId: authUser.uid },
    orderBy: { orderPosition: "asc" },
  });
  const analytics = await getProfileAnalyticsSummary(authUser.uid);
  const iconsData: IconInfo[] = await listIconsAction();

  const allIcons = iconsData.map((icon: IconInfo) => icon.name);

  const user = {
    id: record.id,
    email: record.email,
    username: record.username,
    name: record.name,
    avatar_url: record.avatarUrl,
    banner_url: record.bannerUrl,
    theme_json: record.themeJson,
    role: record.role,
    active: record.active,
    created_at: record.createdAt.toISOString(),
  };

  const links = rawLinks.map((link: Link) => ({
    id: link.id,
    user_id: link.userId,
    title: link.title,
    url: link.url,
    icon: link.icon,
    icone: link.icone,
    icon_blob: link.iconBlob,
    is_custom_icon: link.isCustomIcon,
    pinned: link.pinned,
    order_position: link.orderPosition,
    created_at: link.createdAt.toISOString(),
  }));

  return (
    <ThemeProvider>
      <div className="min-h-screen landing-bg">
        <BlobBackground />
        <div className="relative z-10">
          <div className="mx-auto max-w-6xl px-4 pt-4">
            <VerifyEmailBanner emailVerified={authUser.email_verified === true} />
          </div>
          <FullDashboard
            initialUser={user}
            initialLinks={links}
            initialClicks={analytics.totalClicks}
            initialAnalytics={analytics}
            initialIcons={allIcons}
            initialBio={profile?.bio ?? ""}
          />
        </div>
      </div>
    </ThemeProvider>
  );
}
