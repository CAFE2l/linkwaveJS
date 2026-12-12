"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { UserThemeConfig } from "@/types/database";

const INTENSITY = {
  low: { rotate: 4, glare: 0.16, shadow: 0.22, depth: 0.6 },
  medium: { rotate: 7, glare: 0.28, shadow: 0.34, depth: 1 },
  high: { rotate: 10, glare: 0.42, shadow: 0.46, depth: 1.4 },
} as const;

const CARD_3D_CSS = `
  .ut3d { position: relative; }
  .ut3d-tilt {
    position: relative;
    transform:
      perspective(1100px)
      rotateX(calc(var(--py, 0) * var(--ut3d-tilt, 7) * -2 * 1deg))
      rotateY(calc(var(--px, 0) * var(--ut3d-tilt, 7) * 2 * 1deg));
    transform-style: preserve-3d;
    transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .ut3d-live .ut3d-tilt,
  .ut3d-live .ut3d-layer { will-change: transform; }
  .ut3d-live .ut3d-tilt { transition: none; }

  /* Parallax layers: --px/--py in [-0.5, 0.5], --ut3d-ds scales with the
     "Intensidade" setting and inversely with the card height. */
  .ut3d-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    transform: translate3d(
      calc(var(--px, 0) * var(--ut3d-ds, 0) * var(--ut3d-depth, 0) * 1px),
      calc(var(--py, 0) * var(--ut3d-ds, 0) * var(--ut3d-depth, 0) * 0.6px),
      0
    );
  }
  .ut3d-bg {
    --ut3d-depth: -16;
    background: var(--ut-bg);
    background-size: var(--ut-bg-size, 100%);
    filter: blur(7px) saturate(125%);
    border-radius: inherit;
  }
  .ut3d-bg,
  .ut3d-blobs {
    transform: translate3d(
      calc(var(--px, 0) * var(--ut3d-ds, 0) * var(--ut3d-depth, 0) * 1px),
      calc(var(--py, 0) * var(--ut3d-ds, 0) * var(--ut3d-depth, 0) * 0.6px),
      0
    ) scale(1.14);
  }
  .ut3d-blobs {
    --ut3d-depth: -9;
    filter: blur(26px);
  }
  .ut3d-stars {
    --ut3d-depth: -5;
    background-image:
      radial-gradient(1.6px 1.6px at 22% 28%, rgba(255,255,255,0.95), transparent 60%),
      radial-gradient(1.2px 1.2px at 68% 12%, rgba(255,255,255,0.8), transparent 60%),
      radial-gradient(1.8px 1.8px at 82% 58%, rgba(255,255,255,0.85), transparent 60%),
      radial-gradient(1.1px 1.1px at 40% 74%, rgba(255,255,255,0.75), transparent 60%),
      radial-gradient(1.5px 1.5px at 10% 62%, rgba(255,255,255,0.7), transparent 60%),
      radial-gradient(1.3px 1.3px at 92% 86%, rgba(255,255,255,0.8), transparent 60%);
    background-size: 260px 260px, 200px 200px, 320px 320px, 240px 240px, 180px 180px, 280px 280px;
    opacity: 0.55;
    animation: ut3d-twinkle 5s ease-in-out infinite;
  }
  @keyframes ut3d-twinkle {
    0%, 100% { opacity: 0.35; }
    50% { opacity: 0.7; }
  }
  @media (hover: none) {
    .ut3d-stars { display: none; }
  }

  .ut3d-shadow {
    position: absolute;
    inset: 6% -6% -4%;
    transform: translate3d(
      calc(var(--px, 0) * -14px),
      calc(var(--py, 0) * -10px),
      -70px
    );
    background: radial-gradient(58% 58% at 50% 50%, rgba(4, 24, 54, 0.4), transparent 72%);
    filter: blur(30px);
    opacity: var(--ut3d-shadow-o, 0.34);
    pointer-events: none;
  }
  .ut3d-glare {
    position: absolute;
    inset: 0;
    border-radius: var(--ut-card-radius, 24px);
    background: radial-gradient(
      460px circle at calc((var(--px, 0) + 0.5) * 100%) calc((var(--py, 0) + 0.5) * 100%),
      rgba(255,255,255,0.55),
      rgba(255,255,255,0.12) 42%,
      transparent 68%
    );
    mix-blend-mode: screen;
    opacity: var(--ut3d-glare-o, 0.28);
    pointer-events: none;
    transform: translateZ(70px);
  }
  .ut3d-edge {
    position: absolute;
    inset: 0;
    border-radius: var(--ut-card-radius, 24px);
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,0.55),
      inset 0 -1px 0 rgba(0,0,0,0.14),
      inset 1px 0 0 rgba(255,255,255,0.16),
      inset -1px 0 0 rgba(255,255,255,0.16);
    pointer-events: none;
    transform: translateZ(50px);
  }

  @media (hover: none) and (prefers-reduced-motion: no-preference) {
    .ut3d-tilt {
      transition: none;
      animation: ut3d-float 6s ease-in-out infinite;
    }
  }
  @keyframes ut3d-float {
    0%, 100% {
      transform: perspective(1100px)
        rotateX(calc(var(--py, 0) * var(--ut3d-tilt, 7) * -2 * 1deg))
        rotateY(calc(var(--px, 0) * var(--ut3d-tilt, 7) * 2 * 1deg))
        translateY(0);
    }
    50% {
      transform: perspective(1100px)
        rotateX(calc(var(--py, 0) * var(--ut3d-tilt, 7) * -2 * 1deg))
        rotateY(calc(var(--px, 0) * var(--ut3d-tilt, 7) * 2 * 1deg))
        translateY(-8px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .ut3d-tilt {
      transform: none !important;
      animation: none !important;
    }
    .ut3d-layer, .ut3d-glare, .ut3d-shadow { transform: none !important; }
    .ut3d-stars { display: none !important; }
    .ut3d-glare { opacity: 0.1; }
  }
`;

