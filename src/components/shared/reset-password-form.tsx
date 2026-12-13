"use client";

import { motion } from "framer-motion";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { CheckCircle2, Loader2, Mail, RotateCcw, X } from "lucide-react";
import { resetPasswordAction } from "@/lib/actions/auth";
import { resetPasswordSchema, type ResetPasswordInput } from "@/lib/validations/auth";

const RESEND_COOLDOWN_SEC = 60;

const fieldAnimation = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

const glassInput = "h-12 w-full rounded-xl border border-white/70 bg-white/40 px-4 pl-11 text-sm text-ocean placeholder:text-ocean/50 backdrop-blur-md transition-all focus:border-white/90 focus:bg-white/60 focus:shadow-lg focus:outline-none";

const glassButton = "inline-flex min-h-[44px] items-center justify-center gap-2 h-13 w-full rounded-xl bg-gradient-to-b from-cyan-400 to-blue-500 text-white font-bold text-sm shadow-lg shadow-cyan-300/40 transition-all duration-200 hover:from-cyan-300 hover:to-blue-400 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-cyan-300/50 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

const glassGhostButton = "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/70 bg-white/40 px-4 text-sm font-bold text-ocean backdrop-blur-md transition-all hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60";

function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  const maskedLocal = local.length > 1 ? `${local[0]}***` : "***";
  const dot = domain.lastIndexOf(".");
  const maskedDomain =
    dot > 0 ? `${domain.slice(0, 1)}***${domain.slice(dot)}` : "***";
  return `${maskedLocal}@${maskedDomain}`;
}

export function ResetPasswordForm() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<"idle" | "sent" | "error">("idle");
  const [resendError, setResendError] = useState<string | null>(null);

  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: "" },
  });

  useEffect(() => {
    if (!success) return;
    const timer = setInterval(
      () => setCooldown((value) => (value > 0 ? value - 1 : 0)),
      1000,
    );
    return () => clearInterval(timer);
  }, [success]);

  function onSubmit(values: ResetPasswordInput) {
    startTransition(async () => {
      const result = await resetPasswordAction(values);
      setMessage(result.message);
      if (result.ok) {
        setSentEmail(values.email);
        setCooldown(RESEND_COOLDOWN_SEC);
        setResendStatus("idle");
        setResendError(null);
        setSuccess(true);
      }
    });
  }

  async function handleResend() {
    if (resending || cooldown > 0) return;
    setResending(true);
    setResendError(null);
    try {
      const result = await resetPasswordAction({ email: sentEmail });
      if (result.ok) {
        setResendStatus("sent");
        setCooldown(RESEND_COOLDOWN_SEC);
      } else {
        setResendStatus("error");
        setResendError(result.message);
      }
    } catch {
      setResendStatus("error");
      setResendError("Não foi possível reenviar o email. Tente novamente.");
    } finally {
      setResending(false);
    }
  }

  function handleUseOtherEmail() {
    setSuccess(false);
    setMessage(null);
    setResendStatus("idle");
    setResendError(null);
    setCooldown(0);
  }

  if (success) {
    return (
      <div className="space-y-5">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4 rounded-2xl border border-green-300/40 bg-green-400/20 px-6 py-8 text-center backdrop-blur-sm"
        >
          <CheckCircle2 className="size-10 text-green-600" />
          <div aria-live="polite">
            <p className="text-sm font-bold text-green-700">{message}</p>
            <p className="mt-2 text-sm font-semibold text-green-700/80">
              Enviamos para{" "}
              <span className="font-black">{maskEmail(sentEmail)}</span>
            </p>
          </div>
          <p className="text-xs text-green-700/70">
            Não chegou? Verifique a caixa de spam ou promoções.
          </p>
        </motion.div>

        {/* Resend status announcements for screen readers */}
        <div aria-live="polite" className="text-center text-sm">
          {resendStatus === "sent" ? (
            <p className="font-bold text-green-700">Email reenviado.</p>
          ) : null}
          {resendStatus === "error" && resendError ? (
            <p role="alert" className="font-bold text-red-600">
              {resendError}
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={handleResend}
          disabled={resending || cooldown > 0}
          className={glassButton}
        >
          {resending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <RotateCcw size={16} />
          )}
          {resending
            ? "Reenviando..."
            : cooldown > 0
              ? `Reenviar em ${cooldown}s`
              : "Reenviar email"}
        </button>

        <button
          type="button"
          onClick={handleUseOtherEmail}
          className={glassGhostButton}
        >
          Usar outro email
        </button>

        <Link
          href="/login"
          className="block text-center text-sm font-bold text-ocean transition hover:text-ocean-light"
        >
          Voltar para login →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {message ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="flex items-center gap-2 rounded-2xl border border-red-300/40 bg-red-400/20 px-4 py-3 text-sm font-medium text-red-700 backdrop-blur-sm"
          >
            <X className="size-4 shrink-0" />
            <span>{message}</span>
          </motion.div>
        ) : null}

        <motion.div {...fieldAnimation} transition={{ delay: 0.05 }}>
          <div>
            <label className="mb-2 block text-sm font-bold text-ocean">
              E-mail
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 z-10 text-ocean/60" size={16} />
              <input
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="seu@email.com"
                className={glassInput}
                {...form.register("email")}
              />
            </div>
            {form.formState.errors.email?.message ? (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-1.5 text-xs font-medium text-red-600"
              >
                {form.formState.errors.email.message}
              </motion.p>
            ) : null}
          </div>
        </motion.div>

        <motion.div {...fieldAnimation} transition={{ delay: 0.08 }}>
          <button
            type="submit"
            className={glassButton}
            disabled={pending}
          >
            {pending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Mail size={16} />
            )}
            Enviar recuperação
          </button>
        </motion.div>
      </form>

      <motion.p
        {...fieldAnimation}
        transition={{ delay: 0.11 }}
        className="text-center text-sm text-ocean/70"
      >
        Lembrou sua senha?{" "}
        <Link
          href="/login"
          className="font-bold text-ocean transition hover:text-ocean-light"
        >
          Fazer login →
        </Link>
      </motion.p>
    </div>
  );
}
