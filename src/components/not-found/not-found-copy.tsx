import Link from "next/link";
import styles from "./not-found.module.css";

export default function NotFoundCopy() {
  return (
    <div className="flex flex-col items-center text-center">
      <h1 className="w-full max-w-[420px] sm:max-w-[520px]">
        <svg
          className={styles.codeSvg}
          viewBox="0 0 360 136"
          role="img"
          aria-labelledby="notfound-404-title"
          focusable="false"
        >
          <title id="notfound-404-title">404 — Página não encontrada</title>
          <defs>
            <linearGradient id="notfound-404-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#cdeffd" />
              <stop offset="100%" stopColor="#7dd3fc" />
            </linearGradient>
          </defs>
          <text
            x="50%"
            y="108"
            textAnchor="middle"
            className={styles.codeText}
            fill="url(#notfound-404-gradient)"
            stroke="rgba(255, 255, 255, 0.45)"
            strokeWidth="0.75"
          >
            404
          </text>
        </svg>
      </h1>

      <p className="mt-2 text-xl font-extrabold text-white sm:text-2xl">
        Página não encontrada
      </p>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-sky-100/75 sm:text-base">
        O link que você tentou acessar não existe ou foi movido.
      </p>

      <Link
        href="/dashboard"
        className="glass-button mt-8 inline-flex min-h-11 items-center justify-center px-8 py-3 text-base focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cyan-200/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07182b] active:scale-[0.98]"
      >
        Voltar ao dashboard
      </Link>
    </div>
  );
}
