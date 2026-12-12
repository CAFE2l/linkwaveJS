const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const variant = process.argv[2];
const base = {
  theme_id: 'default_aero', background_type: 'gradient', background_color: '#8ee8d8',
  background_gradient_start: '#a7f3d0', background_gradient_end: '#38bdf8',
  background_effect: 'none', galaxy_theme: 'milkyway', enable_stars: true,
  card_color: '#ffffff', card_opacity: 18, card_blur: 14, card_border_radius: 28,
  card_shadow: false, card_glass_style: 'light', card_3d_enabled: true, card_3d_intensity: 'medium',
  banner_style: 'glass', banner_height: 320, banner_fade_start: 40, banner_fade_intensity: 'medium',
  profile_card_style: 'aero', text_color_primary: '#0b4770', text_color_secondary: '#31769a',
  button_color: '#0ea5e9', button_glow: true, border_color: '#ffffff', link_glow_color: '#00B4D8',
  link_hover_effect: 'lift', link_style: 'glass', transition_effect: 'fade',
  enable_animations: true, enable_background_bubbles: true, enable_led_glow: true, enable_particles: false,
  font_style: 'nunito', font_weight: 'black', font_italic: false,
  avatar_led_color: '#4CAF50', avatar_ring_style: 'gradient', banner_led_color: '#ffffff',
  icon_style: '8bit', banner_position: 'center',
};
const variants = {
  dark:   { card_glass_style: 'dark',   profile_card_style: 'dark',  card_3d_intensity: 'high', text_color_primary: '#f8fafc', text_color_secondary: '#cbd5e1' },
  neon:   { card_glass_style: 'neon',   profile_card_style: 'neon',  theme_id: 'dark_neon', background_type: 'gradient', background_color: '#0f172a', background_gradient_start: '#020617', background_gradient_end: '#172554', text_color_primary: '#f8fafc', text_color_secondary: '#cbd5e1', card_color: '#001428' },
  frosted:{ card_glass_style: 'frosted',profile_card_style: 'aero',   card_3d_enabled: false },
};
const theme = { ...base, ...(variants[variant] ?? {}) };
(async () => {
  await prisma.user.update({ where: { id: 'uicheck_test_user_001' }, data: { themeJson: theme } });
  await prisma.$disconnect();
  console.log('theme set:', variant);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
