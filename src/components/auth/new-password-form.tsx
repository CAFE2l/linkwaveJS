"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, KeyRound, Loader2, X } from "lucide-react";
import { auth } from "@/lib/firebase/client";
import {
  confirmPasswordReset,
  verifyPasswordResetCode,
} from "firebase/auth";
import { passwordSchema } from "@/lib/validations/auth";
import { PasswordStrengthMeter } from "@/components/auth/password-strength-meter";

const glassInput =
  "h-12 w-full rounded-xl border border-white/70 bg-white/40 px-4 text-sm text-ocean placeholder:text-ocean/50 backdrop-blur-md transition-all focus:border-white/90 focus:bg-white/60 focus:shadow-lg focus:outline-none";

const glassButton =
  "inline-flex items-center justify-center gap-2 h-13 w-full rounded-xl bg-gradient-to-b from-cyan-400 to-blue-500 text-white font-bold text-sm shadow-lg shadow-cyan-300/40 transition-all duration-200 hover:from-cyan-300 hover:to-blue-400 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-cyan-300/50 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

type Status = "verifying" | "ready" | "done";

function firebaseErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code: unknown }).code)
      : "unknown";

  switch (code) {
    case "auth/invalid-action-code":
    case "auth/expired-action-code":
      return "Este link de redefinição é inválido ou já expirou. Solicite um novo.";
    case "auth/weak-password":
      return "A senha é muito fraca. Use letras maiúsculas, minúsculas e números.";
    case "auth/user-disabled":
      return "Esta conta foi desativada. Fale com o suporte.";
    case "auth/network-request-failed":
      return "Falha de conexão. Verifique sua internet e tente novamente.";
    case "auth/too-many-requests":
      return "Muitas tentativas. Tente novamente mais tarde.";
    default:
      console.error("newPasswordForm: firebase error", { code });
      return "Não foi possível redefinir a senha. Tente novamente.";
  }
}

export function NewPasswordForm({ oobCode }: { oobCode: string }) {
  const [status, setStatus] = useState<Status>("verifying");
  const [resetEmail, setResetEmail] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    verifyPasswordResetCode(auth, oobCode)
      .then((email) => {
        if (!active) return;
        setResetEmail(email ?? null);
        setStatus("ready");
      })
      .catch((cause: unknown) => {
        if (!active) return;
        console.error("newPasswordForm: code verification failed", {
          code:
            typeof cause === "object" && cause !== null && "code" in cause
              ? String((cause as { code: unknown }).code)
              : "unknown",
        });
        setError(firebaseErrorMessage(cause));
        setStatus("verifying");
      });
    return () => {
      active = false;
    };
  }, [oobCode]);

  const passwordsMatch = password === confirmPassword;
  const passwordValid = passwordSchema.safeParse(password).success;
  const canSubmit = passwordValid && passwordsMatch && !submitting;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;

    setError(null);
    setSubmitting(true);
    try {
      await confirmPasswordReset(auth, oobCode, password);
      setStatus("done");
    } catch (cause: unknown) {
      setError(firebaseErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "verifying" && !error) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-ocean/70">
        <Loader2 className="size-8 animate-spin" />
        <p className="text-sm font-semibold">Validando seu link de redefinição...</p>
      </div>
    );
  }

  if (status === "done") {
    return (
      <div className="space-y-5">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4 rounded-2xl border border-green-300/40 bg-green-400/20 px-6 py-8 text-center backdrop-blur-sm"
        >
          <CheckCircle2 className="size-10 text-green-600" />
          <p className="text-sm font-bold text-green-700">
            Senha redefinida com sucesso! Faça login com sua nova senha.
          </p>
        </motion.div>
        <Link
          href="/login"
          className="block text-center text-sm font-bold text-ocean transition hover:text-ocean-light"
        >
          Ir para o login →
        </Link>
      </div>
    );
  }

  if (error && status !== "ready") {
    return (
      <div className="space-y-5">
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-300/40 bg-red-400/20 px-4 py-3 text-sm font-medium text-red-700 backdrop-blur-sm"
        >
          <X className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
        <Link
          href="/reset-password"
          className="block text-center text-sm font-bold text-ocean transition hover:text-ocean-light"
        >
          Solicitar novo link de recuperação →
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {resetEmail && (
        <p className="rounded-xl border border-white/60 bg-white/30 px-4 py-2.5 text-center text-xs font-semibold text-ocean/70 backdrop-blur-sm">
          Redefinindo a senha de <span className="font-black">{resetEmail}</span>
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-300/40 bg-red-400/20 px-4 py-3 text-sm font-medium text-red-700 backdrop-blur-sm"
        >
          <X className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label htmlFor="new-password" className="mb-2 block text-sm font-bold text-ocean">
          Nova senha
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={glassInput}
          placeholder="••••••••"
          required
          minLength={8}
        />
        <PasswordStrengthMeter password={password} />
      </div>

      <div>
        <label htmlFor="confirm-password" className="mb-2 block text-sm font-bold text-ocean">
          Confirmar nova senha
        </label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          className={glassInput}
          placeholder="••••••••"
          required
          minLength={8}
          aria-invalid={confirmPassword.length > 0 && !passwordsMatch}
        />
        {confirmPassword.length > 0 && !passwordsMatch && (
          <p className="mt-1.5 text-xs font-medium text-red-600">As senhas não conferem.</p>
        )}
      </div>

      <button type="submit" className={glassButton} disabled={!canSubmit}>
        {submitting ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
        Redefinir senha
      </button>
    </form>
  );
}
