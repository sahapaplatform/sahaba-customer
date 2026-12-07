// Splits a restaurant name on "&" so each part renders as its own isolated run (no bidi scrambling of
// mixed Arabic/English names), with a spaced "&" between. Zero-width break points keep long parts wrappable.
export function nameParts(name) {
  const brk = (s) => s
    .replace(/([\u0600-\u06FF])([A-Za-z0-9])/g, "$1\u200B$2")
    .replace(/([A-Za-z0-9])([\u0600-\u06FF])/g, "$1\u200B$2")
    .replace(/([\-_/·])(?=[A-Za-z0-9\u0600-\u06FF])/g, "$1\u200B");
  const parts = String(name || "").split(/\s*&\s*/).map((x) => x.trim()).filter(Boolean);
  // in an RTL page the Arabic part reads first: if a Latin-only part comes before an Arabic one, swap them
  if (parts.length === 2 && !/[\u0600-\u06FF]/.test(parts[0]) && /[\u0600-\u06FF]/.test(parts[1])) parts.reverse();
  return parts.map(brk);
}
