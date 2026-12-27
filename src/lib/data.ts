import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { mock } from "./mock"

export const SUPABASE_URL = "https://fisgxnxnllplkghtsgqa.supabase.co"
export const SUPABASE_ANON_KEY = "sb_publishable_sW5skDrm4X5wJBgz4phBWQ_6ICaUp2B"
export const TABLE = "driver_registrations"
export const BUCKET = "driver-docs"
export const STAFF_DOMAIN = "staff.weslat.net"

export const STATUSES = ["جديد", "تم التواصل", "مقبول", "مرفوض"] as const
export type Status = (typeof STATUSES)[number]
export type Role = "owner" | "manager" | "staff"
export const ROLES: Record<Role, string> = { owner: "مالك النظام", manager: "مدير فرع", staff: "موظف فرع" }

export type Driver = {
  id: string; code: number | null; created_at: string; status: Status
  full_name: string; phone: string; whatsapp: string | null; residence_city: string; residence_area: string
  license_type: string; experience_years: number | null
  vehicle_type: string; vehicle_model: string; vehicle_year: number | null; capacity_tons: number; cover_type: string
  plate_number: string; ownership: string; vehicle_photo_path: string | null; license_photo_path: string | null
  work_scope: string; route_from: string; route_to: string; other_routes: string | null; cities: string[]
  availability: string | null; pricing_method: string; approx_price: number | null; worked_with_companies: string | null
  notes: string | null; admin_notes: string | null
  source: "form" | "manual" | null; added_by: string | null; branch: string | null; approved_at: string | null; approved_by: string | null
}
export type NewDriver = Partial<Omit<Driver, "id" | "code" | "created_at">>
export type Staff = { email: string; name: string | null; branch: string | null; role: Role; active: boolean; created_at?: string }

export const toEmail = (v: string) => { v = String(v || "").trim().toLowerCase(); return v.includes("@") ? v : v + "@" + STAFF_DOMAIN }
export const userLabel = (e?: string | null) => (String(e || "").endsWith("@" + STAFF_DOMAIN) ? String(e).split("@")[0] : String(e || ""))

const MOCK = import.meta.env.VITE_MOCK === "1"

let _admin: SupabaseClient | null = null
const admin = () => (_admin ||= createClient(SUPABASE_URL, SUPABASE_ANON_KEY))
let _pub: SupabaseClient | null = null
const pub = () => (_pub ||= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: "weslat-form-public" } }))

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

// تصغير الصورة قبل الرفع: صور الموبايل كبيرة والنت ضعيف
export async function shrink(file: File, max = 1600, quality = 0.8): Promise<Blob> {
  try {
    const url = URL.createObjectURL(file)
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url })
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement("canvas")
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height)
    URL.revokeObjectURL(url)
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", quality))
    return blob && blob.size < file.size ? blob : file
  } catch { return file }
}

function fail(error: { message: string } | null) { if (error) throw new Error(error.message) }

const real = {
  // ── الفورم العام
  async publicUpload(file: File | null, folder: string): Promise<string | null> {
    if (!file) return null
    const blob = await shrink(file)
    for (let i = 0; i < 3; i++) {
      try {
        const path = `${folder}/${crypto.randomUUID()}.jpg`
        const { error } = await pub().storage.from(BUCKET).upload(path, blob, { contentType: blob.type || "image/jpeg" })
        fail(error)
        return path
      } catch (e) { console.warn("upload attempt", i + 1, e); await wait(1500 * (i + 1)) }
    }
    return null // ما نضيّع التسجيل بسبب الصورة
  },
  async publicInsert(row: NewDriver) { const { error } = await pub().from(TABLE).insert(row); fail(error) },

  // ── الدخول
  async session() { const { data } = await admin().auth.getSession(); return data.session ? { email: data.session.user.email || "" } : null },
  async login(user: string, pass: string) { const { error } = await admin().auth.signInWithPassword({ email: toEmail(user), password: pass }); if (error) throw new Error("اسم المستخدم أو كلمة المرور غير صحيحة") },
  async logout() { await admin().auth.signOut() },
  async myStaff(): Promise<Staff | null> { const { data } = await admin().rpc("my_staff"); return (data && data[0]) || null },
  async isAdmin() { const { data } = await admin().rpc("is_admin"); return data === true },

  // ── السائقين
  async list(): Promise<Driver[]> {
    const { data, error } = await admin().from(TABLE).select("*").order("created_at", { ascending: false }); fail(error); return data || []
  },
  async since(iso: string): Promise<Driver[]> {
    const { data } = await admin().from(TABLE).select("*").gt("created_at", iso).order("created_at", { ascending: true }); return data || []
  },
  async update(id: string, patch: Partial<Driver>): Promise<Driver> {
    const { data, error } = await admin().from(TABLE).update(patch).eq("id", id).select().single(); fail(error); return data
  },
  async insert(row: NewDriver): Promise<Driver> {
    const { data, error } = await admin().from(TABLE).insert(row).select().single(); fail(error); return data
  },
  async upload(file: File | null, folder: string): Promise<string | null> {
    if (!file || !file.size) return null
    const blob = await shrink(file)
    const path = `${folder}/${crypto.randomUUID()}.jpg`
    const { error } = await admin().storage.from(BUCKET).upload(path, blob, { contentType: blob.type || "image/jpeg" })
    if (error) throw new Error("تعذّر رفع الصورة: " + error.message)
    return path
  },
  async signedUrl(path: string) {
    const { data, error } = await admin().storage.from(BUCKET).createSignedUrl(path, 600); fail(error); return data!.signedUrl
  },
  subscribe(onInsert: (r: Driver) => void, onUpdate: (r: Driver) => void) {
    const ch = admin().channel("driver-registrations")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: TABLE }, (p) => onInsert(p.new as Driver))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: TABLE }, (p) => onUpdate(p.new as Driver))
      .subscribe()
    return () => { admin().removeChannel(ch) }
  },

  // ── الموظفين (مالك النظام)
  async staff(): Promise<Staff[]> { const { data, error } = await admin().from("admins").select("*").order("created_at", { ascending: true }); fail(error); return data || [] },
  async createStaff(p: { user: string; password: string; name: string; branch: string; role: Role }) {
    const { error } = await admin().rpc("create_staff", { p_email: toEmail(p.user), p_password: p.password, p_name: p.name, p_branch: p.branch, p_role: p.role }); fail(error)
  },
  async setPassword(email: string, password: string) { const { error } = await admin().rpc("set_staff_password", { p_email: email, p_password: password }); fail(error) },
  async updateStaff(email: string, patch: Partial<Staff>) { const { error } = await admin().from("admins").update(patch).eq("email", email); fail(error) },
  async deleteStaff(email: string) { const { error } = await admin().rpc("delete_staff", { p_email: email }); fail(error) },
}

export type Backend = typeof real
export const db: Backend = MOCK ? (mock as unknown as Backend) : real
