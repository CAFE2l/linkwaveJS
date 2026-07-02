"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getPrisma } from "@/lib/db/prisma";
import { getAdminAuth } from "@/lib/firebase/admin";
import { getCurrentUser } from "@/lib/firebase/auth-server";
import { usernameSchema } from "@/lib/validations/auth";
import { DEFAULT_USER_THEME, type UserThemeConfig } from "@/types/database";

const PRIMARY_ADMIN_EMAIL = "gutiajs@gmail.com";

type ActionState = {
  ok: boolean;
  message: string;
};

const adminUserSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome.").max(80, "Nome muito longo."),
  username: usernameSchema,
  email: z.string().trim().toLowerCase().email("Email inválido."),
  role: z.enum(["user", "admin"]),
  active: z.boolean(),
});

const createAdminUserSchema = adminUserSchema.extend({
  password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres.").max(128),
});

async function requireAdmin() {
  const authUser = await getCurrentUser();
  if (!authUser) redirect("/login");

  const user = await getPrisma().user.findFirst({
    where: { id: authUser.uid },
    select: { role: true },
  });

  if (!user || user.role !== "admin") redirect("/dashboard");

  return { authUser };
}

function refreshAdmin() {
  revalidatePath("/admin/overview");
  revalidatePath("/admin/users");
  revalidatePath("/admin/links");
  revalidatePath("/admin/themes");
}

