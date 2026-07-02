"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ExternalLink, Loader2, RotateCcw, X } from "lucide-react";
import { resetUserThemeAction } from "@/lib/actions/admin";
import { buildConfigGroups, FONT_STYLES } from "./theme-helpers";
import type { UserThemeConfig } from "@/types/database";

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const drawerVariants = {
  hidden: { x: "100%" },
  visible: {
    x: 0,
    transition: { type: "spring" as const, damping: 28, stiffness: 300, mass: 0.8 },
  },
  exit: {
    x: "100%",
    transition: { type: "spring" as const, damping: 30, stiffness: 350, mass: 0.8 },
  },
};

function hexToRgb(hex: string) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return { r: 255, g: 255, b: 255 };
  return {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  };
}

export function ThemePreviewDrawer({
  username,
  config,
  loading,
  onClose,
  onReset,
}: {
  username: string | null;
  config: UserThemeConfig | null;
  loading: boolean;
  onClose: () => void;
  onReset: () => void;
}) {
  const [resetting, startReset] = useState(false);
  const isOpen = !!config;

  useEffect(() => {
    startReset(false);
  }, [config]);

  function handleReset() {
    if (!username || resetting) return;
    startReset(true);
    onReset();
  }

  const fontInfo = config ? FONT_STYLES[config.font_style] : null;

  const portal = (
    <AnimatePresence>
      {isOpen && config && (
        <>
          <motion.div
            key="drawer-overlay"
            className="admin-drawer-overlay"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            key="drawer-panel"
            className="admin-drawer"
            variants={drawerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <div className="flex h-full flex-col">
              <div className="admin-drawer-header">
                <h2 className="text-lg font-bold text-[#0a1626]">Configuração do tema</h2>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex size-8 items-center justify-center rounded-lg text-[rgba(10,22,38,0.5)] transition hover:bg-white/50 hover:text-[#0a1626]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="admin-drawer-body flex-1 overflow-y-auto">
                {loading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 size={24} className="animate-spin text-[rgba(10,22,38,0.4)]" />
                  </div>
                )}

                {!loading && (
                  <div className="space-y-6">
                    {/* Mini preview card */}
                    <MiniPreview config={config} username={username ?? "usuário"} />

                    {/* Config groups */}
                    {buildConfigGroups(config as unknown as Record<string, unknown>).map((group) => (
                      <div key={group.title}>
                        <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[rgba(10,22,38,0.4)]">
                          <group.icon size={13} />
                          {group.title}
                        </h3>
                        <div className="space-y-1.5">
                          {group.items.map((item) => (
                            <div
                              key={item.label}
                              className="flex items-center justify-between rounded-xl bg-white/30 px-3.5 py-2.5"
                            >
                              <span className="flex items-center gap-2 text-sm text-[rgba(10,22,38,0.6)]">
                                <item.icon size={13} className="shrink-0 text-[rgba(10,22,38,0.35)]" />
                                {item.label}
                              </span>
                              <span className="flex items-center gap-2 text-sm font-semibold text-[#0a1626]">
                                {item.colorSwatch && (
                                  <span
                                    className="inline-block size-4 shrink-0 rounded-md border border-white/60"
                                    style={{ backgroundColor: item.colorSwatch }}
                                  />
                                )}
                                {item.label === "Fonte" && fontInfo ? (
                                  <span style={{ fontFamily: fontInfo.family }}>{fontInfo.label}</span>
                                ) : item.label === "Cartões" ? (
                                  <span>{item.value}</span>
                                ) : item.label === "Blur" &&
                                  config.card_blur !== undefined ? (
                                  <span className="tabular-nums">{config.card_blur}px</span>
                                ) : (
                                  <span>{item.value}</span>
                                )}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="admin-drawer-footer">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={resetting}
                  className="admin-btn admin-btn-ghost text-xs"
                >
                  <RotateCcw size={13} />
                  Resetar tema
                </button>
                <a
                  href={`/u/${username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-btn admin-btn-primary text-xs"
                >
                  <ExternalLink size={13} />
                  Ver página
                </a>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  if (typeof document === "undefined") return null;
  return createPortal(portal, document.body);
}

function MiniPreview({
  config,
  username,
}: {
  config: UserThemeConfig;
  username: string;
}) {
  const cardRgb = hexToRgb(config.card_color);
  const linkOpacity = Math.min(Math.max(config.card_opacity, 5), 100) / 100;
  const glassBg = `rgba(${cardRgb.r}, ${cardRgb.g}, ${cardRgb.b}, ${linkOpacity})`;
  const fontFamily = FONT_STYLES[config.font_style]?.family ?? "'Nunito', sans-serif";

  return (
    <div
      className="overflow-hidden rounded-2xl border border-white/50"
      style={{
        fontFamily,
        background: config.background_type === "gradient"
          ? `linear-gradient(160deg, ${config.background_gradient_start}, ${config.background_color}, ${config.background_gradient_end})`
          : config.background_type === "galaxy"
            ? "linear-gradient(135deg,#1e1b4b,#3730a3,#3b82f6)"
            : config.background_color,
        color: config.text_color_primary,
      }}
    >
      {/* Mini banner */}
      <div
        className="h-16 bg-gradient-to-br"
        style={{
          background: config.banner_style === "gradient"
            ? `linear-gradient(135deg, ${config.background_gradient_start}, ${config.button_color})`
            : config.banner_style === "led"
              ? `linear-gradient(90deg, ${config.banner_led_color}, ${config.link_glow_color})`
              : `linear-gradient(135deg, ${config.background_gradient_start}88, ${config.background_gradient_end}88)`,
        }}
      />

      {/* Mini avatar + name */}
      <div className="relative px-4 pb-2">
        <div className="-mt-6 mb-1 flex size-10 items-center justify-center rounded-full border-2"
          style={{
            borderColor: config.avatar_led_color,
            background: glassBg,
            backdropFilter: `blur(${config.card_blur}px)`,
          }}
        >
          <span className="text-xs font-bold" style={{ color: config.text_color_primary }}>
            {username[0].toUpperCase()}
          </span>
        </div>
        <p className="text-sm font-bold" style={{ color: config.text_color_primary }}>
          {username}
        </p>
        <p className="text-[11px]" style={{ color: config.text_color_secondary }}>
          @{username}
        </p>
      </div>

      {/* Mini link cards */}
      <div className="space-y-1.5 px-4 pb-4">
        {["Instagram", "GitHub", "Portfólio"].map((title) => (
          <div
            key={title}
            className="rounded-xl px-3.5 py-2 text-xs font-medium backdrop-blur-sm"
            style={{
              background: glassBg,
              borderColor: config.border_color,
              borderWidth: 1,
              color: config.text_color_primary,
              borderRadius: `${config.card_border_radius}px`,
              boxShadow: config.card_shadow ? `0 4px 16px ${config.link_glow_color}44` : "none",
            }}
          >
            {title}
          </div>
        ))}
      </div>
    </div>
  );
}
