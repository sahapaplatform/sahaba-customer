// desktop: click-drag to scroll a chips/tabs row (touch and wheel/trackpad scroll natively, shift+wheel too)
export const dragScroll = (el) => {
  if (!el || el.__ds) return;
  el.__ds = true;
  let down = false, moved = false, x0 = 0, s0 = 0;
  el.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button !== 0) return; down = true; moved = false; x0 = e.clientX; s0 = el.scrollLeft; });
  window.addEventListener("pointermove", (e) => { if (!down) return; const d = e.clientX - x0; if (Math.abs(d) > 4) { moved = true; el.classList.add("dragging"); } if (moved) el.scrollLeft = s0 - d; });
  window.addEventListener("pointerup", () => { if (!down) return; down = false; setTimeout(() => el.classList.remove("dragging"), 0); });
  el.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  // plain vertical wheel over an overflowing row scrolls it sideways
  el.addEventListener("wheel", (e) => { if (el.scrollWidth <= el.clientWidth || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; el.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });
};
