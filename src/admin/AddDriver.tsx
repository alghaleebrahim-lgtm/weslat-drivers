import { useState } from "react"
import { ArrowRightLeft, Building2, Route, Truck, UserRound } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { Chips, Field, inputCls, PhotoPicker, VehiclePicker } from "@/components/fields"
import { db, type NewDriver } from "@/lib/data"
import { normPhone, validPhone } from "@/lib/format"
import { AVAILABILITY, BRANCHES, CITIES, COVERS, LICENSES, OWNERSHIP, PRICING, SCOPES } from "@/lib/vehicles"
import { cn } from "@/lib/utils"
import { PageHeader } from "./ui"
import { addDriver, useStore } from "./store"

const EMPTY = {
  status: "مقبول", branch: "", full_name: "", phone: "", whatsapp: "", residence_city: "", residence_area: "", license_type: "", experience_years: "",
  vehicle_type: "", vehicle_model: "", vehicle_year: "", capacity_tons: "", plate_number: "", cover_type: "", ownership: "",
  work_scope: "", route_from: "", route_to: "", other_routes: "", cities: [] as string[], availability: "", pricing_method: "", approx_price: "", admin_notes: "",
}
type K = keyof typeof EMPTY

function Section({ icon: Icon, title, children }: { icon: React.ComponentType<{ className?: string }>; title: string; children: React.ReactNode }) {
  return (
    <Card className="gap-5">
      <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Icon className="size-4 text-brand" /> {title}</CardTitle></CardHeader>
      <CardContent className="grid gap-5">{children}</CardContent>
    </Card>
  )
}

