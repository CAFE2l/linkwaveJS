import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

dotenv.config({ path: resolve(process.cwd(), ".env.local") });

const CSV_PATH = resolve(process.cwd(), process.argv[2] || "dados.csv");
const DEFAULT_PASSWORD = "123456";

const COLOR_MAP = {
  azul: "#2563eb",
  roxo: "#7c3aed",
  vermelho: "#dc2626",
  preto: "#111827",
  laranja: "#f97316",
  amarelo: "#eab308",
  cinza: "#6b7280",
  marrom: "#92400e",
};

const DEFAULT_THEME = {
  theme_id: "default_aero",
  background_type: "gradient",
  background_color: "#8ee8d8",
  background_gradient_start: "#a7f3d0",
  background_gradient_end: "#38bdf8",
  background_effect: "none",
  galaxy_theme: "milkyway",
  enable_stars: true,
  card_color: "#ffffff",
  card_opacity: 18,
  card_blur: 14,
  card_border_radius: 28,
  card_shadow: false,
  card_glass_style: "light",
  banner_style: "glass",
  banner_height: 320,
  banner_fade_start: 40,
  banner_fade_intensity: "medium",
  profile_card_style: "aero",
  text_color_primary: "#0b4770",
  text_color_secondary: "#31769a",
  button_color: "#0ea5e9",
  button_glow: true,
  border_color: "#ffffff",
  link_glow_color: "#00b4d8",
  link_hover_effect: "lift",
  link_style: "glass",
  transition_effect: "fade",
  enable_animations: true,
  enable_background_bubbles: true,
  enable_led_glow: true,
  enable_particles: false,
  font_style: "nunito",
  avatar_led_color: "#4caf50",
  avatar_ring_style: "gradient",
  banner_led_color: "#ffffff",
  icon_style: "8bit",
  banner_position: "center",
};

function normalizeText(value = "") {
  return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function normalizeField(value) {
  return normalizeText(value).replace(/[^a-z0-9]/g, "");
}

function normalizeUsername(value) {
  return normalizeText(value)
    .replace(/\s+/g, "")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/^_+|_+$/g, "")
    .slice(0, 30);
}

function normalizeStatus(value) {
  const status = normalizeText(value);
  if (["ativo", "ativa"].includes(status)) return true;
  if (["desativo", "desativa"].includes(status)) return false;
  throw new Error(`Status inválido: "${value}"`);
}

function normalizeTheme(value) {
  const theme = normalizeText(value);
  if (theme === "claro") return "light";
  if (theme === "escuro") return "dark";
  throw new Error(`Tema inválido: "${value}"`);
}

