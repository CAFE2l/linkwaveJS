"use client";

import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import googleIcon from "/public/imgs/icons/links/Google.png";

const ERROR_MESSAGES: Record<string, string> = {
  "auth/popup-blocked":
    "O navegador bloqueou a janela de login. Permita pop-ups para este site e tente novamente.",
  "auth/unauthorized-domain":
    "Este domínio não está autorizado no Firebase. Adicione-o em Authentication → Settings → Authorized domains.",
  "auth/operation-not-allowed":
    "O login com Google está desativado no Firebase. Ative-o em Authentication → Sign-in method.",
  "auth/network-request-failed":
    "Falha de rede ao falar com o Google. Verifique sua conexão e tente novamente.",
  USER_SYNC_FAILED:
    "Não foi possível criar sua sessão no servidor. Tente novamente em instantes.",
  EMAIL_CONFLICT:
    "Já existe uma conta com este e-mail. Entre com e-mail e senha para acessá-la.",
  MISSING_EMAIL:
    "Sua conta Google não informou um e-mail. Não é possível entrar sem e-mail.",
  EMAIL_NOT_VERIFIED:
    "Confirme seu email antes de entrar. Abra o link de verificação enviado no seu cadastro.",
};

function resolveAuthError(error: unknown): string {
  if (error instanceof Error) {
    const withCode = error as Error & { code?: string };
    return withCode.code ?? error.message;
  }
  return "AUTH_UNKNOWN_ERROR";
}

function describeAuthError(code: string): {
  kind: "cancel" | "error";
  message: string;
} {
  if (
    code === "auth/popup-closed-by-user" ||
    code === "auth/cancelled-popup-request"
  ) {
    return { kind: "cancel", message: "Login cancelado." };
  }
  if (code.startsWith("FIREBASE_")) {
    return {
      kind: "error",
      message: `Falha ao validar seu login no Firebase (${code}). Verifique a configuração do Firebase Admin.`,
    };
  }
  if (code.startsWith("SESSION_")) {
    return {
      kind: "error",
      message: `Não foi possível concluir o login (${code}). Tente novamente.`,
    };
  }
  return {
    kind: "error",
    message: ERROR_MESSAGES[code] ?? `Não foi possível concluir o login (${code}).`,
  };
}

export function GoogleAuthButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { signInWithGoogle } = useAuth();

  async function handleGoogleAuth() {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await signInWithGoogle();
      const next =
        new URLSearchParams(window.location.search).get("next") || "/dashboard";
      router.push(next);
      router.refresh();
    } catch (authError: unknown) {
      const code = resolveAuthError(authError);
      console.error("Google login failed:", code);
      const { kind, message } = describeAuthError(code);
      if (kind === "cancel") {
        setNotice(message);
      } else {
        setError(message);
      }
      setLoading(false);
    }
  }

  return (
    <div>
      <motion.button
        type="button"
        disabled={loading}
        onClick={handleGoogleAuth}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className="relative flex h-12 w-full items-center justify-center gap-3 overflow-hidden rounded-full border border-white/20 bg-gradient-to-b from-white/20 to-white/5 px-5 text-sm font-semibold text-foreground shadow-lg shadow-black/5 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/8 dark:from-white/8 dark:to-white/3"
      >
        <div className="pointer-events-none absolute inset-x-[15%] top-0 h-[1px] rounded-full bg-gradient-to-r from-transparent via-white/60 to-transparent" />
        {loading ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Image src={googleIcon} alt="" width={20} height={20} className="size-5" />
        )}
        <span>Continuar com Google</span>
      </motion.button>
      {error && (
        <p role="alert" className="mt-2 text-center text-xs font-bold text-red-600">
          {error}
        </p>
      )}
      {!error && notice && (
        <p className="mt-2 text-center text-xs text-ocean/70">{notice}</p>
      )}
    </div>
  );
}
