// بوابة الأسماء الحرّة: البيلد والتستات مش بيمسكوا اسم مستخدم من غير تعريف
// (زي serverTotal اللي كسر تأكيد الطلب على اللايف 2026-12-07). ESLint بـno-undef بيمسكه قبل النشر.
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  {
    files: ["app/**/*.{js,jsx}", "components/**/*.{js,jsx}", "features/**/*.{js,jsx}", "core/**/*.{js,jsx}"],
    plugins: { "react-hooks": reactHooks },
    linterOptions: { reportUnusedDisableDirectives: "off" },
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node, ...globals.serviceworker },
    },
    // القاعدة مسجّلة (مش مفعّلة) عشان تعليقات eslint-disable الموجودة في الكود تفضل معروفة
    rules: { "no-undef": "error", "react-hooks/exhaustive-deps": "off" },
  },
];