function parseDate(value) {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) throw new Error(`Data inválida: "${value}"`);
  const [, day, month, year] = match;
  const date = new Date(`${year}-${month}-${day}T12:00:00.000Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`Data inválida: "${value}"`);
  return date;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function transposeUsers(rows) {
  const dataRows = rows.filter((row) => normalizeField(row[0]) !== "idusuario");
  const userCount = Math.max(...dataRows.map((row) => row.length - 1));
  return Array.from({ length: userCount }, (_, columnIndex) => {
    const user = {};
    for (const row of dataRows) {
      const field = normalizeField(row[0]);
      if (field && row[columnIndex + 1]?.trim()) user[field] = row[columnIndex + 1].trim();
    }
    return user;
  }).filter((user) => Object.keys(user).length > 0);
}

function mapUser(raw) {
  const name = raw.nomereal;
  const username = normalizeUsername(raw.nomeapelido);
  const email = raw.email?.trim().toLowerCase();
  if (!name || !username || !email) throw new Error("Nome, username ou email ausente.");

  const active = normalizeStatus(raw.ativodesativo);
  const themeMode = normalizeTheme(raw.tema);
  const primaryColor = COLOR_MAP[normalizeText(raw.personalizacao)] || raw.personalizacao;
  const createdAt = parseDate(raw.criacaoconta);
  const updatedAt = parseDate(raw.atualizacoesconta);
  const displayName = raw.identificacaousuario || name;

  const themeJson = {
    ...DEFAULT_THEME,
    theme_id: themeMode === "dark" ? "dark" : "default_aero",
    background_type: themeMode === "dark" ? "solid" : "gradient",
    background_color: themeMode === "dark" ? "#0f172a" : primaryColor,
    background_gradient_start: themeMode === "dark" ? "#111827" : primaryColor,
    background_gradient_end: themeMode === "dark" ? primaryColor : "#38bdf8",
    button_color: primaryColor,
    link_glow_color: primaryColor,
    text_color_primary: themeMode === "dark" ? "#f8fafc" : "#0b4770",
    text_color_secondary: themeMode === "dark" ? "#cbd5e1" : "#31769a",
    card_glass_style: themeMode,
    profile_card_style: themeMode,
    theme_mode: themeMode,
    primary_color: primaryColor,
  };

  return {
    name,
    displayName,
    username,
    email,
    active,
    bio: raw.bio || "",
    themeMode,
    primaryColor,
    themeJson,
    createdAt,
    updatedAt,
  };
}

function initializeFirebase() {
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/^"|"$/g, "").replace(/\\n/g, "\n");
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  if (!privateKey || !projectId || !clientEmail) {
    throw new Error("Credenciais FIREBASE_ADMIN_* não configuradas.");
  }
  const app = getApps()[0] || initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });
  return getAuth(app);
}

async function findFirebaseUser(auth, email, fallbackUid) {
  if (fallbackUid) {
    try {
      return await auth.getUser(fallbackUid);
    } catch (error) {
      if (error?.code !== "auth/user-not-found") throw error;
    }
  }
  try {
    return await auth.getUserByEmail(email);
  } catch (error) {
    if (error?.code !== "auth/user-not-found") throw error;
    return null;
  }
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada.");
  const prisma = new PrismaClient({
    adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL }),
  });
  const auth = initializeFirebase();
  const csv = await readFile(CSV_PATH, "utf8");
  const users = transposeUsers(parseCsv(csv)).map(mapUser);
  const counters = { created: 0, updated: 0, errors: 0 };

  console.log(`Importando ${users.length} usuários de ${CSV_PATH}`);

  try {
    for (const user of users) {
      try {
        const existing = await prisma.user.findFirst({
          where: { OR: [{ email: user.email }, { username: user.username }] },
          select: { id: true },
        });
        let authUser = await findFirebaseUser(auth, user.email, existing?.id);
        const operation = existing || authUser ? "updated" : "created";

        if (existing && authUser && existing.id !== authUser.uid) {
          throw new Error("Email e username pertencem a contas diferentes; ajuste o conflito manualmente.");
        }

        if (authUser) {
          authUser = await auth.updateUser(authUser.uid, {
            email: user.email,
            password: DEFAULT_PASSWORD,
            displayName: user.displayName,
            disabled: !user.active,
            emailVerified: true,
          });
        } else {
          authUser = await auth.createUser({
            uid: existing?.id,
            email: user.email,
            password: DEFAULT_PASSWORD,
            displayName: user.displayName,
            disabled: !user.active,
            emailVerified: true,
          });
        }

        await prisma.$transaction([
          prisma.user.upsert({
            where: { id: authUser.uid },
            create: {
              id: authUser.uid,
              email: user.email,
              username: user.username,
              name: user.name,
              role: "user",
              active: user.active,
              themeJson: user.themeJson,
              createdAt: user.createdAt,
            },
            update: {
              email: user.email,
              username: user.username,
              name: user.name,
              role: "user",
              active: user.active,
              themeJson: user.themeJson,
              createdAt: user.createdAt,
            },
          }),
          prisma.profile.upsert({
            where: { userId: authUser.uid },
            create: {
              userId: authUser.uid,
              name: user.displayName,
              username: user.username,
              email: user.email,
              active: user.active,
              bio: user.bio,
              theme: user.themeMode,
              customColors: {
                theme_mode: user.themeMode,
                primary_color: user.primaryColor,
              },
              createdAt: user.createdAt,
              updatedAt: user.updatedAt,
            },
            update: {
              name: user.displayName,
              username: user.username,
              email: user.email,
              active: user.active,
              bio: user.bio,
              theme: user.themeMode,
              customColors: {
                theme_mode: user.themeMode,
                primary_color: user.primaryColor,
              },
              createdAt: user.createdAt,
              updatedAt: user.updatedAt,
            },
          }),
        ]);

        counters[operation] += 1;
        console.log(`[${operation === "created" ? "CRIADO" : "ATUALIZADO"}] @${user.username} <${user.email}>`);
      } catch (error) {
        counters.errors += 1;
        console.error(`[ERRO] ${user.email}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  } finally {
    await prisma.$disconnect();
  }

  console.log(`Resumo: ${counters.created} criado(s), ${counters.updated} atualizado(s), ${counters.errors} erro(s).`);
  if (counters.errors > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`[FATAL] ${error instanceof Error ? error.stack : String(error)}`);
  process.exitCode = 1;
});
