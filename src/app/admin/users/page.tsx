import { getAdminUsers } from "@/lib/actions/admin";
import { AdminUsersClient } from "./admin-users-client";

export const metadata = { title: "Usuários | Admin" };

export default async function AdminUsersPage() {
  const users = await getAdminUsers();
  return <AdminUsersClient users={users} />;
}
