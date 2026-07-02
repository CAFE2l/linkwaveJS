import { getAdminThemes } from "@/lib/actions/admin";
import { AdminThemesClient } from "./admin-themes-client";

export const metadata = { title: "Temas | Admin" };

export default async function AdminThemesPage() {
  const themes = await getAdminThemes();
  return <AdminThemesClient themes={themes} />;
}