export default function AddDriver() {
  const me = useStore((s) => s.me)
  const lockBranch = me?.role === "staff" && !!me.branch
  const [f, setF] = useState({ ...EMPTY, branch: me?.branch || "" })
  const [photos, setPhotos] = useState<{ vehicle: File | null; license: File | null }>({ vehicle: null, license: null })
  const [E, setE] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const set = (k: K) => (v: string | string[]) => { setF((s) => ({ ...s, [k]: v })); setE((e) => ({ ...e, [k]: "" })) }
  const toggle = (k: K) => (v: string) => set(k)(f[k] === v ? "" : v)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const err: Record<string, string> = {}
    const need: K[] = ["branch", "full_name", "residence_city", "residence_area", "license_type", "vehicle_type", "vehicle_model", "capacity_tons", "plate_number", "cover_type", "ownership", "work_scope", "route_from", "route_to", "pricing_method"]
    need.forEach((k) => { if (!String(f[k]).trim()) err[k] = "مطلوب" })
    if (!validPhone(f.phone)) err.phone = "رقم من 10 أرقام يبدأ بـ 0"
    if (f.whatsapp.trim() && !validPhone(f.whatsapp)) err.whatsapp = "رقم غير صحيح"
    setE(err)
    if (Object.values(err).some(Boolean)) {
      toast.error("في خانات ناقصة")
      requestAnimationFrame(() => document.querySelector("[data-error]")?.scrollIntoView({ behavior: "smooth", block: "center" }))
      return
    }
    setBusy(true)
    try {
      const [vehicle_photo_path, license_photo_path] = await Promise.all([db.upload(photos.vehicle, "manual/vehicles"), db.upload(photos.license, "manual/licenses")])
      const txt = (v: string) => v.trim() || null
      const num = (v: string) => (v.trim() ? Number(v) : null)
      const row: NewDriver = {
        status: f.status as NewDriver["status"], branch: f.branch || null,
        full_name: f.full_name.trim(), phone: normPhone(f.phone), whatsapp: f.whatsapp.trim() ? normPhone(f.whatsapp) : null,
        residence_city: f.residence_city, residence_area: f.residence_area.trim(), license_type: f.license_type, experience_years: num(f.experience_years),
        vehicle_type: f.vehicle_type, vehicle_model: f.vehicle_model.trim(), vehicle_year: num(f.vehicle_year), capacity_tons: Number(f.capacity_tons),
        cover_type: f.cover_type, plate_number: f.plate_number.trim(), ownership: f.ownership,
        work_scope: f.work_scope, route_from: f.route_from, route_to: f.route_to, other_routes: txt(f.other_routes), cities: f.cities,
        availability: txt(f.availability), pricing_method: f.pricing_method, approx_price: num(f.approx_price), admin_notes: txt(f.admin_notes),
        vehicle_photo_path, license_photo_path,
      }
      const d = await addDriver(row)
      toast.success("اتضاف السائق")
      location.hash = "#/driver/" + d.id
    } catch (err) { toast.error(err instanceof Error ? err.message : "تعذّر الحفظ") }
    setBusy(false)
  }

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader title="إضافة سائق" description="لسائق جا الفرع أو اتواصل معاكم مباشرة." back={{ href: "#/requests", label: "الطلبات" }} />
      <div className="grid gap-4">
        <Section icon={Building2} title="الفرع والحالة">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="الفرع" error={E.branch}>
              <select className={inputCls} value={f.branch} disabled={lockBranch} aria-invalid={!!E.branch} onChange={(e) => set("branch")(e.target.value)}>
                <option value="">اختار الفرع</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}
              </select>
            </Field>
            <Field label="الحالة"><Chips items={["مقبول", "جديد", "تم التواصل"]} value={f.status} onChange={(v) => set("status")(v)} /></Field>
          </div>
        </Section>

        <Section icon={UserRound} title="بيانات السائق">
          <Field label="الاسم الكامل" error={E.full_name}><input className={inputCls} aria-invalid={!!E.full_name} value={f.full_name} onChange={(e) => set("full_name")(e.target.value)} /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="الموبايل" error={E.phone}><input className={cn(inputCls, "text-left")} dir="ltr" inputMode="tel" aria-invalid={!!E.phone} value={f.phone} onChange={(e) => set("phone")(e.target.value)} placeholder="0912345678" /></Field>
            <Field label="الواتساب" hint="لو مختلف" error={E.whatsapp}><input className={cn(inputCls, "text-left")} dir="ltr" inputMode="tel" aria-invalid={!!E.whatsapp} value={f.whatsapp} onChange={(e) => set("whatsapp")(e.target.value)} placeholder="0912345678" /></Field>
            <Field label="مدينة الإقامة" error={E.residence_city}><select className={inputCls} aria-invalid={!!E.residence_city} value={f.residence_city} onChange={(e) => set("residence_city")(e.target.value)}><option value="">اختار</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="الحي أو المنطقة" error={E.residence_area}><input className={inputCls} aria-invalid={!!E.residence_area} value={f.residence_area} onChange={(e) => set("residence_area")(e.target.value)} /></Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
            <Field label="نوع الرخصة" error={E.license_type}><Chips items={LICENSES} value={f.license_type} onChange={toggle("license_type")} invalid={!!E.license_type} /></Field>
            <Field label="سنوات الخبرة" hint="اختياري"><input className={inputCls} type="number" inputMode="numeric" value={f.experience_years} onChange={(e) => set("experience_years")(e.target.value)} /></Field>
          </div>
        </Section>

        <Section icon={Truck} title="بيانات المركبة">
          <Field label="نوع المركبة" error={E.vehicle_type}><VehiclePicker value={f.vehicle_type} onChange={(v) => set("vehicle_type")(v)} invalid={!!E.vehicle_type} /></Field>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Field label="الماركة والموديل" error={E.vehicle_model} className="col-span-2 sm:col-span-1"><input className={inputCls} aria-invalid={!!E.vehicle_model} value={f.vehicle_model} onChange={(e) => set("vehicle_model")(e.target.value)} /></Field>
            <Field label="سنة الصنع" hint="اختياري"><input className={inputCls} type="number" inputMode="numeric" value={f.vehicle_year} onChange={(e) => set("vehicle_year")(e.target.value)} /></Field>
            <Field label="الحمولة (طن)" error={E.capacity_tons}><input className={inputCls} type="number" inputMode="decimal" step={0.1} aria-invalid={!!E.capacity_tons} value={f.capacity_tons} onChange={(e) => set("capacity_tons")(e.target.value)} /></Field>
            <Field label="رقم اللوحة" error={E.plate_number} className="col-span-2 sm:col-span-1"><input className={inputCls} aria-invalid={!!E.plate_number} value={f.plate_number} onChange={(e) => set("plate_number")(e.target.value)} /></Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="التغطية" error={E.cover_type}><Chips items={COVERS} value={f.cover_type} onChange={toggle("cover_type")} invalid={!!E.cover_type} /></Field>
            <Field label="الملكية" error={E.ownership}><Chips items={OWNERSHIP} value={f.ownership} onChange={toggle("ownership")} cols={2} invalid={!!E.ownership} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="صورة المركبة" hint="اختياري"><PhotoPicker label="صورة المركبة" file={photos.vehicle} onChange={(v) => setPhotos((p) => ({ ...p, vehicle: v }))} /></Field>
            <Field label="صورة الرخصة" hint="اختياري"><PhotoPicker label="صورة الرخصة" file={photos.license} onChange={(v) => setPhotos((p) => ({ ...p, license: v }))} /></Field>
          </div>
        </Section>

        <Section icon={Route} title="الخط والأجرة">
          <Field label="الخط الأساسي" error={E.route_from || E.route_to}>
            <div className="flex items-center gap-2">
              <select className={inputCls} aria-invalid={!!E.route_from} value={f.route_from} onChange={(e) => set("route_from")(e.target.value)}><option value="">من</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
              <button type="button" onClick={() => setF((s) => ({ ...s, route_from: s.route_to, route_to: s.route_from }))} aria-label="عكس الاتجاه" className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 hover:border-brand hover:text-brand"><ArrowRightLeft className="size-4" /></button>
              <select className={inputCls} aria-invalid={!!E.route_to} value={f.route_to} onChange={(e) => set("route_to")(e.target.value)}><option value="">إلى</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
            </div>
          </Field>
          <Field label="خطوط تانية" hint="اختياري"><input className={inputCls} value={f.other_routes} onChange={(e) => set("other_routes")(e.target.value)} placeholder="مثلاً: مدني – كسلا" /></Field>
          <Field label="المدن البيغطيها" hint="اختياري"><Chips items={CITIES} value={f.cities} onChange={(c) => set("cities")(f.cities.includes(c) ? f.cities.filter((x) => x !== c) : [...f.cities, c])} cols={4} /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="نطاق العمل" error={E.work_scope}><Chips items={SCOPES} value={f.work_scope} onChange={toggle("work_scope")} invalid={!!E.work_scope} /></Field>
            <Field label="طريقة الأجرة" error={E.pricing_method}><Chips items={PRICING} value={f.pricing_method} onChange={toggle("pricing_method")} invalid={!!E.pricing_method} /></Field>
            <Field label="السعر التقريبي (جنيه)" hint="اختياري"><input className={inputCls} type="number" inputMode="numeric" value={f.approx_price} onChange={(e) => set("approx_price")(e.target.value)} /></Field>
            <Field label="الأيام المتاحة" hint="اختياري"><Chips items={AVAILABILITY} value={f.availability} onChange={toggle("availability")} cols={2} /></Field>
          </div>
          <Field label="ملاحظات الفريق" hint="اختياري"><textarea className={cn(inputCls, "h-24 py-3")} value={f.admin_notes} onChange={(e) => set("admin_notes")(e.target.value)} /></Field>
        </Section>

        <div className="sticky bottom-20 z-10 flex justify-end lg:bottom-4">
          <Button type="submit" size="lg" disabled={busy} className="h-12 w-full px-8 text-base shadow-lg sm:w-auto">{busy && <Spinner />} احفظ السائق</Button>
        </div>
      </div>
    </form>
  )
}
