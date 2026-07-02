"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AdminThemesTable, type ThemeRow } from "@/components/admin/themes-table";
import { ThemePreviewDrawer } from "@/components/admin/theme-preview-drawer";
import { getAdminThemePreview, resetUserThemeAction } from "@/lib/actions/admin";
import type { UserThemeConfig } from "@/types/database";

export function AdminThemesClient({ themes }: { themes: ThemeRow[] }) {
  const router = useRouter();
  const [previewUser, setPreviewUser] = useState<string | null>(null);
  const [previewConfig, setPreviewConfig] = useState<UserThemeConfig | null>(null);
  const [loadingPreview, startPreviewTransition] = useTransition();

  function handlePreview(row: ThemeRow) {
    setPreviewUser(row.username);
    setPreviewConfig(null);
    startPreviewTransition(async () => {
      try {
        const data = await getAdminThemePreview(row.id);
        setPreviewConfig(data.config);
      } catch {
        setPreviewConfig(null);
      }
    });
  }

  function handleClose() {
    setPreviewUser(null);
    setPreviewConfig(null);
  }

  const handleReset = useCallback(() => {
    if (!previewUser) return;
    startPreviewTransition(async () => {
      const users = themes.filter((t) => t.username === previewUser);
      if (users.length === 0) return;
      await resetUserThemeAction(users[0].id);
      setPreviewConfig(null);
      setPreviewUser(null);
      router.refresh();
    });
  }, [previewUser, themes, router]);

  return (
    <>
      <div className="space-y-6 admin-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-[#0a1626] tracking-tight">Temas</h1>
          <p className="mt-1 text-sm text-[rgba(10,22,38,0.6)]">{themes.length} usuário(s) com personalização ativa.</p>
        </div>

        <div className="admin-card overflow-hidden">
          <AdminThemesTable themes={themes} onPreview={handlePreview} />
        </div>
      </div>

      <ThemePreviewDrawer
        username={previewUser}
        config={previewConfig}
        loading={loadingPreview && !previewConfig}
        onClose={handleClose}
        onReset={handleReset}
      />
    </>
  );
}
