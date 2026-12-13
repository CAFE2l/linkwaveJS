import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { getPrisma } from "@/lib/db/prisma";

export const PASSWORD_RESET_TOKEN_TTL_MS = 55 * 60 * 1000; // Firebase oobCodes live ~1h

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  const maskedLocal = local.length > 1 ? `${local[0]}***` : "***";
  const dot = domain.lastIndexOf(".");
  const maskedDomain =
    dot > 0 ? `${domain.slice(0, 1)}***${domain.slice(dot)}` : "***";
  return `${maskedLocal}@${maskedDomain}`;
}

export function hashRateLimitKey(kind: "email" | "ip", value: string) {
  return `${kind}:${sha256(value)}`;
}

export type RateLimitCheck = { allowed: boolean; retryAfterSec: number };

// DB-backed so limits hold across serverless instances. Each call records one
// attempt; callers check every window that applies.
export async function hitPasswordResetRateLimit(
  key: string,
  max: number,
  windowMs: number,
): Promise<RateLimitCheck> {
  try {
    const prisma = getPrisma();
    const now = Date.now();
    const since = new Date(now - windowMs);

    const [count, oldest] = await Promise.all([
      prisma.passwordResetRateLimit.count({
        where: { key, createdAt: { gte: since } },
      }),
      prisma.passwordResetRateLimit.findFirst({
        where: { key, createdAt: { gte: since } },
        orderBy: { createdAt: "asc" },
        select: { createdAt: true },
      }),
    ]);

    if (count >= max) {
      const retryAfterSec = oldest
        ? Math.max(
            1,
            Math.ceil((oldest.createdAt.getTime() + windowMs - now) / 1000),
          )
        : Math.ceil(windowMs / 1000);
      return { allowed: false, retryAfterSec };
    }

    await prisma.passwordResetRateLimit.create({ data: { key } });
    return { allowed: true, retryAfterSec: 0 };
  } catch (error) {
    console.error("password reset rate limit check failed", {
      code:
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code: unknown }).code)
          : "unknown",
    });
    // Fail closed: a reset email is cheap to resend but expensive to abuse.
    return { allowed: false, retryAfterSec: 60 };
  }
}

export async function createPasswordResetToken(
  userId: string,
  oobCode: string,
): Promise<{ token: string } | { error: string }> {
  const prisma = getPrisma();
  const token = randomBytes(32).toString("base64url");
  const tokenHash = sha256(token);

  try {
    await prisma.$transaction([
      // Only the newest link works: burn every still-valid token for this user.
      prisma.passwordResetToken.updateMany({
        where: { userId, usedAt: null },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId,
          tokenHash,
          oobCode,
          expiresAt: new Date(Date.now() + PASSWORD_RESET_TOKEN_TTL_MS),
        },
      }),
    ]);
    return { token };
  } catch (error) {
    console.error("password reset token create failed", {
      code:
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code: unknown }).code)
          : "unknown",
    });
    return { error: "TOKEN_CREATE_FAILED" };
  }
}

// Validates and consumes a token in one shot: single-use by construction.
// Returns the Firebase oobCode to continue the reset, or null when invalid.
export async function consumePasswordResetToken(
  token: string,
): Promise<string | null> {
  if (!token || token.length < 20 || token.length > 200) return null;

  const tokenHash = sha256(token);
  const prisma = getPrisma();

  try {
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, oobCode: true, expiresAt: true, usedAt: true },
    });

    if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
      return null;
    }

    const consumed = await prisma.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (consumed.count !== 1) return null;

    return record.oobCode;
  } catch (error) {
    console.error("password reset token consume failed", {
      code:
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code: unknown }).code)
          : "unknown",
    });
    return null;
  }
}
