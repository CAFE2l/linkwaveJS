"use client";

import Image from "next/image";
import NextLink from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link2 } from "lucide-react";
import { BackgroundLayer } from "@/components/public-profile/background-layer";
import { ProfileAvatar } from "@/components/public-profile/profile-avatar";
import { ProfileBanner } from "@/components/public-profile/profile-banner";
import { ProfileCard3D } from "@/components/public-profile/profile-card-3d";
import { ProfileLinkButton } from "@/components/public-profile/profile-link-button";
import { StarCanvas } from "@/components/public-profile/star-canvas";
import { CustomLinkIcon } from "@/components/shared/custom-link-icon";
import { ThemeProviderShell } from "@/components/shared/theme-provider-shell";
import { useThemeContext } from "@/hooks/use-theme-context";
import { getIconFromUrl } from "@/lib/utils/url-to-icon";
import type { AppUser, Link, UserThemeConfig } from "@/types/database";

const MAX_VISIBLE_LINKS = 12;

// Animates the card height while links are added/removed: a ResizeObserver
// tracks the inner content and the outer wrapper transitions its explicit
// height (~360ms). Starts as "auto" so the first paint never flashes.
function AutoHeight({ children }: { children: ReactNode }) {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const observer = new ResizeObserver(() => setHeight(inner.offsetHeight));
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      style={{
        height: height ?? "auto",
        overflow: "hidden",
        transition: "height 360ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <div ref={innerRef} style={{ display: "flow-root" }}>
        {children}
      </div>
    </div>
  );
}

type PublicProfileViewProps = {
  user: AppUser;
  links: Link[];
  theme: UserThemeConfig;
  bio?: string;
  mode?: "public" | "preview";
};

function trackPinnedClick(link: Link) {
  const payload = JSON.stringify({
    linkId: link.id,
    eventType: "social_click",
  });
  const blob = new Blob([payload], { type: "application/json" });
  if (!navigator.sendBeacon?.("/api/click", blob)) {
    fetch("/api/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => null);
  }
}

function PinnedLinkIcon({ link, compact }: { link: Link; compact: boolean }) {
  const theme = useThemeContext();
  const storedIcon = link.icone || link.icon;
  const iconName =
    storedIcon && storedIcon !== "link"
      ? storedIcon
      : getIconFromUrl(link.url);
  const sizeClass = compact ? "size-8" : "size-11";
  const imageSize = compact ? 16 : 22;

  return (
    <a
      href={link.url}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackPinnedClick(link)}
      title={link.title}
      aria-label={link.title}
      data-hover={theme?.link_hover_effect ?? "lift"}
      data-glow="true"
      className={`${sizeClass} ut-link-hover group inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.08] backdrop-blur-md hover:bg-white/15`}
    >
      {link.is_custom_icon && link.icon_blob ? (
        <CustomLinkIcon
          src={link.icon_blob}
          alt=""
          className={`${compact ? "size-7" : "size-10"} border-0 bg-transparent shadow-none`}
        />
      ) : iconName && iconName !== "link" ? (
        <Image
          src={`/imgs/icons/links/${iconName}.png`}
          alt=""
          width={imageSize}
          height={imageSize}
          className="object-contain transition-transform duration-300 group-hover:scale-110"
          unoptimized
        />
      ) : (
        <Link2 size={compact ? 14 : 18} />
      )}
    </a>
  );
}

export function PublicProfileView({
  user,
  links,
  theme,
  bio = "",
  mode = "public",
}: PublicProfileViewProps) {
  const isPreview = mode === "preview";
  const isGalaxy = theme.theme_id === "galaxy_led";
  const hasGradientBanner = theme.banner_style === "gradient";
  const [showAllLinks, setShowAllLinks] = useState(false);
  // Pinned links always stay visible: they are force-appended when the
  // collapsed view would hide them.
  const visibleLinks = useMemo(() => {
    if (isPreview || showAllLinks || links.length <= MAX_VISIBLE_LINKS) {
      return links;
    }
    const first = links.slice(0, MAX_VISIBLE_LINKS);
    const firstIds = new Set(first.map((link) => link.id));
    const pinnedRest = links.filter(
      (link) => link.pinned && !firstIds.has(link.id),
    );
    return [...first, ...pinnedRest];
  }, [links, showAllLinks, isPreview]);
  const pinnedLinks = links.filter((link) => link.pinned).slice(0, 5);
  const d3 = theme.card_3d_enabled;
  // Inner elements share the card tilt through --px/--py; `drift` gives each
  // one its own parallax speed (banner moves more, links less).
  const depth = (z: number, drift = 0.35) =>
    d3
      ? ({
          transform: `translate3d(calc(var(--px, 0) * var(--ut3d-ds, 0) * ${(z * drift).toFixed(1)}px), calc(var(--py, 0) * var(--ut3d-ds, 0) * ${(z * drift * 0.7).toFixed(1)}px), ${z}px)`,
          transformStyle: "preserve-3d",
        } as const)
      : undefined;

  useEffect(() => {
    if (isPreview) return;
    fetch("/api/analytics/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id }),
      keepalive: true,
    }).catch(() => null);
  }, [isPreview, user.id]);

  const emptyLinks = (
    <div
      className={`${isPreview ? "p-3 text-xs" : "p-4 text-sm"} rounded-2xl text-center font-semibold`}
      style={{
        background: "var(--ut-link-bg, rgba(255,255,255,0.16))",
        border: "1px solid var(--ut-card-glass-border, rgba(255,255,255,0.3))",
        color: "var(--ut-text-secondary)",
      }}
    >
      Este perfil ainda não publicou links.
    </div>
  );

  const linkItems = visibleLinks.map((link) => (
    <motion.div
      key={link.id}
      layout
      initial={{ opacity: 0, y: 18, z: -40 }}
      animate={{ opacity: 1, y: 0, z: 0 }}
      exit={{
        opacity: 0,
        y: -10,
        scale: 0.97,
        transition: { duration: 0.18, ease: "easeIn" },
      }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      <ProfileLinkButton link={link} />
    </motion.div>
  ));

  return (
    <ThemeProviderShell theme={theme} compact={isPreview}>
      <div
        className={`relative isolate overflow-hidden ${
          isPreview ? "min-h-[520px]" : "min-h-screen"
        }`}
        style={{ color: "var(--ut-text-primary)", fontFamily: "var(--ut-font)" }}
      >
        {!isPreview && <BackgroundLayer theme={theme} />}

        {/* Nebula overlay for galaxy theme */}
        {isGalaxy && (
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <div className="absolute -inset-[25%] animate-[ut-nebulaMove_35s_ease_infinite] bg-[radial-gradient(ellipse_at_20%_35%,rgba(30,90,220,0.28),transparent_48%),radial-gradient(ellipse_at_78%_62%,rgba(20,65,190,0.22),transparent_46%),radial-gradient(ellipse_at_50%_90%,rgba(35,130,255,0.14),transparent_42%)] blur-3xl" />
          </div>
        )}

        {/* Star particles */}
        {theme.enable_particles && <StarCanvas />}

        {/* Background bubbles */}
        {theme.enable_background_bubbles && (
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <div className="absolute -left-28 top-8 size-80 rounded-full bg-emerald-200/25 blur-3xl" />
            <div className="absolute -right-28 top-1/3 size-96 rounded-full bg-cyan-300/25 blur-3xl" />
            <div className="absolute bottom-0 left-1/3 size-72 rounded-full bg-blue-300/15 blur-3xl" />
          </div>
        )}

        {/* Main content */}
        <main
          className={`relative z-10 mx-auto w-full ${
            isPreview
              ? "max-w-none p-2"
              : "max-w-xl px-4 py-6 sm:px-5 sm:py-10"
          }`}
        >
          {/* Premium card */}
          <ProfileCard3D theme={theme}>
          <motion.article
            className={`relative overflow-hidden border ${
              isPreview ? "rounded-[1.75rem] p-2.5" : "rounded-[2rem] p-3 sm:p-4"
            }`}
            animate={{
              borderRadius: theme.card_border_radius,
              boxShadow:
                theme.card_shadow
                  ? `0 28px 80px rgba(0,0,0,0.3), 0 0 32px ${theme.link_glow_color}33`
                  : isGalaxy && theme.enable_led_glow
                    ? `0 24px 70px rgba(0,0,0,0.34), 0 0 30px ${theme.link_glow_color}22`
                    : "0 18px 50px rgba(0,0,0,0.16)",
            }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            style={{
              background:
                "color-mix(in srgb, var(--ut-card-glass-bg, rgba(255,255,255,0.08)) 72%, transparent)",
              backdropFilter:
                "blur(min(var(--ut-card-blur, 14px), 18px)) saturate(165%)",
              WebkitBackdropFilter:
                "blur(min(var(--ut-card-blur, 14px), 18px)) saturate(165%)",
              borderColor: "rgba(255,255,255,0.16)",
              transformStyle: d3 ? "preserve-3d" : undefined,
            }}
          >
            {/* Banner */}
            <div style={depth(14, 0.9)}>
              <ProfileBanner
                bannerUrl={user.banner_url}
                username={user.username}
                theme={theme}
                compact={isPreview}
              />
            </div>

            {/* Avatar + Name + Bio – overlapping banner */}
            <div
              className={`relative text-center ${
                hasGradientBanner
                  ? isPreview
                    ? "-mt-20 px-2"
                    : "-mt-28 px-3"
                  : isPreview
                    ? "-mt-10 px-2"
                    : "-mt-12 px-3"
              }`}
              style={depth(30)}
            >
              <div style={depth(20)}>
                <ProfileAvatar
                  avatarUrl={user.avatar_url}
                  name={user.name || user.username}
                  theme={theme}
                  compact={isPreview}
                />
              </div>

              <h1
                className={`leading-tight tracking-tight drop-shadow-sm ${
                  isPreview
                    ? "mt-2.5 text-xl"
                  : "mt-3 text-2xl sm:text-[1.75rem]"
                }`}
                style={{
                  textShadow: hasGradientBanner
                    ? "0 2px 12px rgba(0,0,0,0.72)"
                    : undefined,
                  fontWeight: "var(--ut-font-weight, 900)",
                }}
              >
                {user.name || user.username}
              </h1>

              <p
                className={`${
                  isPreview ? "mt-0.5 text-xs" : "mt-1 text-sm"
                } font-bold`}
                style={{
                  color: "var(--ut-text-secondary)",
                  textShadow: hasGradientBanner
                    ? "0 2px 10px rgba(0,0,0,0.7)"
                    : undefined,
                }}
              >
                @{user.username}
              </p>

              {bio && (
                <p
                  className={`mx-auto max-w-sm leading-relaxed ${
                    isPreview
                      ? "mt-2 line-clamp-2 text-xs"
                      : "mt-2.5 text-sm"
                  }`}
                  style={{
                    color: "var(--ut-text-secondary)",
                    textShadow: hasGradientBanner
                      ? "0 2px 10px rgba(0,0,0,0.7)"
                      : undefined,
                  }}
                >
                  {bio}
                </p>
              )}

              {pinnedLinks.length > 0 && (
                <div
                  className={`flex flex-wrap items-center justify-center ${
                    isPreview ? "mt-2 gap-1.5" : "mt-4 gap-2.5"
                  }`}
                  onClickCapture={
                    isPreview
                      ? (event) => {
                          event.preventDefault();
                          event.stopPropagation();
                        }
                      : undefined
                  }
                >
                  {pinnedLinks.map((link) => (
                    <PinnedLinkIcon key={link.id} link={link} compact={isPreview} />
                  ))}
                </div>
              )}
            </div>

            {/* Gradient divider */}
            <div
              className={`${isPreview ? "mx-2 my-3" : "mx-4 my-5"} h-px`}
              style={{
                background:
                  "linear-gradient(90deg, transparent, var(--ut-card-glass-border, rgba(255,255,255,0.4)), transparent)",
              }}
            />

            {/* Links */}
            <div
              className={`${
                isPreview ? "space-y-2 px-1 pb-1" : "px-2 pb-2 sm:px-3"
              }`}
              style={depth(18)}
              onClickCapture={
                isPreview
                  ? (event) => {
                      event.preventDefault();
                      event.stopPropagation();
                    }
                  : undefined
              }
            >
              {isPreview ? (
                <div className="space-y-2">
                  {visibleLinks.length > 0 ? (
                    visibleLinks.map((link) => (
                      <ProfileLinkButton key={link.id} link={link} />
                    ))
                  ) : (
                    emptyLinks
                  )}
                </div>
              ) : (
                <AutoHeight>
                  <div className="space-y-3">
                    <AnimatePresence initial={false}>{linkItems}</AnimatePresence>
                    {visibleLinks.length === 0 && emptyLinks}
                    {links.length > MAX_VISIBLE_LINKS && (
                      <button
                        type="button"
                        onClick={() => setShowAllLinks((value) => !value)}
                        className="w-full rounded-2xl border border-white/25 bg-white/[0.08] px-4 py-3 text-center text-sm font-bold backdrop-blur-md transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/45"
                        style={{ color: "var(--ut-text-secondary)" }}
                      >
                        {showAllLinks
                          ? "Mostrar menos"
                          : `Ver todos os links (${links.length})`}
                      </button>
                    )}
                  </div>
                </AutoHeight>
              )}
            </div>
          </motion.article>
          </ProfileCard3D>

          {/* LinkWave badge — z-10 keeps it above the card's 3D shadow */}
          <div
            className={`${
              isPreview ? "mt-2.5" : "mt-4"
            } relative z-10 text-center`}
          >
            <NextLink
              href="/"
              tabIndex={isPreview ? -1 : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/15 font-black backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/25 hover:shadow-lg ${
                isPreview
                  ? "pointer-events-none px-3 py-1.5 text-[10px]"
                  : "px-4 py-2 text-xs"
              }`}
              style={{ color: "var(--ut-text-secondary)" }}
            >
              <Image
                src="/brand/icon.png"
                alt=""
                width={15}
                height={15}
                className="opacity-80"
              />
              LinkWave
            </NextLink>
          </div>
        </main>
      </div>
    </ThemeProviderShell>
  );
}
