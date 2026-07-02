import { NextResponse } from "next/server";
import { getProfileAnalyticsSummary } from "@/lib/analytics/profile-summary";
import { getCurrentUser } from "@/lib/firebase/auth-server";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    ok: true,
    summary: await getProfileAnalyticsSummary(user.uid),
  });
}
