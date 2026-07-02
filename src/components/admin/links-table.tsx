"use client";

import NextLink from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Link2,
  Pencil,
  Search,
  Trash2,
  TriangleAlert,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import type { IconInfo } from "@/lib/actions/icons";

export type AdminLinkRow = {
  id: string;
  title: string;
  url: string;
  icon: string | null;
  icone: string | null;
  icon_blob: string | null;
  is_custom_icon: boolean;
  user_id: string;
  created_at: string;
  user: {
    id: string;
    username: string;
    name: string;
    email: string;
    avatar_url: string | null;
  };
};

type LinkDraft = {
  title: string;
  url: string;
  icon: string;
  icon_blob: string | null;
  is_custom_icon: boolean;
};

const PAGE_SIZE = 10;

function normalizeIconName(value: string) {
  return value
    .replace(/\.[a-z0-9]+$/i, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function findSystemIcon(icons: IconInfo[], name: string | null) {
  if (!name) return null;
  const normalized = normalizeIconName(name);
  return icons.find((icon) => normalizeIconName(icon.name) === normalized) ?? null;
}

function LinkIconPreview({
  link,
  icons,
  size = "size-8",
}: {
  link: Pick<AdminLinkRow, "icon" | "icone" | "icon_blob" | "is_custom_icon">;
  icons: IconInfo[];
  size?: string;
}) {
  const systemIcon = findSystemIcon(icons, link.icone || link.icon);
  const src = link.is_custom_icon && link.icon_blob ? link.icon_blob : systemIcon?.path;

  return (
    <span className={`${size} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/80 bg-white/55 shadow-sm`}>
      {src ? (
        <IconImage key={src} src={src} />
      ) : (
        <Link2 className="text-[rgba(10,22,38,0.45)]" size={16} />
      )}
    </span>
  );
}

function IconImage({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <Link2 className="text-[rgba(10,22,38,0.45)]" size={16} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className="size-full object-contain p-1"
      onError={() => setFailed(true)}
    />
  );
}

export function AdminLinksTable({
  links,
  icons,
}: {
  links: AdminLinkRow[];
  icons: IconInfo[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState(links);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminLinkRow | null>(null);
  const [deleting, setDeleting] = useState<AdminLinkRow | null>(null);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const filteredRows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return rows;

    return rows.filter((link) =>
      [
        link.title,
        link.url,
        link.icon ?? "",
        link.user.username,
        link.user.name,
        link.user.email,
      ].some((value) => value.toLowerCase().includes(normalized)),
    );
  }, [query, rows]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function updateQuery(value: string) {
    setQuery(value);
    setPage(1);
  }

  function submitEdit(link: AdminLinkRow, draft: LinkDraft) {
    setFeedback(null);
    startTransition(async () => {
      const response = await fetch(`/api/admin/links/${link.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const result = await response.json();
      setFeedback({ ok: result.ok, message: result.message ?? "Erro ao atualizar link." });

      if (result.ok && result.link) {
        setRows((current) =>
          current.map((item) => (item.id === link.id ? result.link : item)),
        );
        setEditing(null);
        router.refresh();
      }
    });
  }

  function confirmDelete(link: AdminLinkRow) {
    setFeedback(null);
    startTransition(async () => {
      const response = await fetch(`/api/admin/links/${link.id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      setFeedback({ ok: result.ok, message: result.message ?? "Erro ao excluir link." });

      if (result.ok) {
        setRows((current) => current.filter((item) => item.id !== link.id));
        setDeleting(null);
        router.refresh();
      }
    });
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.03 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.3, ease: "easeOut" as const },
    },
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      <div className="flex flex-col gap-3 border-b border-white/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block min-w-0 flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[rgba(10,22,38,0.5)]" size={16} />
          <input
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            placeholder="Buscar por título, URL ou @username"
            className="admin-input-dark pl-10"
          />
        </label>
        <span className="text-xs font-semibold text-[rgba(10,22,38,0.5)]">
          {filteredRows.length} resultado(s)
        </span>
      </div>

      {feedback && (
        <div
          role="status"
          className={`mx-4 mt-4 flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium ${
            feedback.ok
              ? "border-emerald-500/20 bg-emerald-500/8 text-emerald-600"
              : "border-red-500/20 bg-red-500/8 text-red-600"
          }`}
        >
          {feedback.ok ? <CheckCircle2 size={16} /> : <TriangleAlert size={16} />}
          {feedback.message}
        </div>
      )}

      <div className="overflow-x-auto admin-scrollbar">
        <table className="admin-table min-w-[980px]">
          <thead>
            <tr>
              <th>Usuário</th>
              <th>Título</th>
              <th>URL</th>
              <th>Ícone</th>
              <th>Criado em</th>
              <th className="text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((link) => (
              <motion.tr key={link.id} variants={itemVariants}>
                <td>
                  <NextLink
                    href={`/admin/users/${link.user.id}/links`}
                    className="group inline-flex items-center gap-2"
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/50 ring-1 ring-white/70">
                      {link.user.avatar_url ? (
                        <img src={link.user.avatar_url} alt="" className="size-full object-cover" />
                      ) : (
                        <UserRound size={12} className="text-[rgba(10,22,38,0.5)]" />
                      )}
                    </span>
                    <span className="font-medium text-[#0a1626] transition group-hover:text-[#2aa8e0]">
                      @{link.user.username}
                    </span>
                  </NextLink>
                </td>
                <td className="font-medium text-[#0a1626]">{link.title}</td>
                <td>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex max-w-sm items-center gap-1 text-sm text-[rgba(10,22,38,0.6)] transition hover:text-[#2aa8e0]"
                  >
                    <span className="truncate">{link.url}</span>
                    <ExternalLink size={12} className="shrink-0" />
                  </a>
                </td>
                <td>
                  <div className="flex items-center gap-2.5">
                    <LinkIconPreview link={link} icons={icons} />
                    <span className="max-w-24 truncate text-xs font-medium text-[rgba(10,22,38,0.55)]">
                      {link.is_custom_icon ? "Personalizado" : link.icone || link.icon || "Padrão"}
                    </span>
                  </div>
                </td>
                <td className="text-xs text-[rgba(10,22,38,0.5)]">
                  {new Date(link.created_at).toLocaleDateString("pt-BR")}
                </td>
                <td>
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(link)}
                      className="flex size-8 items-center justify-center rounded-lg text-[rgba(10,22,38,0.5)] transition hover:bg-white/50 hover:text-[#0a1626]"
                      aria-label={`Editar ${link.title}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(link)}
                      disabled={pending}
                      className="flex size-8 items-center justify-center rounded-lg text-[rgba(10,22,38,0.4)] transition hover:bg-red-500/10 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label={`Excluir ${link.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </motion.tr>
            ))}
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-sm text-[rgba(10,22,38,0.5)]">
                  Nenhum link encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t border-white/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-xs font-medium text-[rgba(10,22,38,0.5)]">
          Página {currentPage} de {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            disabled={currentPage === 1}
            className="admin-btn admin-btn-ghost !px-3 !py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={14} />
            Anterior
          </button>
          <button
            type="button"
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            disabled={currentPage === totalPages}
            className="admin-btn admin-btn-ghost !px-3 !py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
          >
            Próxima
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {editing && (
        <EditLinkModal
          link={editing}
          pending={pending}
          feedback={feedback}
          icons={icons}
          onClose={() => setEditing(null)}
          onSubmit={(draft) => submitEdit(editing, draft)}
        />
      )}

      {deleting && (
        <DeleteLinkModal
          link={deleting}
          pending={pending}
          onClose={() => setDeleting(null)}
          onConfirm={() => confirmDelete(deleting)}
        />
      )}
    </motion.div>
  );
}

function EditLinkModal({
  link,
  pending,
  feedback,
  icons,
  onClose,
  onSubmit,
}: {
  link: AdminLinkRow;
  pending: boolean;
  feedback: { ok: boolean; message: string } | null;
  icons: IconInfo[];
  onClose: () => void;
  onSubmit: (draft: LinkDraft) => void;
}) {
  const [draft, setDraft] = useState<LinkDraft>({
    title: link.title,
    url: link.url,
    icon: link.icone ?? link.icon ?? "",
    icon_blob: link.icon_blob,
    is_custom_icon: link.is_custom_icon,
  });
  const [iconMode, setIconMode] = useState<"system" | "custom">(
    link.is_custom_icon ? "custom" : "system",
  );
  const [fileError, setFileError] = useState("");

  function selectSystemIcon(icon: IconInfo) {
    setIconMode("system");
    setFileError("");
    setDraft({
      ...draft,
      icon: icon.name,
      icon_blob: null,
      is_custom_icon: false,
    });
  }

  function handleCustomIcon(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFileError("Selecione um arquivo de imagem.");
      return;
    }
    if (file.size > 1_000_000) {
      setFileError("Use uma imagem de até 1 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : null;
      if (!result) return;
      setDraft({
        ...draft,
        icon: "custom",
        icon_blob: result,
        is_custom_icon: true,
      });
      setIconMode("custom");
      setFileError("");
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="admin-modal-overlay">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(draft);
        }}
        className="admin-modal admin-fade-in max-h-[calc(100vh-2rem)] overflow-y-auto admin-scrollbar"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex size-8 items-center justify-center rounded-lg text-[rgba(10,22,38,0.5)] transition hover:bg-white/50 hover:text-[#0a1626]"
          aria-label="Fechar"
        >
          <X size={16} />
        </button>

        <h2 className="text-lg font-bold text-[#0a1626]">Editar link</h2>
        <p className="mt-1 text-sm text-[rgba(10,22,38,0.6)]">
          Atualize o link de @{link.user.username}.
        </p>

        <div className="mt-5 grid gap-4">
          <AdminField label="Título">
            <input
              required
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              className="admin-input-dark"
            />
          </AdminField>
          <AdminField label="URL">
            <input
              required
              value={draft.url}
              onChange={(event) => setDraft({ ...draft, url: event.target.value })}
              className="admin-input-dark"
            />
          </AdminField>
          <AdminField label="Ícone">
            <div className="rounded-2xl border border-white/70 bg-white/30 p-3">
              <div className="flex items-center gap-3">
                <LinkIconPreview
                  link={{
                    icon: draft.icon,
                    icone: draft.icon,
                    icon_blob: draft.icon_blob,
                    is_custom_icon: draft.is_custom_icon,
                  }}
                  icons={icons}
                  size="size-12"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#0a1626]">
                    {draft.is_custom_icon ? "Ícone personalizado" : draft.icon || "Ícone genérico"}
                  </p>
                  <p className="text-xs text-[rgba(10,22,38,0.5)]">Preview atual</p>
                </div>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIconMode("system")}
                  className={`admin-btn !px-3 !py-1.5 text-xs ${iconMode === "system" ? "admin-btn-primary" : "admin-btn-ghost"}`}
                >
                  Biblioteca
                </button>
                <button
                  type="button"
                  onClick={() => setIconMode("custom")}
                  className={`admin-btn !px-3 !py-1.5 text-xs ${iconMode === "custom" ? "admin-btn-primary" : "admin-btn-ghost"}`}
                >
                  Personalizado
                </button>
              </div>

              {iconMode === "system" ? (
                <div className="mt-3 grid max-h-52 grid-cols-5 gap-2 overflow-y-auto pr-1 admin-scrollbar sm:grid-cols-7">
                  {icons.map((icon) => {
                    const selected =
                      !draft.is_custom_icon &&
                      normalizeIconName(draft.icon) === normalizeIconName(icon.name);
                    return (
                      <button
                        key={icon.path}
                        type="button"
                        title={icon.name}
                        aria-label={`Usar ícone ${icon.name}`}
                        aria-pressed={selected}
                        onClick={() => selectSystemIcon(icon)}
                        className={`flex aspect-square items-center justify-center rounded-xl border p-1.5 transition hover:-translate-y-0.5 hover:bg-white/70 ${
                          selected
                            ? "border-cyan-400 bg-cyan-100/70 ring-2 ring-cyan-300/40"
                            : "border-white/70 bg-white/45"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={icon.path} alt="" className="size-full object-contain" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-white/80 bg-white/30 p-3 transition hover:bg-white/50">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-white/55 text-[#238ec2]">
                    <Upload size={18} />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-[#0a1626]">
                      {draft.icon_blob ? "Substituir imagem" : "Enviar imagem"}
                    </span>
                    <span className="block text-xs text-[rgba(10,22,38,0.5)]">
                      PNG, JPG, WebP ou GIF — até 1 MB
                    </span>
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => handleCustomIcon(event.target.files?.[0])}
                  />
                </label>
              )}
              {fileError && <p className="mt-2 text-xs font-semibold text-red-600">{fileError}</p>}
            </div>
          </AdminField>
        </div>

        {feedback && !feedback.ok && (
          <p role="status" className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/8 px-4 py-3 text-xs font-medium text-red-600">
            <TriangleAlert size={15} />
            {feedback.message}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="admin-btn admin-btn-ghost">
            Cancelar
          </button>
          <button type="submit" disabled={pending} className="admin-btn admin-btn-primary disabled:opacity-50">
            {pending ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>
    </div>
  );
}

function DeleteLinkModal({
  link,
  pending,
  onClose,
  onConfirm,
}: {
  link: AdminLinkRow;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="admin-modal-overlay">
      <div className="admin-modal admin-fade-in">
        <h2 className="text-lg font-bold text-[#0a1626]">Excluir link</h2>
        <p className="mt-2 text-sm leading-relaxed text-[rgba(10,22,38,0.6)]">
          Tem certeza que quer excluir <span className="font-semibold text-[#0a1626]">{link.title}</span> de @{link.user.username}? Isso não pode ser desfeito.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="admin-btn admin-btn-ghost">
            Cancelar
          </button>
          <button type="button" onClick={onConfirm} disabled={pending} className="admin-btn admin-btn-danger disabled:opacity-50">
            {pending ? "Excluindo..." : "Excluir"}
          </button>
        </div>
      </div>
    </div>
  );
}

function AdminField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[rgba(10,22,38,0.5)]">{label}</span>
      {children}
    </label>
  );
}
