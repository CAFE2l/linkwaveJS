import styles from "./not-found.module.css";

/** Deterministic PRNG so server and client render identical stars (no hydration shift). */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(404);

const STARS = Array.from({ length: 90 }, (_, i) => ({
  id: i,
  left: rand() * 100,
  top: rand() * 100,
  size: rand() < 0.82 ? rand() * 1.6 + 0.8 : rand() * 2 + 2.4,
  delay: -(rand() * 6),
  duration: 2.4 + rand() * 3.6,
  tinted: rand() < 0.18,
}));

export default function StarField() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {STARS.map((s) => (
        <span
          key={s.id}
          className={styles.star}
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            background: s.tinted ? "rgba(186, 230, 253, 1)" : "#ffffff",
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
