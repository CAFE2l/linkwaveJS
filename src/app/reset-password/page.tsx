import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { ResetPasswordForm } from "@/components/shared/reset-password-form";
import { PublicPageLayout } from "@/components/shared/public-page-layout";
import { consumePasswordResetToken } from "@/lib/security/password-reset";

export const metadata: Metadata = {
  title: "Recuperar senha",
  description: "Receba um link seguro para redefinir sua senha no LinkWave.",
};

type Props = {
  searchParams: Promise<{ mode?: string; oobCode?: string; token?: string }>;
};

export default async function ResetPasswordPage({ searchParams }: Props) {
  const { oobCode, token } = await searchParams;

  // Emails carry our own single-use token. Consuming it hands off the
  // Firebase oobCode, which the client-side NewPasswordForm then uses.
  // Invalid/expired/already-used tokens land on a clear error state.
  let tokenError = false;
  if (!oobCode && token) {
    const consumed = await consumePasswordResetToken(token);
    if (consumed) {
      redirect(`/reset-password?oobCode=${encodeURIComponent(consumed)}`);
    }
    tokenError = true;
  }

  const isResetConfirmation = Boolean(oobCode);
  return (
    <PublicPageLayout isLoggedIn={false}>
      <div className="page-container flex flex-1 flex-col justify-center pb-8 pt-24">
        <section className="grid items-center gap-12 lg:grid-cols-[1fr_28rem]">
          <div className="hidden lg:block">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/40 px-4 py-2 text-sm font-bold text-ocean shadow-sm backdrop-blur-md">
              <Sparkles className="size-4" />
              Recuperação segura
            </div>
            <h1 className="max-w-2xl text-5xl font-black leading-tight tracking-tight text-ocean" style={{ textShadow: "0 2px 0 rgba(255,255,255,0.5)" }}>
              Esqueceu sua senha?
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted">
              Receba um link seguro no seu email para redefinir sua senha e
              voltar a surfar na sua onda de links.
            </p>
          </div>

          <div className="mx-auto w-full max-w-md">
            <div className="glass-card-strong p-8 sm:p-10">
              <div className="mb-8 text-center">
                <div className="relative mx-auto mb-5 flex size-[4.5rem] items-center justify-center rounded-[1.25rem] bg-gradient-to-br from-cyan-300/40 to-blue-400/30 p-0 shadow-inner">
                  <div className="absolute inset-0 rounded-[1.25rem] bg-gradient-to-b from-white/40 to-transparent opacity-60" />
                  <Image
                    src="/brand/icon.png"
                    alt="LinkWave"
                    width={56}
                    height={56}
                    className="relative drop-shadow-xl"
                    priority
                  />
                </div>
                <h2 className="text-3xl font-black text-ocean" style={{ textShadow: "0 1px 0 rgba(255,255,255,0.8)" }}>{isResetConfirmation ? "Definir nova senha" : "Recuperar senha"}</h2>
                <p className="mt-2 text-sm text-ocean/70">
                  {isResetConfirmation
                    ? "Escolha uma nova senha para sua conta."
                    : "Receba um link seguro para redefinir sua senha."}
                </p>
              </div>

              {isResetConfirmation ? (
                <NewPasswordForm oobCode={oobCode!} />
              ) : tokenError ? (
                <div className="space-y-5 text-center">
                  <div className="rounded-2xl border border-amber-300/40 bg-amber-400/20 px-6 py-8 backdrop-blur-sm">
                    <p className="text-sm font-bold text-amber-800">
                      Este link de redefinição é inválido ou já expirou.
                    </p>
                    <p className="mt-2 text-sm text-amber-800/80">
                      Solicite um novo email de recuperação para continuar.
                    </p>
                  </div>
                  <Link
                    href="/reset-password"
                    className="block text-sm font-bold text-ocean transition hover:text-ocean-light"
                  >
                    Solicitar novo link →
                  </Link>
                </div>
              ) : (
                <ResetPasswordForm />
              )}
            </div>
          </div>
        </section>
      </div>
    </PublicPageLayout>
  );
}
