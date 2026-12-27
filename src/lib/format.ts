import type { Driver } from "@/lib/data"

export const code = (r: Pick<Driver, "code" | "id">) => (r.code ? "D" + (1000 + Number(r.code)) : "D-" + String(r.id).slice(0, 5).toUpperCase())
export const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString("ar-EG-u-nu-latn", { timeZone: "Africa/Khartoum", day: "numeric", month: "long", year: "numeric" }) : "")
export const fmtShort = (d?: string | null) => (d ? new Date(d).toLocaleDateString("ar-EG-u-nu-latn", { timeZone: "Africa/Khartoum", day: "numeric", month: "short" }) : "")
export const fmtTime = (d?: string | null) => (d ? new Date(d).toLocaleTimeString("ar-EG-u-nu-latn", { timeZone: "Africa/Khartoum", hour: "2-digit", minute: "2-digit" }) : "")
export const money = (n: number | string) => Number(n).toLocaleString("en-US")
export const waNum = (p?: string | null) => (p || "").replace(/\D/g, "").replace(/^0/, "249")
export const normPhone = (v: unknown) => String(v || "").replace(/[^\d+]/g, "").replace(/^\+?249/, "0")
export const validPhone = (v: string) => /^0\d{9}$/.test(normPhone(v))
export const norm = (s?: string | null) => String(s || "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/(^|\s)ود\s+/g, "$1").replace(/\s+/g, " ").trim()

export function timeAgo(d?: string | null) {
  if (!d) return ""
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 6e4)
  if (m < 1) return "هسه"
  if (m < 60) return `قبل ${m} دقيقة`
  const h = Math.floor(m / 60)
  if (h < 24) return `قبل ${h} ساعة`
  const dd = Math.floor(h / 24)
  return dd === 1 ? "أمس" : dd < 30 ? `قبل ${dd} يوم` : fmtShort(d)
}

// مطابقة سائق مع خط (من/إلى)
export function routeMatch(r: Driver, from: string, to: string): { score: number; label: string } {
  if (!from && !to) return { score: 1, label: "" }
  const f = norm(from), t = norm(to), rf = norm(r.route_from), rt = norm(r.route_to)
  const other = norm(r.other_routes)
  const segs = String(r.other_routes || "").split(/[،,؛;\n/]|\sو\s/).map(norm).filter(Boolean)
  const covered = new Set([rf, rt, norm(r.residence_city), ...(r.cities || []).map(norm)])
  if (f && t) {
    if ((rf === f && rt === t) || (rf === t && rt === f)) return { score: 3, label: "نفس الخط" }
    if (segs.some((s) => s.includes(f) && s.includes(t))) return { score: 2, label: "خط إضافي" }
    if ((covered.has(f) || other.includes(f)) && (covered.has(t) || other.includes(t))) return { score: 1, label: "يغطي المدينتين" }
    return { score: 0, label: "" }
  }
  const c = f || t
  if (rf === c || rt === c) return { score: 3, label: "على الخط" }
  if (other.includes(c)) return { score: 2, label: "خط إضافي" }
  if (covered.has(c)) return { score: 1, label: "يغطي المدينة" }
  return { score: 0, label: "" }
}

export function exportCsv(data: Driver[], name: string) {
  const cols: [keyof Driver | "code", string][] = [["code", "الكود"], ["created_at", "تاريخ التسجيل"], ["status", "الحالة"], ["full_name", "الاسم"], ["phone", "الموبايل"], ["whatsapp", "واتساب"],
    ["residence_city", "مدينة الإقامة"], ["residence_area", "الحي"], ["license_type", "الرخصة"], ["experience_years", "الخبرة"],
    ["vehicle_type", "نوع المركبة"], ["vehicle_model", "الموديل"], ["vehicle_year", "سنة الصنع"], ["capacity_tons", "الحمولة (طن)"],
    ["cover_type", "التغطية"], ["plate_number", "اللوحة"], ["ownership", "الملكية"], ["work_scope", "نطاق العمل"],
    ["route_from", "الخط من"], ["route_to", "الخط إلى"], ["other_routes", "خطوط أخرى"], ["cities", "المدن"], ["availability", "الأيام"],
    ["pricing_method", "طريقة الأجرة"], ["approx_price", "السعر التقريبي"], ["worked_with_companies", "عمل مع شركات"], ["notes", "ملاحظة السائق"],
    ["admin_notes", "ملاحظات الفريق"], ["source", "المصدر"], ["branch", "الفرع"], ["added_by", "أضافه"], ["approved_at", "تاريخ الاعتماد"], ["approved_by", "اعتمده"]]
  const cell = (v: unknown) => { const s = Array.isArray(v) ? v.join("، ") : v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  const lines = [cols.map((c) => c[1]).join(","), ...data.map((r) => cols.map(([k]) => cell(k === "code" ? code(r) : k === "created_at" || k === "approved_at" ? (r[k] ? fmtDate(r[k] as string) + " " + fmtTime(r[k] as string) : "") : r[k as keyof Driver])).join(","))]
  const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" })
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
