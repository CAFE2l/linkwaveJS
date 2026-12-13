"use client";

import { useEffect, useRef } from "react";

export function StarCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Mobile-first: the starfield is a desktop garnish. On touch devices,
    // narrow screens and reduced-motion users it costs battery and frame
    // budget for no benefit, so don't even start the rAF loop.
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    const wideEnough = window.innerWidth >= 768;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!finePointer || !wideEnough || reducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W: number, H: number;
    let stars: Star[] = [];
    let shooters: Shooter[] = [];
    let t = 0;
    let rafId: number;
    let shooterTimeout: ReturnType<typeof setTimeout>;

    type Star = { x: number; y: number; r: number; base: number; spd: number; ph: number; blue: boolean };
    type Shooter = { x: number; y: number; len: number; spd: number; alpha: number; ang: number };

    function resize() {
      W = canvas!.width = window.innerWidth;
      H = canvas!.height = window.innerHeight;
    }

    function mkStars(n: number) {
      stars = Array.from({ length: n }, () => {
        const s = Math.random();
        return {
          x: Math.random() * W,
          y: Math.random() * H,
          r: 0.3 + s * 1.5,
          base: 0.2 + s * 0.6,
          spd: 0.003 + s * 0.01,
          ph: Math.random() * Math.PI * 2,
          blue: Math.random() > 0.65,
        };
      });
    }

    function spawnShooter() {
      shooters.push({
        x: Math.random() * W * 0.85,
        y: Math.random() * H * 0.35,
        len: 90 + Math.random() * 130,
        spd: 7 + Math.random() * 9,
        alpha: 1,
        ang: Math.PI / 5 + (Math.random() - 0.5) * 0.35,
      });
    }

    function scheduleShooter() {
      shooterTimeout = setTimeout(() => {
        spawnShooter();
        scheduleShooter();
      }, 2000 + Math.random() * 5000);
    }

    function draw() {
      // Pause the loop while the tab is hidden — no point burning frames.
      if (document.hidden) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      ctx!.clearRect(0, 0, W, H);
      t += 0.016;

      for (const s of stars) {
        const a = s.base + Math.sin(t * s.spd * 60 + s.ph) * (s.base * 0.55);
        ctx!.beginPath();
        ctx!.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx!.fillStyle = s.blue ? `rgba(180,215,255,${a})` : `rgba(255,255,255,${a})`;
        ctx!.fill();
      }

      shooters = shooters.filter((s) => s.alpha > 0);
      for (const s of shooters) {
        const dx = Math.cos(s.ang) * s.len;
        const dy = Math.sin(s.ang) * s.len;
        const g = ctx!.createLinearGradient(s.x, s.y, s.x - dx, s.y - dy);
        g.addColorStop(0, `rgba(200,230,255,${s.alpha})`);
        g.addColorStop(1, "rgba(200,230,255,0)");
        ctx!.beginPath();
        ctx!.moveTo(s.x, s.y);
        ctx!.lineTo(s.x - dx, s.y - dy);
        ctx!.strokeStyle = g;
        ctx!.lineWidth = 1.5;
        ctx!.stroke();
        s.x += Math.cos(s.ang) * s.spd;
        s.y += Math.sin(s.ang) * s.spd;
        s.alpha -= 0.02;
      }

      rafId = requestAnimationFrame(draw);
    }

    const starCount = () => Math.min(300, Math.max(120, Math.floor(W / 6)));

    resize();
    mkStars(starCount());
    scheduleShooter();
    draw();

    const onResize = () => { resize(); mkStars(starCount()); };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(shooterTimeout);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[1]"
    />
  );
}
