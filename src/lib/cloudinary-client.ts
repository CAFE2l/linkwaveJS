type ImageKind = "avatar" | "banner";

const LIMITS: Record<ImageKind, number> = {
  avatar: 5 * 1024 * 1024,
  banner: 10 * 1024 * 1024,
};

export async function uploadProfileImage(
  file: File,
  kind: ImageKind,
): Promise<string> {
  if (file.size > LIMITS[kind]) {
    throw new Error(
      kind === "avatar"
        ? "O avatar deve ter no máximo 5MB."
        : "O banner deve ter no máximo 10MB.",
    );
  }

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    throw new Error("O serviço de upload não está configurado.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);
  formData.append("folder", kind === "avatar" ? "avatars" : "banners");

  const uploadResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: "POST", body: formData },
  );
  const uploadResult = (await uploadResponse.json().catch(() => null)) as {
    secure_url?: string;
    error?: { message?: string };
  } | null;

  if (!uploadResponse.ok || !uploadResult?.secure_url) {
    throw new Error(
      uploadResult?.error?.message || "Não foi possível enviar a imagem.",
    );
  }

  const saveResponse = await fetch("/api/profile/image", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, url: uploadResult.secure_url }),
  });
  const saveResult = (await saveResponse.json().catch(() => null)) as {
    ok?: boolean;
    message?: string;
    url?: string;
  } | null;

  if (!saveResponse.ok || !saveResult?.ok || !saveResult.url) {
    throw new Error(saveResult?.message || "Não foi possível salvar a imagem.");
  }

  return saveResult.url;
}
