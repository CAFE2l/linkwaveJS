import { NextResponse, type NextRequest } from "next/server";
import { getAdminAuth } from "@/lib/firebase/admin";
import { sendEmail } from "@/lib/email/resend";
import { emailVerificationEmail } from "@/lib/email/templates";
import { checkEmailRateLimit } from "@/lib/security/email-rate-limit";
import { getBaseUrl } from "@/lib/utils/url";

// Sends a verification email for the AUTHENTICATED USER'S OWN address only.
// Auth: Firebase ID token (Authorization: Bearer) or the __session cookie.
// The email is always taken from the verified token/cookie, never from the
// request body, so a client cannot trigger mail for an arbitrary address.
export async function POST(request: NextRequest) {
  let decoded: { uid: string; email?: string; email_verified?: boolean };

  try {
    const authHeader = request.headers.get("authorization");
    const adminAuth = getAdminAuth();
    if (authHeader?.startsWith("Bearer ")) {
      decoded = await adminAuth.verifyIdToken(authHeader.slice(7).trim());
    } else {
      const sessionCookie = request.cookies.get("__session")?.value;
      if (!sessionCookie) {
        return NextResponse.json(
          { error: "Not authenticated", code: "NOT_AUTHENTICATED" },
          { status: 401 },
        );
      }
      decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    }
  } catch (error: unknown) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code: unknown }).code)
        : "unknown";
    console.error("send-verification: auth failed", { code });
    return NextResponse.json(
      { error: "Invalid credentials", code: "INVALID_CREDENTIALS" },
      { status: 401 },
    );
  }

  if (decoded.email_verified === true) {
    return NextResponse.json({ ok: true, code: "ALREADY_VERIFIED" });
  }

  const email = decoded.email;
  if (!email) {
    return NextResponse.json(
      { error: "Authenticated account has no email", code: "MISSING_EMAIL" },
      { status: 422 },
    );
  }

  const limit = checkEmailRateLimit(`verify:uid:${decoded.uid}`, 3, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "Too many verification requests",
        code: "RATE_LIMITED",
        retryAfterSec: limit.retryAfterSec,
      },
      { status: 429 },
    );
  }

  try {
    const link = await getAdminAuth().generateEmailVerificationLink(email, {
      url: `${getBaseUrl()}/login`,
    });
    const template = emailVerificationEmail(link);
    const result = await sendEmail({ to: email, ...template });
    if (!result.ok) {
      return NextResponse.json(
        { error: "Failed to send verification email", code: result.code },
        { status: 502 },
      );
    }
  } catch (error: unknown) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code: unknown }).code)
        : "unknown";
    console.error("send-verification: link generation failed", { code });
    return NextResponse.json(
      { error: "Failed to generate verification link", code: "VERIFICATION_LINK_FAILED" },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true, code: "VERIFICATION_EMAIL_SENT" });
}
