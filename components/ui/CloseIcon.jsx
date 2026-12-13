// أيقونة الإغلاق كـSVG بدل الحرف «✕» (U+2715).
// السبب: Cairo وRubik (خطوط الموقع) مافيهمش U+2715، فرسم الحرف بيعتمد على خط الرموز
// الموجود في جهاز العميل — والأجهزة اللي مفيهاش خط رموز بتطلع مربع فارغ «□».
// الـSVG مرسوم جوه الصفحة، مالوش أي اعتماد على خطوط.
export default function CloseIcon({ size = "1em", strokeWidth = 2 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
      style={{ display: "block" }}
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
