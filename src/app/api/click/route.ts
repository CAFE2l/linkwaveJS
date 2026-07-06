import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPrisma } from "@/lib/db/prisma";
import { checkAnalyticsRateLimit } from "@/lib/security/analytics-rate-limit";

const schema = z.object({
  linkId: z.string().uuid(),
  eventType: z.enum(["link_click", "social_click"]).default("link_click"),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const rateCheck = await checkAnalyticsRateLimit(`click:${parsed.data.linkId}`);
  if (!rateCheck.allowed) {
    if (rateCheck.reason === "bot") {
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const link = await getPrisma().link.findUnique({
    where: { id: parsed.data.linkId },
    select: { userId: true },
  });
  if (!link) {
    return NextResponse.json({ error: "Link not found" }, { status: 404 });
  }

  const headerStore = await headers();
  try {
    await getPrisma().click.create({
      data: {
        linkId: parsed.data.linkId,
        userId: link.userId,
        ipAddress:
          headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          headerStore.get("x-real-ip"),
        country: headerStore.get("x-vercel-ip-country"),
        city: headerStore.get("x-vercel-ip-city"),
        eventType: parsed.data.eventType,
      },
    });
  } catch {
    return NextResponse.json({ error: "Click not recorded" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
