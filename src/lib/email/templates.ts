import "server-only";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const BRAND_BLUE = "#0284c7";
const BRAND_TEAL = "#06b6d4";
const INK = "#0f2942";
const MUTED = "#5b7a95";

function layout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#eef6fb;font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:${INK};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#eef6fb;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(2,132,199,0.12);">
            <tr>
              <td style="background:linear-gradient(90deg,${BRAND_BLUE},${BRAND_TEAL});padding:20px 32px;">
                <span style="font-size:20px;font-weight:800;color:#ffffff;letter-spacing:0.5px;">LinkWave</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 28px;border-top:1px solid #e3eef6;">
                <p style="margin:0;font-size:12px;line-height:18px;color:${MUTED};">
                  Se você não solicitou este email, ignore-o. Sua conta permanece segura.
                </p>
              </td>
            </tr>
          </table>
          <p style="margin:16px 0 0;font-size:12px;color:${MUTED};">© ${new Date().getFullYear()} LinkWave</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function actionBlock(text: string, link: string, fallbackLabel: string): string {
  const safeLink = escapeHtml(link);
  return `
    <p style="margin:0 0 16px;font-size:15px;line-height:24px;">${text}</p>
    <p style="margin:0 0 24px;">
      <a href="${safeLink}" style="display:inline-block;background:linear-gradient(90deg,${BRAND_BLUE},${BRAND_TEAL});color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;padding:12px 28px;border-radius:999px;">${fallbackLabel}</a>
    </p>
    <p style="margin:0 0 8px;font-size:13px;line-height:20px;color:${MUTED};">
      Se o botão não funcionar, copie e cole este link no navegador:
    </p>
    <p style="margin:0;font-size:12px;line-height:18px;word-break:break-all;">
      <a href="${safeLink}" style="color:${BRAND_BLUE};">${safeLink}</a>
    </p>`;
}

export type EmailTemplate = {
  subject: string;
  html: string;
  text: string;
};

export function passwordResetEmail(link: string): EmailTemplate {
  const title = "Redefinir sua senha - LinkWave";
  return {
    subject: title,
    html: layout(
      title,
      `<h1 style="margin:0 0 16px;font-size:22px;line-height:30px;">Redefinir sua senha</h1>
       ${actionBlock(
         "Recebemos uma solicitação para redefinir a senha da sua conta LinkWave. Este link expira em algumas horas.",
         link,
         "Redefinir senha",
       )}`,
    ),
    text: [
      "Redefinir sua senha - LinkWave",
      "",
      "Recebemos uma solicitação para redefinir a senha da sua conta LinkWave.",
      "Abra o link abaixo para escolher uma nova senha:",
      link,
      "",
      "Se você não solicitou este email, ignore-o. Sua conta permanece segura.",
    ].join("\n"),
  };
}

export function emailVerificationEmail(link: string): EmailTemplate {
  const title = "Confirme seu email - LinkWave";
  return {
    subject: title,
    html: layout(
      title,
      `<h1 style="margin:0 0 16px;font-size:22px;line-height:30px;">Confirme seu email</h1>
       ${actionBlock(
         "Falta só um passo: confirme seu email para ativar todos os recursos da sua conta LinkWave.",
         link,
         "Confirmar email",
       )}`,
    ),
    text: [
      "Confirme seu email - LinkWave",
      "",
      "Falta só um passo: confirme seu email para ativar todos os recursos da sua conta LinkWave.",
      "Abra o link abaixo:",
      link,
      "",
      "Se você não solicitou este email, ignore-o. Sua conta permanece segura.",
    ].join("\n"),
  };
}
