import { useState } from "react"
import { Check, ImageIcon, MessageCircle, Phone, Truck, UserRound, Route, X, Clock } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { db, STATUSES, userLabel, type Driver as D } from "@/lib/data"
import { fmtDate, fmtTime, money, waNum } from "@/lib/format"
import { VehicleIcon } from "@/lib/vehicles"
import { Code, Empty, PageHeader, StatusBadge } from "./ui"
import { save, useStore } from "./store"

function KV({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y text-sm">
      {rows.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => (
        <div key={k} className="grid grid-cols-[110px_1fr] gap-3 py-2.5 first:pt-0 last:pb-0"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 font-medium">{v}</dd></div>
      ))}
    </dl>
  )
}

export default function Driver({ id }: { id?: string }) {
  const r = useStore((s) => s.rows.find((x) => String(x.id) === String(id)))
  const [busy, setBusy] = useState("")
  const [notes, setNotes] = useState<string | null>(null)
  const [photo, setPhoto] = useState<{ url: string; label: string } | null>(null)
  const [confirmReject, setConfirmReject] = useState(false)
  if (!r) return <><PageHeader title="سائق" back={{ href: "#/requests", label: "الطلبات" }} /><Card><Empty>السائق دا ما موجود.</Empty></Card></>

  const approved = r.status === "مقبول"
  async function setStatus(status: D["status"]) {
    setBusy(status)
    try { await save(r!.id, { status }); toast.success(status === "مقبول" ? "السائق اتعتمد" : `الحالة: ${status}`) } catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر الحفظ") }
    setBusy(""); setConfirmReject(false)
  }
  async function saveNotes() {
    if (notes === null || notes === (r!.admin_notes || "")) return
    try { await save(r!.id, { admin_notes: notes.trim() || null }); toast.success("اتحفظت الملاحظات") } catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر الحفظ") }
  }
  async function openPhoto(path: string, label: string) {
    setBusy(label)
    try { setPhoto({ url: await db.signedUrl(path), label }) } catch { toast.error("تعذّر فتح الصورة") }
    setBusy("")
  }

  return (
    <>
      <PageHeader title={r.full_name} back={approved ? { href: "#/approved", label: "المعتمدين" } : { href: "#/requests", label: "الطلبات" }} />

      <Card className="gap-4">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex h-16 w-24 shrink-0 items-center justify-center rounded-2xl bg-brand/[.06] text-brand"><VehicleIcon type={r.vehicle_type} className="h-10 w-20" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><Code r={r} className="text-xs" /><StatusBadge status={r.status} /></div>
              <div className="mt-1.5 text-sm text-muted-foreground">{r.vehicle_type} · {r.capacity_tons} طن · <span className="font-medium text-foreground">{r.route_from} ← {r.route_to}</span></div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Button asChild variant="outline"><a href={`tel:${r.phone}`}><Phone /> اتصال</a></Button>
            <Button asChild className="bg-emerald-600 hover:bg-emerald-700"><a href={`https://wa.me/${waNum(r.whatsapp || r.phone)}`} target="_blank" rel="noreferrer"><MessageCircle /> واتساب</a></Button>
            {r.vehicle_photo_path && <Button variant="outline" disabled={!!busy} onClick={() => openPhoto(r.vehicle_photo_path!, "صورة المركبة")}>{busy === "صورة المركبة" ? <Spinner /> : <ImageIcon />} صورة المركبة</Button>}
            {r.license_photo_path && <Button variant="outline" disabled={!!busy} onClick={() => openPhoto(r.license_photo_path!, "صورة الرخصة")}>{busy === "صورة الرخصة" ? <Spinner /> : <ImageIcon />} صورة الرخصة</Button>}
          </div>
          {!r.vehicle_photo_path && !r.license_photo_path && <p className="text-xs text-muted-foreground">ما اترفعت صور.</p>}
        </CardContent>
      </Card>

      <Card className="mt-4 gap-4">
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Clock className="size-4 text-brand" /> القرار</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {!approved && <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={!!busy} onClick={() => setStatus("مقبول")}>{busy === "مقبول" ? <Spinner /> : <Check />} قبول واعتماد</Button>}
            {!approved && r.status !== "مرفوض" && <Button variant="outline" className="text-rose-700 hover:bg-rose-50 hover:text-rose-700" disabled={!!busy} onClick={() => setConfirmReject(true)}><X /> رفض</Button>}
            <div className="w-44"><NativeSelect value={r.status} onChange={(e) => setStatus(e.target.value as D["status"])} aria-label="الحالة">{STATUSES.map((s) => <NativeSelectOption key={s}>{s}</NativeSelectOption>)}</NativeSelect></div>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="notes" className="text-sm font-medium">ملاحظات الفريق</label>
            <Textarea id="notes" rows={3} value={notes ?? r.admin_notes ?? ""} onChange={(e) => setNotes(e.target.value)} onBlur={saveNotes} placeholder="أي حاجة الفريق محتاج يعرفها عن السائق" />
          </div>
          <p className="text-xs text-muted-foreground">
            {approved && r.approved_at ? `اتعتمد ${fmtDate(r.approved_at)} ${fmtTime(r.approved_at)}${r.approved_by ? ` بواسطة ${userLabel(r.approved_by)}` : ""} · ` : ""}
            سجّل {fmtDate(r.created_at)} {fmtTime(r.created_at)}{r.source === "manual" ? ` · أضافه ${userLabel(r.added_by)}${r.branch ? ` من فرع ${r.branch}` : ""}` : " · من الفورم"}
          </p>
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="gap-4">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><UserRound className="size-4 text-brand" /> بيانات السائق</CardTitle></CardHeader>
          <CardContent><KV rows={[
            ["الموبايل", <span className="ltr" key="p">{r.phone}</span>],
            ["الواتساب", r.whatsapp ? <span className="ltr" key="w">{r.whatsapp}</span> : null],
            ["الإقامة", `${r.residence_city} – ${r.residence_area}`],
            ["الرخصة", r.license_type],
            ["الخبرة", r.experience_years != null ? `${r.experience_years} سنة` : null],
          ]} /></CardContent>
        </Card>
        <Card className="gap-4">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Truck className="size-4 text-brand" /> بيانات المركبة</CardTitle></CardHeader>
          <CardContent><KV rows={[
            ["النوع", r.vehicle_type],
            ["الماركة والموديل", r.vehicle_model + (r.vehicle_year ? ` · ${r.vehicle_year}` : "")],
            ["الحمولة", `${r.capacity_tons} طن`],
            ["التغطية", r.cover_type],
            ["رقم اللوحة", r.plate_number],
            ["الملكية", r.ownership],
          ]} /></CardContent>
        </Card>
      </div>
      <Card className="mt-4 gap-4">
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Route className="size-4 text-brand" /> الخط والأجرة</CardTitle></CardHeader>
        <CardContent><KV rows={[
          ["الخط الأساسي", `${r.route_from} ← ${r.route_to}`],
          ["خطوط تانية", r.other_routes],
          ["المدن", (r.cities || []).length ? r.cities.join("، ") : null],
          ["نطاق العمل", r.work_scope],
          ["طريقة الأجرة", r.pricing_method],
          ["السعر المقترح", r.approx_price ? `${money(r.approx_price)} جنيه` : "ما محدد"],
          ["الأيام", r.availability],
          ["اشتغل مع شركات", r.worked_with_companies],
          ["ملاحظة السائق", r.notes ? <span className="whitespace-pre-wrap" key="n">{r.notes}</span> : null],
        ]} /></CardContent>
      </Card>

      <Dialog open={confirmReject} onOpenChange={setConfirmReject}>
        <DialogContent dir="rtl" className="sm:max-w-sm">
          <DialogHeader><DialogTitle>رفض الطلب؟</DialogTitle><DialogDescription>طلب {r.full_name} حيتنقل لـ«مرفوض». بتقدر ترجّعه بعدين من قائمة الحالة.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setConfirmReject(false)}>رجوع</Button><Button variant="destructive" disabled={!!busy} onClick={() => setStatus("مرفوض")}>{busy && <Spinner />} رفض</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!photo} onOpenChange={(o) => !o && setPhoto(null)}>
        <DialogContent dir="rtl" className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>{photo?.label}</DialogTitle></DialogHeader>
          {photo && <img src={photo.url} alt={photo.label} className="max-h-[70svh] w-full rounded-lg object-contain" />}
          {photo && <DialogFooter><Button asChild variant="outline"><a href={photo.url} target="_blank" rel="noreferrer">فتح بالحجم الكامل</a></Button></DialogFooter>}
        </DialogContent>
      </Dialog>
    </>
  )
}
