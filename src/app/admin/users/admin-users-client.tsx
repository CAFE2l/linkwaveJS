"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AdminUsersTable } from "@/components/admin/users-table";
import { UserEditDrawer } from "@/components/admin/user-edit-drawer";
import {
  createUserAdminAction,
  deleteUserAdminAction,
  updateUserAdminAction,
} from "@/lib/actions/admin";
import type { UserRow, UserDraft } from "@/components/admin/users-table";

export function AdminUsersClient({ users }: { users: UserRow[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  function runAction(action: () => Promise<{ ok: boolean; message: string }>) {
    setFeedback(null);
    startTransition(async () => {
      const result = await action();
      setFeedback(result);
      if (result.ok) {
        setCreating(false);
        setEditing(null);
        router.refresh();
      }
    });
  }

  function handleEdit(user: UserRow) {
    setFeedback(null);
    setEditing(user);
  }

  function handleCreate() {
    setFeedback(null);
    setCreating(true);
  }

  function handleClose() {
    setCreating(false);
    setEditing(null);
    setFeedback(null);
  }

  function handleSubmit(draft: UserDraft) {
    if (editing) {
      runAction(() =>
        updateUserAdminAction(editing.id, {
          name: draft.name,
          username: draft.username,
          email: draft.email,
          role: draft.role,
          active: draft.active,
        }),
      );
    } else {
      runAction(() => createUserAdminAction(draft));
    }
  }

  function handleDelete(user: UserRow) {
    runAction(() => deleteUserAdminAction(user.id));
  }

  return (
    <>
      <div className="space-y-6 admin-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-[#0a1626] tracking-tight">Usuários</h1>
          <p className="mt-1 text-sm text-[rgba(10,22,38,0.6)]">{users.length} conta(s) registrada(s) no sistema.</p>
        </div>

        <div className="admin-card overflow-hidden">
          <AdminUsersTable
            users={users}
            feedback={feedback}
            pending={pending}
            onEdit={handleEdit}
            onCreate={handleCreate}
            onDelete={handleDelete}
          />
        </div>
      </div>

      <UserEditDrawer
        user={editing}
        isCreating={creating}
        pending={pending}
        feedback={feedback}
        onClose={handleClose}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </>
  );
}
