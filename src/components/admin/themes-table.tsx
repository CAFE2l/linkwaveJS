"use client";

import { motion } from "framer-motion";
import { Eye, Palette, Type, Link2, SquareDashed, Shapes } from "lucide-react";
import {
  THEME_NAMES,
  FONT_STYLES,
  CARD_STYLES,
  ICON_STYLES,
  BG_TYPES,
  BANNER_STYLES,
} from "./theme-helpers";

export type ThemeRow = {
  id: string;
  username: string;
  email: string;
  theme_json: Record<string, unknown>;
  created_at: string;
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },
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

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/50 bg-white/35 px-2.5 py-1 text-[11px] font-semibold text-[rgba(10,22,38,0.7)]">
      {children}
    </span>
  );
}

export function AdminThemesTable({
  themes,
  onPreview,
}: {
  themes: ThemeRow[];
  onPreview: (theme: ThemeRow) => void;
}) {
  return (
    <motion.div
      className="overflow-x-auto admin-scrollbar"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <table className="admin-table min-w-[720px]">
        <thead>
          <tr>
            <th>Usuário</th>
            <th>Email</th>
            <th>Configuração</th>
            <th className="text-right">Ações</th>
          </tr>
        </thead>
        <tbody>
          {themes.map((item) => (
            <ThemeRowContent key={item.id} item={item} onPreview={onPreview} />
          ))}
          {themes.length === 0 && (
            <tr>
              <td colSpan={4} className="px-6 py-12 text-center text-sm text-[rgba(10,22,38,0.5)]">
                Nenhum tema personalizado encontrado.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </motion.div>
  );
}

function ThemeRowContent({
  item,
  onPreview,
}: {
  item: ThemeRow;
  onPreview: (theme: ThemeRow) => void;
}) {
  const t = item.theme_json;

  const themeName = THEME_NAMES[t.theme_id as string] ?? "Personalizado";
  const fontLabel = FONT_STYLES[t.font_style as string]?.label ?? "—";
  const cardLabel = CARD_STYLES[t.card_glass_style as string] ?? "—";
  const iconLabel = ICON_STYLES[t.icon_style as string] ?? "—";
  const bgType = BG_TYPES[t.background_type as string] ?? null;
  const bannerType = BANNER_STYLES[t.banner_style as string] ?? null;

  return (
    <motion.tr variants={itemVariants}>
      <td>
        <span className="font-medium text-[#0a1626]">@{item.username}</span>
      </td>
      <td className="text-[rgba(10,22,38,0.6)]">{item.email}</td>
      <td>
        <div className="flex flex-wrap gap-1.5">
          <Badge>
            <Palette size={11} />
            {themeName}
          </Badge>
          {fontLabel !== "—" && (
            <Badge>
              <Type size={11} />
              {fontLabel}
            </Badge>
          )}
          {cardLabel !== "—" && (
            <Badge>
              <SquareDashed size={11} />
              {cardLabel}
            </Badge>
          )}
          {iconLabel !== "—" && (
            <Badge>
              <Shapes size={11} />
              {iconLabel}
            </Badge>
          )}
          {bgType && (
            <Badge>
              <Palette size={11} />
              {bgType}
            </Badge>
          )}
          {bannerType && (
            <Badge>
              <Palette size={11} />
              {bannerType}
            </Badge>
          )}
        </div>
      </td>
      <td className="text-right">
        <button
          type="button"
          onClick={() => onPreview(item)}
          className="admin-btn admin-btn-ghost !px-3 !py-1.5 text-xs"
        >
          <Eye size={13} />
          Ver configuração
        </button>
      </td>
    </motion.tr>
  );
}
