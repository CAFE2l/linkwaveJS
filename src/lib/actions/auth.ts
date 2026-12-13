"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers, cookies } from "next/headers";
import { getPrisma } from "@/lib/db/prisma";
import { getAdminAuth } from "@/lib/firebase/admin";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { sendEmail } from "@/lib/email/resend";
import { passwordResetEmail } from "@/lib/email/templates";
import { checkEmailRateLimit } from "@/lib/security/email-rate-limit";
import { getFirebaseConfig } from "@/lib/firebase/config";
import { checkRegistrationRateLimit } from "@/lib/security/rate-limit";
import { normalizeEmail, normalizeUsername, sanitizeText } from "@/lib/security/sanitize";
import { getBaseUrl } from "@/lib/utils/url";
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  usernameSchema,
} from "@/lib/validations/auth";

function getServerAuth() {
  const app = getApps().length === 0 ? initializeApp(getFirebaseConfig()) : getApps()[0];
  return getAuth(app);
}

export type ActionState = {
  ok: boolean;
  message: string;
  redirectTo?: string;
  fieldErrors?: Record<string, string[]>;
};

function firstIp(value: string | null) {
  return value?.split(",")[0]?.trim() || "anonymous";
}

async function assertSameOrigin() {
  const headerStore = await headers();
  const origin = headerStore.get("origin");
  const host = headerStore.get("host");

  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) return false;
    } catch {
      return false;
    }
  }

  return true;
}

function firebaseErrorMessage(error: unknown, context: string): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "unknown";
  console.error(`${context} failed`, { code });

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "Email ou senha inválidos.";
    case "auth/user-disabled":
      return "Esta conta foi desativada. Fale com o suporte.";
    case "auth/too-many-requests":
      return "Muitas tentativas. Tente novamente mais tarde.";
    case "auth/network-request-failed":
      return "Falha de conexão. Verifique sua internet e tente novamente.";
    case "auth/operation-not-allowed":
      return "Login com e-mail e senha está desabilitado no Firebase.";
    default:
      return "Não foi possível concluir a operação. Tente novamente.";
  }
}

export async function loginAction(input: unknown): Promise<ActionState> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  try {
    const userCredential = await signInWithEmailAndPassword(
      getServerAuth(),
      parsed.data.email,
      parsed.data.password,
    );

    if (
      process.env.REQUIRE_EMAIL_VERIFICATION === "true" &&
      !userCredential.user.emailVerified
    ) {
      return {
        ok: false,
        message:
          "Confirme seu email antes de entrar. Abra o link de verificação que enviamos no seu cadastro.",
      };
    }

    const idToken = await userCredential.user.getIdToken();
    const sessionCookie = await getAdminAuth().createSessionCookie(idToken, {
      expiresIn: 60 * 60 * 24 * 14 * 1000,
    });

    const cookieStore = await cookies();
    cookieStore.set("__session", sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
  } catch (error) {
    return { ok: false, message: firebaseErrorMessage(error, "loginAction") };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Login realizado." };
}

export async function registerUserAction(
  input: unknown,
): Promise<ActionState> {
  if (!(await assertSameOrigin())) {
    return { ok: false, message: "Origem da requisição inválida." };
  }

  const headerStore = await headers();
  const ip = firstIp(
    headerStore.get("x-forwarded-for") ||
      headerStore.get("x-real-ip") ||
      "anonymous",
  );

  const rateLimit = await checkRegistrationRateLimit(ip);
  if (!rateLimit.allowed) {
    return { ok: false, message: rateLimit.message };
  }

  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".");
      if (!fieldErrors[path]) fieldErrors[path] = [];
      fieldErrors[path].push(issue.message);
    }
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
      fieldErrors,
    };
  }

  const name = sanitizeText(parsed.data.name);
  const email = normalizeEmail(parsed.data.email);
  const username = normalizeUsername(parsed.data.username);
  const { password } = parsed.data;

  let existingUsername, existingProfileUsername, existingEmail;
  try {
    [existingUsername, existingProfileUsername, existingEmail] =
      await Promise.all([
        getPrisma().user.findFirst({
          where: { username },
          select: { id: true },
        }),
        getPrisma().profile.findFirst({
          where: { username },
          select: { id: true },
        }),
        getPrisma().user.findFirst({
          where: { email },
          select: { id: true },
        }),
      ]);
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code: unknown }).code)
        : "unknown";
    console.error("registerUserAction lookup failed", { code });
    return {
      ok: false,
      message: "Não foi possível validar seus dados agora. Tente novamente.",
    };
  }

  if (existingUsername || existingProfileUsername) {
    return { ok: false, message: "Este username já está em uso." };
  }

  if (existingEmail) {
    return { ok: false, message: "Este email já está em uso." };
  }

  let userRecord;
  try {
    userRecord = await getAdminAuth().createUser({
      email,
      password,
      emailVerified: false,
      displayName: name,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "";
    const alreadyRegistered = message.toLowerCase().includes("already exists");
    return {
      ok: false,
      message: alreadyRegistered
        ? "Este email já está em uso."
        : "Não foi possível criar a conta.",
    };
  }

  const userId = userRecord.uid;

  try {
    await getPrisma().$transaction(async (tx) => {
      await tx.user.create({
        data: { id: userId, email, username, name },
      });

      await tx.profile.create({
        data: {
          userId,
          name,
          username,
          email,
          active: true,
          bio: "Minha onda de links.",
          theme: "wave",
          customColors: {},
        },
      });
    });
  } catch {
    await getAdminAuth().deleteUser(userId);
    return {
      ok: false,
      message: "Não foi possível finalizar seu cadastro. Tente novamente.",
    };
  }

  try {
    const userCredential = await signInWithEmailAndPassword(
      getServerAuth(),
      email,
      password,
    );
    const idToken = await userCredential.user.getIdToken();
    const sessionCookie = await getAdminAuth().createSessionCookie(idToken, {
      expiresIn: 60 * 60 * 24 * 14 * 1000,
    });

    const cookieStore = await cookies();
    cookieStore.set("__session", sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
  } catch {
    return {
      ok: true,
      message: "Conta criada com sucesso.",
      redirectTo: "/login",
    };
  }

  revalidatePath("/", "layout");
  return {
    ok: true,
    message: "Conta criada com sucesso.",
    redirectTo: "/dashboard",
  };
}

export async function checkUsernameAvailabilityAction(
  usernameInput: string,
): Promise<ActionState> {
  const parsed = usernameSchema.safeParse(usernameInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Username inválido.",
    };
  }

  const username = normalizeUsername(parsed.data);

  let user, profile;
  try {
    [user, profile] = await Promise.all([
      getPrisma().user.findFirst({
        where: { username },
        select: { id: true },
      }),
      getPrisma().profile.findFirst({
        where: { username },
        select: { id: true },
      }),
    ]);
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code: unknown }).code)
        : "unknown";
    console.error("checkUsernameAvailabilityAction failed", { code });
    return { ok: false, message: "Não foi possível verificar o username agora." };
  }

  if (user || profile) {
    return { ok: false, message: "Este username já está em uso." };
  }

  return { ok: true, message: "Username disponível." };
}

