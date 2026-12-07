// سطر فلوس واحد: اسم المبلغ على جنب والقيمة على الجنب التاني (المجموع، رسوم الخدمة، التوصيل، الخصم...).
// كان مكرر ١٢ مرة بين الكاشير وصفحة الطلب.
export default function MoneyRow({ label, value, total = false, style, testId }) {
  return (
    <div className={"r" + (total ? " total" : "")} style={style}>
      <span>{label}</span>
      <span data-testid={testId}>{value}</span>
    </div>
  );
}