export async function getAdminUsers() {
  await requireAdmin();
  const users = await getPrisma().user.findMany({
    select: {
      id: true,
      username: true,
      name: true,
      email: true,
      avatarUrl: true,
      role: true,
      active: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return users.map((u) => ({
    id: u.id,
    username: u.username,
    name: u.name,
    email: u.email,
    avatar_url: u.avatarUrl,
    role: u.role as "user" | "admin",
    active: u.active,
    created_at: u.createdAt.toISOString(),
  }));
}

export async function createUserAdminAction(input: unknown): Promise<ActionState> {
  const parsed = createAdminUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  await requireAdmin();
  const { name, username, email, password, role, active } = parsed.data;

  const duplicate = await getPrisma().user.findFirst({
    where: { OR: [{ email }, { username }] },
    select: { id: true },
  });
  if (duplicate) return { ok: false, message: "Email ou username já cadastrado." };

  let userRecord;
  try {
    userRecord = await getAdminAuth().createUser({
      email,
      password,
      emailVerified: true,
      displayName: name,
    });
  } catch (error: unknown) {
    return { ok: false, message: error instanceof Error ? error.message : "Não foi possível criar o usuário." };
  }

  const userId = userRecord.uid;
  const finalRole = email === PRIMARY_ADMIN_EMAIL ? "admin" : role;

  try {
    await getPrisma().user.upsert({
      where: { id: userId },
      create: {
        id: userId,
        email,
        username,
        name,
        role: finalRole,
        active: email === PRIMARY_ADMIN_EMAIL ? true : active,
      },
      update: {
        email,
        username,
        name,
        role: finalRole,
        active: email === PRIMARY_ADMIN_EMAIL ? true : active,
      },
    });

    await getPrisma().profile.upsert({
      where: { userId },
      create: {
        userId,
        name,
        username,
        email,
        active: email === PRIMARY_ADMIN_EMAIL ? true : active,
        theme: "wave",
        customColors: {},
      },
      update: {
        name,
        username,
        email,
        active: email === PRIMARY_ADMIN_EMAIL ? true : active,
        theme: "wave",
        customColors: {},
      },
    });
  } catch {
    await getAdminAuth().deleteUser(userId);
    return { ok: false, message: "A conta não pôde ser sincronizada com o perfil." };
  }

  refreshAdmin();
  return { ok: true, message: "Usuário criado com sucesso." };
}

export async function updateUserAdminAction(
  userId: string,
  input: unknown,
): Promise<ActionState> {
  const parsed = adminUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  await requireAdmin();

  const current = await getPrisma().user.findFirst({
    where: { id: userId },
    select: { email: true },
  });
  if (!current) return { ok: false, message: "Usuário não encontrado." };

  const isPrimaryAdmin = current.email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
  const values = parsed.data;
  if (isPrimaryAdmin && (values.role !== "admin" || !values.active)) {
    return { ok: false, message: "O administrador principal deve permanecer ativo e com role admin." };
  }

  const duplicate = await getPrisma().user.findFirst({
    where: { OR: [{ email: values.email }, { username: values.username }], NOT: { id: userId } },
    select: { id: true },
  });
  if (duplicate) return { ok: false, message: "Email ou username já está em uso." };

  if (values.email !== current.email) {
    try {
      await getAdminAuth().updateUser(userId, { email: values.email, emailVerified: true });
    } catch {
      return { ok: false, message: "Não foi possível atualizar o email de autenticação." };
    }
  }

  const finalValues = isPrimaryAdmin
    ? { ...values, email: PRIMARY_ADMIN_EMAIL, username: "gutiajs", role: "admin" as const, active: true }
    : values;

  try {
    await Promise.all([
      getPrisma().user.update({
        where: { id: userId },
        data: finalValues,
      }),
      getPrisma().profile.update({
        where: { userId },
        data: {
          name: finalValues.name,
          username: finalValues.username,
          email: finalValues.email,
          active: finalValues.active,
        },
      }),
    ]);
  } catch {
    return { ok: false, message: "Não foi possível atualizar o usuário." };
  }

  refreshAdmin();
  return { ok: true, message: "Usuário atualizado." };
}

export async function deleteUserAdminAction(userId: string): Promise<ActionState> {
  const { authUser } = await requireAdmin();
  if (userId === authUser.uid) {
    return { ok: false, message: "Você não pode excluir a própria conta durante a sessão." };
  }

  const user = await getPrisma().user.findFirst({
    where: { id: userId },
    select: { email: true },
  });
  if (!user) return { ok: false, message: "Usuário não encontrado." };
  if (user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
    return { ok: false, message: "O administrador principal não pode ser excluído." };
  }

  try {
    await getAdminAuth().deleteUser(userId);
  } catch {
    return { ok: false, message: "Não foi possível excluir o usuário." };
  }

  refreshAdmin();
  return { ok: true, message: "Usuário excluído." };
}

export async function updateUserRoleAction(
  userId: string,
  role: "user" | "admin",
): Promise<ActionState> {
  await requireAdmin();
  const user = await getPrisma().user.findFirst({
    where: { id: userId },
    select: { name: true, username: true, email: true, active: true },
  });
  if (!user) return { ok: false, message: "Usuário não encontrado." };
  return updateUserAdminAction(userId, { ...user, role });
}

export async function toggleUserActiveAction(
  userId: string,
  active: boolean,
): Promise<ActionState> {
  await requireAdmin();
  const user = await getPrisma().user.findFirst({
    where: { id: userId },
    select: { name: true, username: true, email: true, role: true },
  });
  if (!user) return { ok: false, message: "Usuário não encontrado." };
  return updateUserAdminAction(userId, { ...user, active });
}

export async function deleteLinkAdminAction(linkId: string): Promise<ActionState> {
  await requireAdmin();
  try {
    await getPrisma().link.delete({ where: { id: linkId } });
  } catch {
    return { ok: false, message: "Erro ao excluir link." };
  }
  refreshAdmin();
  return { ok: true, message: "Link excluído." };
}

export async function getAdminLinks() {
  await requireAdmin();
  const links = await getPrisma().link.findMany({
    select: {
      id: true,
      title: true,
      url: true,
      icon: true,
      icone: true,
      iconBlob: true,
      isCustomIcon: true,
      userId: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          username: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 250,
  });

  return links.map((l) => ({
    id: l.id,
    title: l.title,
    url: l.url,
    icon: l.icon,
    icone: l.icone,
    icon_blob: l.iconBlob,
    is_custom_icon: l.isCustomIcon,
    user_id: l.userId,
    created_at: l.createdAt.toISOString(),
    user: {
      id: l.user.id,
      username: l.user.username,
      name: l.user.name,
      email: l.user.email,
      avatar_url: l.user.avatarUrl,
    },
  }));
}

export async function resetUserThemeAction(userId: string): Promise<ActionState> {
  await requireAdmin();
  try {
    await getPrisma().user.update({
      where: { id: userId },
      data: { themeJson: {} },
    });
  } catch {
    return { ok: false, message: "Erro ao resetar tema." };
  }
  refreshAdmin();
  return { ok: true, message: "Tema resetado para o padrão." };
}

type AdminThemePreviewData = {
  user: { name: string; username: string; avatar_url: string | null; banner_url: string | null } | null;
  bio: string | null;
  pinnedLinks: Array<{ id: string; title: string; url: string; icon: string | null }>;
  config: UserThemeConfig;
};

export async function getAdminThemePreview(userId: string): Promise<AdminThemePreviewData> {
  await requireAdmin();

  const [userRecord, profile, links] = await Promise.all([
    getPrisma().user.findUnique({
      where: { id: userId },
      select: { name: true, username: true, avatarUrl: true, bannerUrl: true, themeJson: true },
    }),
    getPrisma().profile.findFirst({
      where: { userId },
      select: { bio: true },
    }),
    getPrisma().link.findMany({
      where: { userId, pinned: true },
      orderBy: { orderPosition: "asc" },
      select: { id: true, title: true, url: true, icon: true },
      take: 4,
    }),
  ]);

  if (!userRecord) throw new Error("User not found");

  const config: UserThemeConfig = {
    ...DEFAULT_USER_THEME,
    ...(userRecord.themeJson as Partial<UserThemeConfig>),
  };

  return {
    user: {
      name: userRecord.name,
      username: userRecord.username,
      avatar_url: userRecord.avatarUrl,
      banner_url: userRecord.bannerUrl,
    },
    bio: profile?.bio ?? null,
    pinnedLinks: links.map((l) => ({
      id: l.id,
      title: l.title,
      url: l.url,
      icon: l.icon,
    })),
    config,
  };
}

export async function getAdminThemes() {
  await requireAdmin();
  const users = await getPrisma().user.findMany({
    select: { id: true, username: true, email: true, themeJson: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return users
    .filter(
      (u) =>
        u.themeJson &&
        typeof u.themeJson === "object" &&
        Object.keys(u.themeJson as Record<string, unknown>).length > 0,
    )
    .map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      theme_json: u.themeJson as Record<string, unknown>,
      created_at: u.createdAt.toISOString(),
    }));
}
