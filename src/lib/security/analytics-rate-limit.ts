import { headers } from "next/headers";
import { createHash } from "node:crypto";

const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 30;
const DEDUP_WINDOW_MS = 5 * 1000;

const botPatterns = [
  /bot/i, /crawler/i, /spider/i, /scraper/i, /headless/i,
  /googlebot/i, /bingbot/i, /slurp/i, /duckduckbot/i, /baiduspider/i,
  /yandexbot/i, /facebookexternalhit/i, /facebot/i, /twitterbot/i,
  /rogerbot/i, /linkedinbot/i, /embedly/i, /quora link preview/i,
  /showyoubot/i, /outbrain/i, /pinterest/i, /slackbot/i,
  /vkshare/i, /w3c_validator/i, /redditbot/i, /applebot/i,
  /whatsapp/i, /flipboard/i, /tumblr/i, /bitlybot/i,
  /semrush/i, /ahrefsbot/i, /dotbot/i, /mj12bot/i,
];

const store = new Map<string, { count: number; resetAt: number }>();

function getClientIp(headerStore: Awaited<ReturnType<typeof headers>>): string {
  return (
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "unknown"
  );
}

function isBot(userAgent: string | null): boolean {
  if (!userAgent) return true;
  return botPatterns.some((p) => p.test(userAgent));
}

function dedupKey(ip: string, resource: string): string {
  return createHash("sha256").update(`${ip}:${resource}`).digest("hex");
}

export async function checkAnalyticsRateLimit(
  resource: string,
): Promise<{ allowed: boolean; reason?: string }> {
  const headerStore = await headers();
  const ip = getClientIp(headerStore);
  const ua = headerStore.get("user-agent");

  if (isBot(ua)) {
    return { allowed: false, reason: "bot" };
  }

  const dedup = dedupKey(ip, resource);
  const now = Date.now();

  const cached = store.get(dedup);
  if (cached && now - cached.resetAt < DEDUP_WINDOW_MS) {
    return { allowed: false, reason: "dedup" };
  }

  const ipKey = `ip:${ip}`;
  const ipEntry = store.get(ipKey);

  if (ipEntry && now < ipEntry.resetAt) {
    ipEntry.count++;
    if (ipEntry.count > MAX_PER_WINDOW) {
      return { allowed: false, reason: "rate_limit" };
    }
  } else {
    store.set(ipKey, { count: 1, resetAt: now + WINDOW_MS });
  }

  store.set(dedup, { count: 1, resetAt: now + DEDUP_WINDOW_MS });

  if (store.size > 100_000) {
    const cutoff = now - WINDOW_MS * 2;
    for (const [key, entry] of store) {
      if (entry.resetAt < cutoff) store.delete(key);
    }
  }

  return { allowed: true };
}
