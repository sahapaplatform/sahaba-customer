// One shared style for every admin-controlled chip/badge (branch chip, discount badge, ...):
// background hex with optional alpha, text color, font weight. Empty or invalid values keep
// the stylesheet defaults.
export function chipStyle({ bg, fg, weight } = {}) {
  const style = {};
  if (/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(bg || "")) style.background = bg;
  if (/^#[0-9a-fA-F]{6}$/.test(fg || "")) style.color = fg;
  const w = Number(weight);
  if (w >= 100 && w <= 900) style.fontWeight = w;
  return style;
}

// The branch chip on the home card and the restaurant page header: the admin can write any text
// (per language) instead of the branch name and control font weight, text color and background
// (with opacity). Empty fields fall back to the branch name and the stylesheet defaults.
export function branchChip(r, lang) {
  const text = ((lang === "ar" ? (r.branch_chip_text_ar || r.branch_chip_text_en) : (r.branch_chip_text_en || r.branch_chip_text_ar)) || "") || r.branch_name || "";
  return { text, style: chipStyle({ bg: r.branch_chip_bg_color, fg: r.branch_chip_text_color, weight: r.branch_chip_font_weight }) };
}
