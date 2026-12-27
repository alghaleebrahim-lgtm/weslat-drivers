# نظام السائقين – وصلت

مشروع منفصل عن نظام التجار (CRM)، بقاعدة بياناته وحسابات موظفينه.

- `index.html` → فورم تسجيل السائقين: `go.weslat.net/drivers`
- `admin.html` → لوحة الإدارة: `go.weslat.net/drivers/admin`
- قاعدة البيانات: Supabase (مشروع `fisgxnxnllplkghtsgqa`) — جدول `driver_registrations`، الصور في `driver-docs`، الموظفين في `admins`.

## الكود
React + Vite + Tailwind (نفس تصميم لوحة التجار). Vercel بيبني المشروع براه (`npm run build` → `dist`).

```
npm install
npm run dev                      # تشغيل محلي على قاعدة البيانات الحقيقية
VITE_MOCK=1 npm run dev          # تشغيل ببيانات تجريبية
```

- `src/form` الفورم، `src/admin` اللوحة، `src/lib/vehicles.tsx` المركبات والمدن والفروع، `src/lib/data.ts` كل التعامل مع Supabase.
- المسارات نسبية (`base: "./"`) عشان الصفحات تشتغل من `go.weslat.net/drivers/` ومن `weslat-drivers.vercel.app`.
- النسخة القديمة (HTML ثابت) محفوظة في `old/` للرجوع ليها.

## ملفات SQL
شغّالة من قبل وما محتاجة تتشغل تاني: `supabase.sql` ثم `update-all.sql` (الموظفين، كود السائق D1001، الإشعارات).
