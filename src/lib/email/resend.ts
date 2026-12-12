import "server-only";
import { Resend } from "resend";

let cachedClient: Resend | null = null;

function getResendClient(): Resend {
  if (cachedClient) return cachedClient;
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured.");
  }
  cachedClient = new Resend(apiKey);
  return cachedClient;
}

export function getResendFrom(): string {
  return process.env.RESEND_FROM_EMAIL?.trim() || "LinkWave <onboarding@resend.dev>";
}

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type SendEmailResult =
  | { ok: true; id?: string }
  | { ok: false; code: string };

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  let client: Resend;
  try {
    client = getResendClient();
  } catch (error: unknown) {
    console.error(
      "Resend client unavailable:",
      error instanceof Error ? error.message : "unknown",
    );
    return { ok: false, code: "RESEND_NOT_CONFIGURED" };
  }

  const replyTo = process.env.RESEND_REPLY_TO?.trim();

  try {
    const { data, error } = await client.emails.send({
      from: getResendFrom(),
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      ...(replyTo ? { replyTo } : {}),
    });

    if (error) {
      const statusCode =
        typeof (error as { statusCode?: unknown }).statusCode === "number"
          ? (error as { statusCode: number }).statusCode
          : "unknown";
      console.error("Resend send failed", {
        name: error.name,
        message: error.message,
        statusCode,
      });
      return { ok: false, code: "RESEND_SEND_FAILED" };
    }

    return { ok: true, id: data?.id };
  } catch (error: unknown) {
    console.error(
      "Resend request threw:",
      error instanceof Error ? error.message : "unknown",
    );
    return { ok: false, code: "RESEND_REQUEST_FAILED" };
  }
}
