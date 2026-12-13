"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import styles from "./not-found.module.css";

export default function FloatingLogo() {
  const tiltRef = useRef<HTMLDivElement>(null);

  // Light pointer tilt (desktop only), throttled via requestAnimationFrame.
  // Disabled on touch devices and for reduced-motion users (CSS also stops the float).
  useEffect(() => {
    const tilt = tiltRef.current;
    if (!tilt) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let frame = 0;
    let pending: { x: number; y: number } | null = null;

    const apply = () => {
      frame = 0;
      if (!pending) return;
      tilt.style.transform = `rotateY(${pending.x * 10}deg) rotateX(${-pending.y * 10}deg)`;
    };

    const onMove = (e: PointerEvent) => {
      pending = {
        x: e.clientX / window.innerWidth - 0.5,
        y: e.clientY / window.innerHeight - 0.5,
      };
      if (!frame) frame = requestAnimationFrame(apply);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      className={`${styles.stage} relative aspect-square w-[clamp(6.5rem,24vw,9.5rem)]`}
    >
      {/* Glow / halo behind the logo */}
      <div
        aria-hidden="true"
        className={`${styles.halo} absolute -inset-10 rounded-full`}
      />
      <div className={styles.float}>
        <div ref={tiltRef} className={styles.tilt}>
          <Image
            src="/favicon.png"
            alt="Logo do LinkWave"
            width={256}
            height={256}
            priority
            sizes="(max-width: 640px) 104px, 152px"
            className={`${styles.logoImg} h-auto w-full`}
          />
          {/* Subtle reflective highlight */}
          <div
            aria-hidden="true"
            className={`${styles.highlight} pointer-events-none absolute inset-0`}
          />
        </div>
      </div>
      {/* Soft shadow on the "floor" below, synced inversely with the float */}
      <div
        aria-hidden="true"
        className={`${styles.floorShadow} absolute -bottom-5 left-1/2 h-6 w-3/4 rounded-full`}
      />
    </div>
  );
}
