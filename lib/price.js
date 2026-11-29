// Discounts: the API sends the normal price ("price" / "base_price") and, when a discount applies, the
// lower "sale_price". The server prices every order itself, so this is only what is shown and the cart estimate.
export const eff = (price, sale) => (sale != null && Number(sale) < Number(price) ? Number(sale) : Number(price || 0));
export const hasSale = (price, sale) => sale != null && Number(sale) < Number(price);

// Cheapest way to buy an item: { now, was } where was is the normal price of that same choice (null when not discounted).
export function itemFrom(it) {
  if (it.pricing_mode === "variants" && it.variants && it.variants.length) {
    let best = null;
    for (const v of it.variants) {
      const now = eff(v.price, v.sale_price);
      if (!best || now < best.now) best = { now, was: hasSale(v.price, v.sale_price) ? Number(v.price) : null };
    }
    return best;
  }
  const now = eff(it.base_price, it.sale_price);
  return { now, was: hasSale(it.base_price, it.sale_price) ? Number(it.base_price) : null };
}

// Current unit price of a saved cart line from the live menu (so a discount added or removed shows in the cart at once).
export function lineUnit(menu, l) {
  for (const c of menu.categories || []) {
    for (const it of c.items || []) {
      if (it.id !== l.item_id) continue;
      let base;
      if (l.variant_id) {
        const v = (it.variants || []).find((x) => x.id === l.variant_id);
        if (!v) return null;
        base = eff(v.price, v.sale_price);
      } else base = eff(it.base_price, it.sale_price);
      const opts = {};
      (it.modifier_groups || []).forEach((g) => g.options.forEach((o) => (opts[o.id] = o)));
      let extra = 0;
      for (const id of l.mods || []) { if (!opts[id]) return null; extra += Number(opts[id].price || 0); }
      return Math.round((base + extra) * 100) / 100;
    }
  }
  return null;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
// the admin can pick the discount badge colors; empty means the default lime badge from the stylesheet
export function discStyle(d) {
  const st = {};
  if (d && /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(d.badge_color || "")) st.background = d.badge_color;
  if (d && HEX.test(d.text_color || "")) st.color = d.text_color;
  return st;
}


// color of the new-price highlight: the discount badge color (with its opacity); empty means the default lime
export function discHighlight(d) {
  const c = d && d.badge_color;
  if (!/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(c || "")) return "";
  const [R, G, B] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const a = c.length === 9 ? parseInt(c.slice(7, 9), 16) / 255 : 1;
  return `rgba(${R},${G},${B},${a.toFixed(3)})`;
}
