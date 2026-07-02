import {
  Palette,
  Type,
  ImageUp,
  Square,
  Layers,
  Sparkles,
  Link2,
  Droplets,
  Sun,
  Atom,
  SquareDashed,
  CircleDot,
  CaseSensitive,
  Hash,
  ScanEye,
  Orbit,
  Shapes,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type ThemeBadge = {
  label: string;
  icon: LucideIcon;
  color?: string;
};

export const THEME_NAMES: Record<string, string> = {
  default_aero: "Default Aero",
  galaxy_led: "Galaxy LED",
  ocean_glass: "Ocean Glass",
  mint_aero: "Mint Aero",
  dark_neon: "Dark Neon",
  default: "Default",
  ocean: "Ocean",
  mint: "Mint",
  purple: "Purple",
  dark: "Dark",
};

export const BG_TYPES: Record<string, string> = {
  solid: "Sólido",
  gradient: "Gradiente",
  galaxy: "Galáxia",
};

export const BANNER_STYLES: Record<string, string> = {
  glass: "Glassmorphism",
  dimensional: "Dimensional",
  minimal: "Minimalista",
  led: "LED",
  gradient: "Gradiente",
};

export const FONT_STYLES: Record<string, { label: string; family: string }> = {
  space: { label: "Space Grotesk", family: "'Space Grotesk', sans-serif" },
  nunito: { label: "Nunito", family: "'Nunito', sans-serif" },
  mono: { label: "Mono", family: "monospace" },
  serif: { label: "Serif", family: "Georgia, serif" },
  system: { label: "Sistema", family: "Inter, system-ui, sans-serif" },
  rounded: { label: "Rounded", family: "ui-rounded, 'Nunito', sans-serif" },
};

export const CARD_STYLES: Record<string, string> = {
  dark: "Dark",
  light: "Light",
  frosted: "Fosco",
  neon: "Neon",
};

export const LINK_STYLES: Record<string, string> = {
  rounded: "Arredondado",
  pill: "Pílula",
  glass: "Glassmorphism",
  led: "LED",
};

export const ICON_STYLES: Record<string, string> = {
  "8bit": "8-Bit",
  clay: "Clay",
};

export const BG_EFFECTS: Record<string, string> = {
  none: "Nenhum",
  pulse: "Pulsar",
  shimmer: "Brilho",
};

export const GALAXY_THEMES: Record<string, string> = {
  milkyway: "Via Láctea",
  andromeda: "Andrômeda",
  nebula: "Nebulosa",
  blackhole: "Buraco Negro",
};

export const AVATAR_RING_STYLES: Record<string, string> = {
  gradient: "Gradiente",
  solid: "Sólido",
  none: "Nenhum",
};

export const LINK_HOVER_EFFECTS: Record<string, string> = {
  lift: "Elevar",
  glow: "Brilho",
  scale: "Escala",
  shake: "Agitar",
  boom: "Boom LED",
  none: "Nenhum",
};

export const TRANSITION_EFFECTS: Record<string, string> = {
  none: "Nenhum",
  fade: "Fade",
  slide: "Deslizar",
  zoom: "Zoom",
  float: "Flutuar",
};

export const BANNER_FADE_INTENSITIES: Record<string, string> = {
  subtle: "Suave",
  medium: "Médio",
  strong: "Forte",
};

export const BANNER_POSITIONS: Record<string, string> = {
  center: "Centro",
  top: "Topo",
  bottom: "Base",
};

export const PROFILE_CARD_STYLES: Record<string, string> = {
  light: "Claro",
  dark: "Escuro",
  aero: "Aero",
  neon: "Neon",
};

export type ConfigGroup = {
  title: string;
  icon: LucideIcon;
  items: { icon: LucideIcon; label: string; value: string; colorSwatch?: string }[];
};

export function buildConfigGroups(config: Record<string, unknown>): ConfigGroup[] {
  const t = config;

  return [
    {
      title: "Aparência",
      icon: Palette,
      items: [
        { icon: Palette, label: "Tema Base", value: THEME_NAMES[t.theme_id as string] ?? "Desconhecido" },
        { icon: Layers, label: "Fundo", value: BG_TYPES[t.background_type as string] ?? "—" },
        { icon: ImageUp, label: "Banner", value: BANNER_STYLES[t.banner_style as string] ?? "—" },
        {
          icon: Shapes,
          label: "Perfil",
          value: PROFILE_CARD_STYLES[t.profile_card_style as string] ?? "—",
        },
      ],
    },
    {
      title: "Tipografia",
      icon: Type,
      items: [
        {
          icon: CaseSensitive,
          label: "Fonte",
          value: FONT_STYLES[t.font_style as string]?.label ?? "—",
        },
        { icon: Hash, label: "Cor primária", value: t.text_color_primary as string ?? "—", colorSwatch: t.text_color_primary as string },
        { icon: Hash, label: "Cor secundária", value: t.text_color_secondary as string ?? "—", colorSwatch: t.text_color_secondary as string },
      ],
    },
    {
      title: "Componentes",
      icon: Square,
      items: [
        { icon: SquareDashed, label: "Cartões", value: CARD_STYLES[t.card_glass_style as string] ?? "—" },
        { icon: Link2, label: "Links", value: LINK_STYLES[t.link_style as string] ?? "—" },
        { icon: CircleDot, label: "Botões", value: t.button_glow ? "Glow ativado" : "Glow desativado" },
        { icon: Shapes, label: "Ícones", value: ICON_STYLES[t.icon_style as string] ?? "—" },
      ],
    },
    {
      title: "Cores",
      icon: Palette,
      items: [
        { icon: Square, label: "Cartão", value: t.card_color as string ?? "—", colorSwatch: t.card_color as string },
        { icon: CircleDot, label: "Botão", value: t.button_color as string ?? "—", colorSwatch: t.button_color as string },
        { icon: Hash, label: "Borda", value: t.border_color as string ?? "—", colorSwatch: t.border_color as string },
        { icon: Sun, label: "Glow dos links", value: t.link_glow_color as string ?? "—", colorSwatch: t.link_glow_color as string },
      ],
    },
    {
      title: "Efeitos",
      icon: Sparkles,
      items: [
        { icon: Atom, label: "Animação", value: t.enable_animations ? "Ativada" : "Desativada" },
        { icon: Droplets, label: "Blur", value: `${t.card_blur ?? 0}px` },
        { icon: Orbit, label: "Borbulhas", value: t.enable_background_bubbles ? "Ativadas" : "Desativadas" },
        { icon: ScanEye, label: "Partículas", value: t.enable_particles ? "Ativadas" : "Desativadas" },
        { icon: Sun, label: "LED Glow", value: t.enable_led_glow ? "Ativado" : "Desativado" },
        { icon: Sparkles, label: "Fundo", value: BG_EFFECTS[t.background_effect as string] ?? "—" },
      ],
    },
  ];
}
