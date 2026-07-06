"use server";

import { headers } from "next/headers";
import { getPrisma } from "@/lib/db/prisma";

export async function recordClickAction(linkId: string) {
  const link = await getPrisma().link.findUnique({
    where: { id: linkId },
    select: { userId: true },
  });
  if (!link) return;

  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    null;

  await getPrisma().click.create({
    data: {
      linkId,
      userId: link.userId,
      ipAddress: ip,
      country: headerStore.get("x-vercel-ip-country"),
      city: headerStore.get("x-vercel-ip-city"),
    },
  });
}
