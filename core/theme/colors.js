// الألوان اللي لازم تكون قيمة JS: أيقونات الـSVG، الدبوس على الخريطة، ألوان حالات الطلب،
// وthemeColor بتاع المتصفح. أي hex جديد بيتضاف هنا وبس — المكوّنات بتستورد منه أو بتستخدم var(--token).
// القيم دي مطابقة للتوكنز اللي في tokens.css: --acc و --card و --bg.

export const ACCENT = "#0F6944";      // --acc
export const WHITE = "#fff";          // --card
export const THEME_COLOR = "#F5FAF7"; // --bg
// نص الشارة على خلفية فاتحة (اختيار تلقائي حسب سطوع الخلفية في lib/chip.js)
export const BADGE_INK = "#222";

// ألوان أيقونات طرق الدفع (نفس رسم كل طريقة دفع، وكل واحدة ليها خلفية فاتحة)
export const PAY_ICON = {
  cash: { body: "#1E9E5A", ink: "#C9F2D9", tint: "#E6F6EC" },
  card: { body: "#2F6BEA", strip: "#0E2E7A", chip: "#FFC83D", tint: "#E6EEFD" },
  wallet: { flap: "#F59E0B", body: "#F97316", slot: "#FFE2B8", tint: "#FFF0E0" },
};

// ألوان حالة الطلب في "طلباتي" وصفحة الطلب. غير مربوط بالتوكنز لأنها حالات مش عناصر تصميم.
export const STATUS_COLOR = {
  new: "#2563EB", confirmed: "#7C3AED", preparing: "#B45309", ready: "#16A34A",
  out_for_delivery: "#0E7490", delivered: "#1B7F4B", cancelled: "#C0392B",
  unpaid: "#B45309", unknown: "#6D7370",
};
