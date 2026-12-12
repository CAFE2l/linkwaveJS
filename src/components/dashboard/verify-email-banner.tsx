"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MailCheck, RefreshCw, Loader2 } from "lucide-react";
import { auth } from "@/lib/firebase/client";

const COOLDOWN_MS = 60_000;
const STORAGE_KEY = "linkwave:verify-email-sent-at";

export function VerifyEmailBanner({ emailVerified }: { emailVerified: boolean }) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error" | "info"; text: string } | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  useEffect(() => {
    function tick() {
      const sentAt = Number(localStorage.getItem(STORAGE_KEY) ?? 0);
      const left = Math.max(0, Math.ceil((sentAt + COOLDOWN_MS - Date.now()) / 1000));
      setCooldownLeft(left);
    }
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  const sendVerification = useCallback(async () => {
    setSending(true);
    setMessage(null);
    try {
      let headers: Record<string, string> = {};
      if (auth.currentUser) {
        headers = { Authorization: `Bearer ${await auth.currentUser.getIdToken()}` };
      }
      const response = await fetch("/api/auth/send-verification", {
        method: "POST",
        headers,
      });
      const body = (await response.json().catch(() => null)) as { code?: string } | null;
      const code = body?.code ?? `HTTP_${response.status}`;

      if (response.ok && code === "VERIFICATION_EMAIL_SENT") {
        localStorage.setItem(STORAGE_KEY, String(Date.now()));
        setCooldownLeft(60);
        setMessage({
          kind: "ok",
          text: "Email de verificação enviado. Confira sua caixa de entrada.",
        });
      } else if (code === "ALREADY_VERIFIED") {
        setMessage({ kind: "info", text: "Seu email já está verificado. Atualize o status abaixo." });
      } else if (code === "RATE_LIMITED") {
        setMessage({ kind: "error", text: "Aguarde um pouco antes de solicitar outro email." });
      } else if (code === "RESEND_NOT_CONFIGURED") {
        setMessage({
          kind: "error",
          text: "Envio de email não configurado no servidor (RESEND_API_KEY ausente).",
        });
      } else {
        console.error("send-verification failed:", code);
        setMessage({ kind: "error", text: `Não foi possível enviar o email de verificação (${code}).` });
      }
    } catch {
      console.error("send-verification failed: NETWORK_ERROR");
      setMessage({ kind: "error", text: "Falha de rede ao solicitar o email de verificação." });
    } finally {
      setSending(false);
    }
  }, []);

  const refreshStatus = useCallback(async () => {
    setChecking(true);
    setMessage(null);
    try {
      const currentUser = auth.currentUser;
      if (currentUser) {
        await currentUser.reload();
        if (currentUser.emailVerified) {
          // Mint a fresh session cookie so the server sees the new claim.
          const idToken = await currentUser.getIdToken(true);
          await fetch("/api/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idToken }),
          });
          router.refresh();
          return;
        }
        setMessage({
          kind: "info",
          text: "Ainda não detectamos a verificação. Abra o link no email e tente de novo.",
        });
      } else {
        // Email/password users have no client-side Firebase session; the
        // session cookie claim only updates on a new login.
        router.refresh();
        setMessage({
          kind: "info",
          text: "Se você já verificou, saia e entre novamente para atualizar o status.",
        });
      }
    } catch (error: unknown) {
      const code = error instanceof Error ? error.message : "REFRESH_UNKNOWN_ERROR";
      console.error("verify status refresh failed:", code);
      setMessage({ kind: "error", text: `Não foi possível atualizar o status (${code}).` });
    } finally {
      setChecking(false);
    }
  }, [router]);

  if (emailVerified) return null;

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-amber-300/50 bg-amber-300/20 px-5 py-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <MailCheck className="mt-0.5 size-5 shrink-0 text-amber-600" />
        <div>
          <p className="text-sm font-bold text-ocean">Confirme seu email</p>
          <p className="text-xs text-ocean/70">
            Enviamos um link de verificação no seu cadastro. Confirme para não perder acesso.
          </p>
          {message && (
            <p
              role={message.kind === "error" ? "alert" : undefined}
              className={`mt-1 text-xs font-medium ${
                message.kind === "error"
                  ? "text-red-600"
                  : message.kind === "ok"
                    ? "text-green-700"
                    : "text-ocean/70"
              }`}
            >
              {message.text}
            </p>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={sendVerification}
          disabled={sending || cooldownLeft > 0}
          className="inline-flex h-9 items-center gap-2 rounded-full bg-gradient-to-b from-cyan-400 to-blue-500 px-4 text-xs font-bold text-white shadow-md shadow-cyan-300/40 transition hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50"
        >
          {sending ? <Loader2 className="size-3.5 animate-spin" /> : null}
          {cooldownLeft > 0 ? `Reenviar em ${cooldownLeft}s` : "Reenviar email de verificação"}
        </button>
        <button
          type="button"
          onClick={refreshStatus}
          disabled={checking}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-white/60 bg-white/40 px-4 text-xs font-bold text-ocean backdrop-blur-md transition hover:bg-white/60 disabled:opacity-50"
        >
          {checking ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
          Já verifiquei
        </button>
      </div>
    </div>
  );
}