export function ProfileCard3D({
  theme,
  children,
  className,
}: {
  theme: UserThemeConfig;
  children: ReactNode;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const enabled = theme.card_3d_enabled;
  const intensity = INTENSITY[theme.card_3d_intensity] ?? INTENSITY.medium;

  useEffect(() => {
    const wrap = wrapRef.current;
    const tilt = tiltRef.current;
    if (!enabled || !wrap || !tilt) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let rect = wrap.getBoundingClientRect();
    let moveRaf = 0;
    let swayRaf = 0;
    let progress = 0;
    let hovered = false;
    let inView = true;
    let tabVisible = !document.hidden;
    let latestEvent: PointerEvent | null = null;
    let liveClass = false;
    let liveTimeout: ReturnType<typeof setTimeout> | undefined;

    const setLive = (active: boolean) => {
      if (active === liveClass) return;
      liveClass = active;
      wrap.classList.toggle("ut3d-live", active);
    };

    // Cached rect + tall-card scaling: a taller card tilts and drifts less.
    const measure = () => {
      rect = wrap.getBoundingClientRect();
      const height = Math.max(tilt.offsetHeight, 1);
      const heightScale = Math.min(Math.max(600 / height, 0.3), 1);
      tilt.style.setProperty(
        "--ut3d-tilt",
        Math.max(3, intensity.rotate * heightScale).toFixed(2),
      );
      tilt.style.setProperty("--ut3d-ds", (intensity.depth * heightScale).toFixed(3));
    };
    measure();

    const applyPoint = (px: number, py: number) => {
      tilt.style.setProperty("--px", px.toFixed(4));
      tilt.style.setProperty("--py", py.toFixed(4));
    };

    const sway = () => {
      swayRaf = requestAnimationFrame(sway);
      const animating = tabVisible && inView && !(finePointer && hovered);
      setLive(animating);
      if (!animating) return;
      progress += 0.004;
      applyPoint(Math.sin(progress) * 0.35, Math.cos(progress * 0.8) * 0.16);
    };
    swayRaf = requestAnimationFrame(sway);

    const onMove = (event: PointerEvent) => {
      if (!finePointer) return;
      latestEvent = event;
      if (moveRaf) return;
      moveRaf = requestAnimationFrame(() => {
        moveRaf = 0;
        const e = latestEvent;
        if (!e) return;
        const px = Math.min(
          Math.max((e.clientX - rect.left) / rect.width - 0.5, -0.6),
          0.6,
        );
        const py = Math.min(
          Math.max((e.clientY - rect.top) / rect.height - 0.5, -0.6),
          0.6,
        );
        applyPoint(px, py);
      });
    };

    const onEnter = () => {
      hovered = true;
      setLive(true);
      if (liveTimeout) {
        clearTimeout(liveTimeout);
        liveTimeout = undefined;
      }
    };
    const onLeave = () => {
      hovered = false;
      tilt.style.transition = "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)";
      applyPoint(0, 0);
      liveTimeout = setTimeout(() => {
        tilt.style.transition = "";
        liveTimeout = undefined;
      }, 650);
    };

    const refreshRect = () => {
      rect = wrap.getBoundingClientRect();
    };

    const onVisibility = () => {
      tabVisible = !document.hidden;
    };

    const observer = new IntersectionObserver((entries) => {
      inView = entries[0]?.isIntersecting ?? true;
    });
    observer.observe(wrap);
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(tilt);

    wrap.addEventListener("pointermove", onMove, { passive: true });
    wrap.addEventListener("pointerenter", onEnter);
    wrap.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", refreshRect, { passive: true, capture: true });
    window.addEventListener("resize", measure);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(swayRaf);
      if (moveRaf) cancelAnimationFrame(moveRaf);
      if (liveTimeout) clearTimeout(liveTimeout);
      observer.disconnect();
      resizeObserver.disconnect();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerenter", onEnter);
      wrap.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", refreshRect, { capture: true });
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", onVisibility);
      setLive(false);
    };
  }, [enabled, intensity.rotate, intensity.depth]);

  if (!enabled) {
    return <div className={className}>{children}</div>;
  }

  const blobColor = theme.banner_led_color || "#38bdf8";
  const glowColor = theme.link_glow_color || "#22d3ee";
  const accentColor = theme.avatar_led_color || glowColor;

  return (
    <div ref={wrapRef} className={`ut3d ${className ?? ""}`}>
      <div
        ref={tiltRef}
        className="ut3d-tilt"
        style={
          {
            transformStyle: "preserve-3d",
            "--ut3d-glare-o": String(intensity.glare * 0.6),
            "--ut3d-shadow-o": String(intensity.shadow * 0.6),
          } as React.CSSProperties
        }
      >
        <div className="ut3d-shadow" aria-hidden="true" />
        <div className="ut3d-layer ut3d-bg" aria-hidden="true" />
        <div
          className="ut3d-layer ut3d-blobs"
          aria-hidden="true"
          style={{
            background: `radial-gradient(42% 38% at 22% 24%, ${blobColor}59, transparent 70%), radial-gradient(50% 44% at 78% 66%, ${glowColor}4d, transparent 72%), radial-gradient(38% 32% at 52% 92%, ${accentColor}40, transparent 72%)`,
          }}
        />
        {theme.enable_particles && <div className="ut3d-layer ut3d-stars" aria-hidden="true" />}
        {children}
        <div className="ut3d-glare" aria-hidden="true" />
        <div className="ut3d-edge" aria-hidden="true" />
      </div>
      <style>{CARD_3D_CSS}</style>
    </div>
  );
}
