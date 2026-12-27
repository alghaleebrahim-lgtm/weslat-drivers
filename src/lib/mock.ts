// بيانات تجريبية للتصوير والتجربة المحلية فقط (VITE_MOCK=1)
import type { Driver, NewDriver, Role, Staff } from "./data"

const now = Date.now(), ago = (h: number) => new Date(now - h * 3600e3).toISOString()
const base = (i: number, o: Partial<Driver>): Driver => ({
  id: "d" + i, code: i, created_at: ago(i * 9), status: "جديد", full_name: "", phone: "0912" + String(300000 + i * 4111).slice(0, 6), whatsapp: null,
  residence_city: "أم درمان", residence_area: "الثورة", license_type: "عامة", experience_years: 6,
  vehicle_type: "دفار متوسط مقفول", vehicle_model: "إيسوزو NPR", vehicle_year: 2014, capacity_tons: 5, cover_type: "مغلقة",
  plate_number: "خ ط 2341", ownership: "ملك للسائق", vehicle_photo_path: "x.jpg", license_photo_path: "y.jpg",
  work_scope: "بين الولايات", route_from: "أم درمان", route_to: "بورتسودان", other_routes: null, cities: ["أم درمان", "عطبرة", "بورتسودان"],
  availability: "كل الأيام", pricing_method: "بالرحلة", approx_price: 450000, worked_with_companies: "نعم", notes: null, admin_notes: null,
  source: "form", added_by: null, branch: null, approved_at: null, approved_by: null, ...o,
})
let rows: Driver[] = [
  base(24, { full_name: "عثمان الطيب محمد", status: "جديد", created_at: ago(0.4), vehicle_type: "دفار متوسط مقفول", route_from: "أم درمان", route_to: "بورتسودان" }),
  base(23, { full_name: "مجتبى عبدالله", status: "جديد", created_at: ago(3), vehicle_type: "بوكس", vehicle_model: "تويوتا هايلكس", capacity_tons: 1, route_from: "أم درمان", route_to: "ود مدني", work_scope: "كلاهما" }),
  base(22, { full_name: "حسن آدم إبراهيم", status: "تم التواصل", created_at: ago(20), vehicle_type: "دفار كبير", capacity_tons: 12, route_from: "بورتسودان", route_to: "عطبرة" }),
  base(21, { full_name: "الصادق يوسف", status: "مقبول", created_at: ago(30), approved_at: ago(26), approved_by: "ibrahim@weslat.net", vehicle_type: "تريلا", capacity_tons: 30, route_from: "بورتسودان", route_to: "أم درمان" }),
  base(20, { full_name: "معتز الأمين", status: "مقبول", created_at: ago(44), approved_at: ago(40), vehicle_type: "دفار متوسط مقفول", route_from: "أم درمان", route_to: "كسلا", other_routes: "كسلا – القضارف" }),
  base(19, { full_name: "أحمد محجوب", status: "مقبول", created_at: ago(60), approved_at: ago(50), vehicle_type: "بورتر", capacity_tons: 1.5, route_from: "عطبرة", route_to: "شندي", work_scope: "داخل المدينة" }),
  base(18, { full_name: "بكري عثمان", status: "مرفوض", created_at: ago(70), vehicle_type: "موتر", capacity_tons: 0.1, route_from: "أم درمان", route_to: "بحري" }),
  base(17, { full_name: "ياسر حامد", status: "مقبول", created_at: ago(90), approved_at: ago(80), vehicle_type: "ثلاجة", capacity_tons: 7, route_from: "بورتسودان", route_to: "أم درمان", source: "manual", branch: "بورتسودان", added_by: "port1@staff.weslat.net" }),
  base(16, { full_name: "النور الفاضل", status: "مقبول", created_at: ago(120), approved_at: ago(110), vehicle_type: "حافلة مقفولة (هايس)", capacity_tons: 1.5, route_from: "ود مدني", route_to: "أم درمان" }),
  base(15, { full_name: "عمر قسم السيد", status: "جديد", created_at: ago(150), vehicle_type: "دفار متوسط مقفول", route_from: "كسلا", route_to: "بورتسودان" }),
  ...Array.from({ length: 12 }, (_, k) => base(14 - k, { full_name: ["محمد علي", "إدريس حسين", "صلاح الدين", "عادل بابكر", "طارق محمد", "هشام الطاهر", "كمال عوض", "منير الحاج", "سامي النور", "فيصل عمر", "خالد إبراهيم", "وليد سعيد"][k], status: (["مقبول", "مقبول", "مرفوض", "مقبول", "تم التواصل", "مقبول"] as const)[k % 6], created_at: ago(170 + k * 20), approved_at: ago(160 + k * 20), vehicle_type: ["دفار كبير", "بوكس", "دفار متوسط مقفول", "تريلا", "بورتر", "دفار متوسط مقفول"][k % 6], route_from: ["أم درمان", "بورتسودان", "عطبرة", "كسلا"][k % 4], route_to: ["بورتسودان", "أم درمان", "أم درمان", "ود مدني"][k % 4] })),
]
let staff: Staff[] = [
  { email: "ibrahim@weslat.net", name: "إبراهيم", branch: "أم درمان", role: "owner", active: true },
  { email: "port1@staff.weslat.net", name: "أحمد يوسف", branch: "بورتسودان", role: "manager", active: true },
  { email: "kassala1@staff.weslat.net", name: "محمد النزير", branch: "كسلا", role: "staff", active: true },
]
const me = () => staff[0]
let logged = true
const later = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 250))

export const mock = {
  async publicUpload() { return "mock.jpg" },
  async publicInsert(row: NewDriver) { rows.unshift({ ...base(rows.length + 30, row as Partial<Driver>), status: "جديد", created_at: new Date().toISOString() }); await later(0) },
  async session() { return logged ? { email: me().email } : null },
  async login() { logged = true },
  async logout() { logged = false },
  async myStaff() { return me() },
  async isAdmin() { return true },
  async list() { return later(rows.map((r) => ({ ...r }))) },
  async since() { return [] },
  async update(id: string, patch: Partial<Driver>) {
    const r = rows.find((x) => x.id === id)!
    Object.assign(r, patch, patch.status === "مقبول" && r.approved_at == null ? { approved_at: new Date().toISOString(), approved_by: me().email } : {})
    return later({ ...r })
  },
  async insert(row: NewDriver) { const r = base(rows.length + 40, { ...(row as Partial<Driver>), source: "manual", added_by: me().email, created_at: new Date().toISOString() }); rows.unshift(r); return later({ ...r }) },
  async upload() { return "mock.jpg" },
  async signedUrl() { return "cover.jpg" },
  subscribe() { return () => {} },
  async staff() { return later(staff.map((s) => ({ ...s }))) },
  async createStaff(p: { user: string; password: string; name: string; branch: string; role: Role }) { staff.push({ email: p.user + "@staff.weslat.net", name: p.name, branch: p.branch, role: p.role, active: true }) },
  async setPassword() {},
  async updateStaff(email: string, patch: Partial<Staff>) { Object.assign(staff.find((s) => s.email === email)!, patch) },
  async deleteStaff(email: string) { staff = staff.filter((s) => s.email !== email) },
}
