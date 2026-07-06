import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPrisma } from "@/lib/db/prisma";
import { checkAnalyticsRateLimit } from "@/lib/security/analytics-rate-limit";

const schema = z.object({ userId: z.string().min(1).max(128) });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const rateCheck = await checkAnalyticsRateLimit(`view:${parsed.data.userId}`);
  if (!rateCheck.allowed) {
    if (rateCheck.reason === "bot") {
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const user = await getPrisma().user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true },
  });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const headerStore = await headers();
  try {
    await getPrisma().profileView.create({
      data: {
        userId: parsed.data.userId,
        ipAddress:
          headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          headerStore.get("x-real-ip"),
        country: headerStore.get("x-vercel-ip-country"),
        city: headerStore.get("x-vercel-ip-city"),
      },
    });
  } catch {
    return NextResponse.json({ error: "View not recorded" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