const GENERIC_RESET_MESSAGE =
  "Enviamos as instruções para seu email. Se o email estiver cadastrado, você receberá as instruções em breve.";

export async function resetPasswordAction(
  input: unknown,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Email inválido.",
    };
  }
  const email = parsed.data.email;

  const headerStore = await headers();
  const ip = firstIp(
    headerStore.get("x-forwarded-for") || headerStore.get("x-real-ip") || "anonymous",
  );

  const ipLimit = checkEmailRateLimit(`reset:ip:${ip}`, 5, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return {
      ok: false,
      message: `Muitas tentativas. Tente novamente em ${Math.ceil(ipLimit.retryAfterSec / 60)} minuto(s).`,
    };
  }

  const emailLimit = checkEmailRateLimit(`reset:email:${email}`, 3, 15 * 60 * 1000);
  if (!emailLimit.allowed) {
    return {
      ok: false,
      message: `Muitas solicitações para este email. Tente novamente em ${Math.ceil(emailLimit.retryAfterSec / 60)} minuto(s).`,
    };
  }

  try {
    const userRecord = await getAdminAuth().getUserByEmail(email);
    const hasPasswordProvider = userRecord.providerData.some(
      (provider) => provider.providerId === "password",
    );
    if (!hasPasswordProvider) {
      console.info(
        "resetPasswordAction: account has no password provider (Google-only), returning generic response",
      );
      return { ok: true, message: GENERIC_RESET_MESSAGE };
    }

    const link = await getAdminAuth().generatePasswordResetLink(email, {
      // The Firebase action handler redirects here with ?oobCode=... and the
      // client SDK consumes it in NewPasswordForm (confirmPasswordReset).
      url: `${getBaseUrl()}/reset-password`,
    });
    const template = passwordResetEmail(link);
    const result = await sendEmail({ to: email, ...template });
    if (!result.ok) {
      console.error("resetPasswordAction: send failed", { code: result.code });
    }
  } catch (error: unknown) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code: unknown }).code)
        : "unknown";
    // Anti-enumeration: never reveal to the UI whether the account exists.
    if (code === "auth/user-not-found") {
      console.info("resetPasswordAction: user not found, returning generic response");
    } else {
      console.error("resetPasswordAction: link generation failed", { code });
    }
  }

  return { ok: true, message: GENERIC_RESET_MESSAGE };
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.set("__session", "", { maxAge: 0, path: "/" });
  revalidatePath("/", "layout");
  redirect("/");
}
