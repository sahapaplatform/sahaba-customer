// The branch chip on the home card and the restaurant page header: the admin can write any text
// (per language) instead of the branch name and control font weight, text color and background
// (with opacity). Empty fields fall back to the branch name and the stylesheet defaults.
export function branchChip(r, lang) {
  const text = ((lang === "ar" ? (r.branch_chip_text_ar || r.branch_chip_text_en) : (r.branch_chip_text_en || r.branch_chip_text_ar)) || "") || r.branch_name || "";
  const style = {};
  if (/^#[0-9a-fA-F]{6}$/.test(r.branch_chip_text_color || "")) style.color = r.branch_chip_text_color;
  if (/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(r.branch_chip_bg_color || "")) style.background = r.branch_chip_bg_color;
  const w = Number(r.branch_chip_font_weight);
  if (w >= 100 && w <= 900) style.fontWeight = w;
  return { text, style };
}
