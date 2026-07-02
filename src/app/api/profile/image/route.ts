import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/firebase/auth-server";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { z } from "zod";

const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
const savedImageSchema = z.object({
  kind: z.enum(["avatar", "banner"]),
  url: z.string().url(),
});

function isConfiguredCloudinaryUrl(value: string) {
  try {
    const url = new URL(value);
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      Boolean(cloudName) &&
      url.pathname.startsWith(`/${cloudName}/image/upload/`)
    );
  } catch {
    return false;
  }
}

async function saveImage(
  userId: string,
  kind: "avatar" | "banner",
  url: string,
) {
  if (kind === "avatar") {
    await getPrisma().$transaction([
      getPrisma().user.update({
        where: { id: userId },
        data: { avatarUrl: url },
      }),
      getPrisma().profile.updateMany({
        where: { userId },
        data: { avatarUrl: url },
      }),
    ]);
  } else {
    await getPrisma().user.update({
      where: { id: userId },
      data: { bannerUrl: url },
    });
  }
}

async function revalidateImagePages(userId: string) {
  const user = await getPrisma().user.findUnique({
    where: { id: userId },
    select: { username: true },
  });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/customize");
  if (user?.username) revalidatePath(`/u/${user.username}`);
}

export async function PATCH(request: Request) {
  const authUser = await getCurrentUser();
  if (!authUser) {
    return NextResponse.json({ ok: false, message: "Não autenticado." }, { status: 401 });
  }

  const parsed = savedImageSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success || !isConfiguredCloudinaryUrl(parsed.data.url)) {
    return NextResponse.json(
      { ok: false, message: "Imagem ou URL inválida." },
      { status: 400 },
    );
  }

  try {
    await saveImage(authUser.uid, parsed.data.kind, parsed.data.url);
    await revalidateImagePages(authUser.uid);
  } catch {
    return NextResponse.json(
      { ok: false, message: "Erro ao salvar imagem." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    message:
      parsed.data.kind === "avatar"
        ? "Avatar atualizado."
        : "Banner atualizado.",
    url: parsed.data.url,
  });
}

export async function POST(request: Request) {
  const authUser = await getCurrentUser();
  if (!authUser) {
    return NextResponse.json({ ok: false, message: "Não autenticado." }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  const kind = formData?.get("kind");

  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, message: "Nenhum arquivo enviado." }, { status: 400 });
  }

  if (kind !== "avatar" && kind !== "banner") {
    return NextResponse.json({ ok: false, message: "Tipo de imagem inválido." }, { status: 400 });
  }

  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json({ ok: false, message: "Use uma imagem PNG, JPEG ou WebP." }, { status: 400 });
  }

  const maxSize = kind === "avatar" ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxSize) {
    return NextResponse.json(
      { ok: false, message: kind === "avatar" ? "O avatar deve ter no máximo 5MB." : "O banner deve ter no máximo 10MB." },
      { status: 400 },
    );
  }

  const url = await uploadToCloudinary(file, kind === "avatar" ? "avatars" : "banners");
  if (!url) {
    return NextResponse.json({ ok: false, message: "Erro ao fazer upload." }, { status: 500 });
  }

  try {
    await saveImage(authUser.uid, kind, url);
  } catch {
    return NextResponse.json({ ok: false, message: "Erro ao salvar imagem." }, { status: 500 });
  }

  await revalidateImagePages(authUser.uid);

  return NextResponse.json({
    ok: true,
    message: kind === "avatar" ? "Avatar atualizado." : "Banner atualizado.",
    url,
  });
}
