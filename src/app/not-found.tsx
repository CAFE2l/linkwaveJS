import type { Metadata } from "next";
import StarField from "@/components/not-found/star-field";
import FloatingLogo from "@/components/not-found/floating-logo";
import NotFoundCopy from "@/components/not-found/not-found-copy";
import styles from "@/components/not-found/not-found.module.css";

export const metadata: Metadata = {
  title: { absolute: "Página não encontrada | LinkWave" },
  description: "O link que você tentou acessar não existe ou foi movido.",
};

export default function NotFound() {
  return (
    <main
      className={`${styles.sky} relative flex min-h-dvh w-full items-center justify-center overflow-x-hidden px-4 py-10 sm:px-6`}
    >
      <StarField />
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center">
        <FloatingLogo />
        <div className="mt-6 w-full">
          <NotFoundCopy />
        </div>
      </div>
    </main>
  );
}
