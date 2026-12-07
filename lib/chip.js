import { BADGE_INK, WHITE } from "../core/theme/colors.js";

// One shared style for every admin-controlled chip/badge (branch chip, discount badge, ...):
// background hex with optional alpha, text color, font weight. Empty or invalid values keep
// the stylesheet defaults.
// #RRGGBB[AA] -> "rgba(R,G,B,a)" (alpha to 3 decimals); empty string when invalid.
export function hexToRgba(c) {
  if (!/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(c || "")) return "";
  const [R, G, B] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const a = c.length === 9 ? parseInt(c.slice(7, 9), 16) / 255 : 1;
  return `rgba(${R},${G},${B},${a.toFixed(3)})`;
}

export function chipStyle({ bg, fg, weight } = {}) {
  const style = {};
  if (/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(bg || "")) style.background = bg;
  if (/^#[0-9a-fA-F]{6}$/.test(fg || "")) style.color = fg;
  const w = Number(weight);
  if (w >= 100 && w <= 900) style.fontWeight = w;
  return style;
}

// The ad chip on the home card and the restaurant page header: a free label the admin writes
// (per language, e.g. "pro"), with its own font weight, text color and background (with opacity).
// It is independent of the branch: empty text means no chip, and the branch name is shown on its
// own in the card's location line / the restaurant page address.
// (The database columns are still named branch_chip_* from when this slot held the branch name.)
export function adChip(r, lang) {
  const text = ((lang === "ar" ? (r.branch_chip_text_ar || r.branch_chip_text_en) : (r.branch_chip_text_en || r.branch_chip_text_ar)) || "").trim();
  if (!text) return { text: "", style: {} };
  return { text, style: chipStyle({ bg: r.branch_chip_bg_color, fg: r.branch_chip_text_color, weight: r.branch_chip_font_weight }) };
}

// The branch name, kept as its own label next to the ad chip (no admin styling; the stylesheet look).
export function branchLabel(r) {
  return (r.branch_name || "").trim();
}

// The name badge on the home card and the restaurant page header ("جديد" or the admin's own text):
// same shared style as every chip (background with opacity, text color, font weight). Empty fields
// keep the automatic behavior: default text, the stylesheet look, and auto-contrast text on a set
// background.
export function nameBadge(r, t, lang) {
  const customText = ((lang === "ar" ? (r.badge_text_ar || r.badge_text_en) : (r.badge_text_en || r.badge_text_ar)) || "");
  if (!customText && !r.is_new) return null;
  const bg = /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(r.badge_color || "") ? r.badge_color : null;
  const fg = /^#[0-9a-fA-F]{6}$/.test(r.badge_text_color || "") ? r.badge_text_color : null;
  const w = Number(r.badge_font_weight);
  const wOk = w >= 100 && w <= 900;
  let style;
  if (bg || fg || wOk) {
    style = {};
    if (bg) {
      const [R, G, B] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
      const a = bg.length === 9 ? parseInt(bg.slice(7, 9), 16) / 255 : 1;
      const [bR, bG, bB] = [R, G, B].map((c) => c * a + 255 * (1 - a));
      style.background = hexToRgba(bg);
      style.color = fg || ((bR * 299 + bG * 587 + bB * 114) / 1000 > 160 ? BADGE_INK : WHITE);
    } else if (fg) style.color = fg;
    if (wOk) style.fontWeight = w;
  }
  return { text: customText || t("new_badge"), style };
}

// The plan badge (e.g. "pro"): text and colors come from the restaurant's subscription plan, set in
// the admin. r.plan_badge is {} when the plan has no badge. Missing colors keep the stylesheet look.
export function planBadge(r, lang) {
  const p = (r && r.plan_badge) || {};
  const ar = (p.plan_badge_text_ar || "").trim();
  const en = (p.plan_badge_text_en || "").trim();
  const text = lang === "ar" ? (ar || en) : (en || ar);
  if (!text) return null;
  return { text, style: chipStyle({ bg: p.plan_badge_color, fg: p.plan_badge_text_color }) };
}
