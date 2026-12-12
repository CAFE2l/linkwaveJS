import { NextResponse, type NextRequest } from "next/server";

function generateUsername(uid: string): string {
  return `u_${uid.slice(0, 26)}`;
}

function readTokenProject(idToken: string): string | null {
  try {
    const payload = idToken.split(".")[1];
    if (!payload) return null;
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { aud?: unknown };
    return typeof decoded.aud === "string" ? decoded.aud : null;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  let idToken: string;

  try {
    const body = (await request.json()) as { idToken?: unknown };
    if (typeof body.idToken !== "string" || body.idToken.length === 0) {
      return NextResponse.json(
        { error: "Missing idToken", code: "MISSING_ID_TOKEN" },
        { status: 400 },
      );
    }
    idToken = body.idToken;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body", code: "INVALID_REQUEST_BODY" },
      { status: 400 },
    );
  }

  let decoded;
  let sessionCookie: string;
  try {
    const tokenProject = readTokenProject(idToken);
    const adminProject = process.env.FIREBASE_ADMIN_PROJECT_ID
      ?.trim()
      .replace(/^"|"$/g, "");

    if (tokenProject && adminProject && tokenProject !== adminProject) {
      console.error(
        `Firebase project mismatch: token=${tokenProject} admin=${adminProject}`,
      );
      return NextResponse.json(
        {
          error: "Firebase projects do not match",
          code: "FIREBASE_PROJECT_MISMATCH",
        },
        { status: 401 },
      );
    }

    const { getAdminAuth } = await import("@/lib/firebase/admin");
    const adminAuth = getAdminAuth();
    decoded = await adminAuth.verifyIdToken(idToken);

    if (
      process.env.REQUIRE_EMAIL_VERIFICATION === "true" &&
      decoded.email_verified !== true
    ) {
      return NextResponse.json(
        { error: "Email not verified", code: "EMAIL_NOT_VERIFIED" },
        { status: 403 },
      );
    }

    const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days
    sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn,
    });
  } catch (error: unknown) {
    const firebaseCode =
      typeof error === "object" && error && "code" in error
        ? String(error.code)
        : "unknown";
    console.error(`Firebase session verification failed: ${firebaseCode}`);
    const safeCode = `FIREBASE_${firebaseCode
      .replace(/^auth\//, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .toUpperCase()}`;
    return NextResponse.json(
      { error: "Firebase token validation failed", code: safeCode },
      { status: 401 },
    );
  }

  try {
    const { getPrisma } = await import("@/lib/db/prisma");
    const prisma = getPrisma();
    const { uid, email, name: displayName } = decoded;

    if (!email) {
      console.error("Firebase token has no email claim; refusing to sync");
      return NextResponse.json(
        {
          error: "Firebase token has no email",
          code: "FIREBASE_TOKEN_WITHOUT_EMAIL",
        },
        { status: 422 },
      );
    }

    const displayNameValue = displayName ?? "";
    const username = generateUsername(uid);

    await prisma.$transaction(async (tx) => {
      await tx.user.upsert({
        where: { id: uid },
        create: {
          id: uid,
          email,
          username,
          name: displayNameValue,
        },
        update: {},
      });

      await tx.profile.upsert({
        where: { userId: uid },
        create: {
          userId: uid,
          name: displayNameValue,
          username,
          email,
          active: true,
          bio: "Minha onda de links.",
          theme: "wave",
          customColors: {},
        },
        update: {},
      });
    });
  } catch (error: unknown) {
    const prismaError =
      typeof error === "object" && error !== null
        ? (error as { code?: unknown; meta?: unknown; message?: unknown })
        : {};
    console.error("Firebase user database sync failed", {
      code:
        typeof prismaError.code === "string" ? prismaError.code : "unknown",
      meta: prismaError.meta ?? null,
      message:
        typeof prismaError.message === "string"
          ? prismaError.message
          : String(error),
    });
    if (
      prismaError.code === "P2002" &&
      prismaError.meta !== null &&
      typeof prismaError.meta === "object" &&
      /email/i.test(
        String((prismaError.meta as { target?: unknown }).target ?? ""),
      )
    ) {
      // A user with this email already exists under a different uid
      // (e.g. registered with email/password first). Never merge or 500:
      // tell the client to sign in with the existing account instead.
      return NextResponse.json(
        { error: "An account with this email already exists", code: "EMAIL_CONFLICT" },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: "User database sync failed", code: "USER_SYNC_FAILED" },
      { status: 500 },
    );
  }
  const expiresIn = 60 * 60 * 24 * 5 * 1000;
  const response = NextResponse.json({ success: true });
  response.cookies.set("__session", sessionCookie, {
    maxAge: expiresIn / 1000,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set("__session", "", {
    maxAge: 0,
    path: "/",
  });
  return response;
}
