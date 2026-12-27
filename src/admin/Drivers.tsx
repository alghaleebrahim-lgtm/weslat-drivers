import { useEffect, useMemo, useState } from "react"
import { ArrowRightLeft, Download, Plus, Route, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { exportCsv, routeMatch, code } from "@/lib/format"
import { CITIES, VEHICLES } from "@/lib/vehicles"
import { cn } from "@/lib/utils"
import { DriverRow, Empty, PageHeader } from "./ui"
import { useStore } from "./store"
import Driver from "./Driver"

// الفلاتر بتفضل محفوظة لما ترجع للصفحة
const F = { requests: { q: "", status: "", vehicle: "" }, approved: { q: "", from: "", to: "", vehicle: "" } }
export const setFinder = (from: string, to: string) => Object.assign(F.approved, { from, to, vehicle: "" })
const REQ = ["جديد", "تم التواصل", "مرفوض"]
const PAGE = 30
// على اللابتوب: القائمة والتفاصيل في شاشة واحدة
function useWide() {
  const q = "(min-width: 1024px)"
  const [w, setW] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q); const f = () => setW(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f) }, [])
  return w
}

export default function Drivers({ kind, status }: { kind: "requests" | "approved"; status?: string }) {
  const rows = useStore((s) => s.rows)
  const isApp = kind === "approved"
  if (status !== undefined && !isApp) F.requests.status = status
  const [f, setF] = useState<Record<string, string>>({ ...F[kind] })
  const [limit, setLimit] = useState(PAGE)
  const up = (k: string, v: string) => { const n = { ...f, [k]: v }; Object.assign(F[kind], n); setF(n); setLimit(PAGE) }

  const base = useMemo(() => rows.filter((r) => isApp === (r.status === "مقبول")), [rows, isApp])
  const vehicles = useMemo(() => [...new Set([...VEHICLES.map((v) => v.v), ...rows.map((r) => r.vehicle_type)].filter(Boolean))], [rows])
  const list = useMemo(() => {
    const q = f.q.trim().toLowerCase()
    const l = base.filter((r) => !f.vehicle || r.vehicle_type === f.vehicle)
      .filter((r) => !q || [r.full_name, r.phone, r.whatsapp, r.plate_number, code(r)].some((v) => String(v || "").toLowerCase().includes(q)))
    if (!isApp) return l.filter((r) => !f.status || r.status === f.status).map((r) => ({ r, m: "" }))
    return l.map((r) => ({ r, s: routeMatch(r, f.from, f.to) })).filter((x) => x.s.score > 0).sort((a, b) => b.s.score - a.s.score).map((x) => ({ r: x.r, m: x.s.label }))
  }, [base, f, isApp])
  const wide = useWide()
  const [sel, setSel] = useState<string | null>(null)
  const selId = wide ? (list.some((x) => x.r.id === sel) ? sel : list[0]?.r.id) : null
  const pick = (r: { id: string }) => { if (!wide) return false; setSel(r.id); return true }
  const counts = useMemo(() => Object.fromEntries(REQ.map((s) => [s, base.filter((r) => r.status === s).length])), [base])

  return (
    <>
      <PageHeader title={isApp ? "السائقين المعتمدين" : "طلبات الانضمام"}
        description={isApp ? "ابحث عن سائق لخط معيّن، والنتيجة مرتّبة: نفس الخط أول." : "السائقين البسجّلوا من الفورم أو اتضافوا من الفروع."}
        actions={<>
          <Button variant="outline" onClick={() => exportCsv(list.map((x) => x.r), isApp ? "سائقين-معتمدين" : "طلبات-انضمام")}><Download /> CSV</Button>
          <Button asChild><a href="#/add"><Plus /> إضافة سائق</a></Button>
        </>} />

      {isApp && (
        <Card className="mb-4 gap-3">
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold"><Route className="size-4 text-brand" /> سائق لخط معيّن</div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2 sm:grid-cols-[1fr_auto_1fr_1fr_auto]">
              <label className="grid gap-1.5 text-xs text-muted-foreground">من
                <NativeSelect value={f.from} onChange={(e) => up("from", e.target.value)}><NativeSelectOption value="">أي مدينة</NativeSelectOption>{CITIES.map((c) => <NativeSelectOption key={c}>{c}</NativeSelectOption>)}</NativeSelect>
              </label>
              <Button variant="outline" size="icon" aria-label="عكس الاتجاه" onClick={() => { const n = { ...f, from: f.to, to: f.from }; Object.assign(F.approved, n); setF(n) }}><ArrowRightLeft /></Button>
              <label className="grid gap-1.5 text-xs text-muted-foreground">إلى
                <NativeSelect value={f.to} onChange={(e) => up("to", e.target.value)}><NativeSelectOption value="">أي مدينة</NativeSelectOption>{CITIES.map((c) => <NativeSelectOption key={c}>{c}</NativeSelectOption>)}</NativeSelect>
              </label>
              <label className="col-span-3 grid gap-1.5 text-xs text-muted-foreground sm:col-span-1">نوع المركبة
                <NativeSelect value={f.vehicle} onChange={(e) => up("vehicle", e.target.value)}><NativeSelectOption value="">الكل</NativeSelectOption>{vehicles.map((v) => <NativeSelectOption key={v}>{v}</NativeSelectOption>)}</NativeSelect>
              </label>
              {(f.from || f.to || f.vehicle) && <Button variant="ghost" className="col-span-3 sm:col-span-1" onClick={() => { const n = { ...f, from: "", to: "", vehicle: "" }; Object.assign(F.approved, n); setF(n) }}><X /> مسح</Button>}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={f.q} onChange={(e) => up("q", e.target.value)} placeholder="بحث بالاسم أو الموبايل أو اللوحة أو الكود"
            className="h-10 w-full rounded-lg border bg-background ps-9 pe-3 text-sm outline-none focus:border-brand focus:ring-3 focus:ring-brand/10" />
        </div>
        {!isApp && (
          <div className="w-full sm:w-48"><NativeSelect value={f.vehicle} onChange={(e) => up("vehicle", e.target.value)}><NativeSelectOption value="">كل المركبات</NativeSelectOption>{vehicles.map((v) => <NativeSelectOption key={v}>{v}</NativeSelectOption>)}</NativeSelect></div>
        )}
      </div>
      {!isApp && (
        <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          {[["", "الكل", base.length], ...REQ.map((s) => [s, s, counts[s]])].map(([v, l, n]) => (
            <button key={String(v)} onClick={() => up("status", String(v))}
              className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors", f.status === v ? "border-brand bg-brand text-white" : "bg-background hover:bg-muted")}>
              {l} <span className={cn("text-xs tabular-nums", f.status === v ? "text-white/80" : "text-muted-foreground")}>{n}</span>
            </button>
          ))}
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start lg:gap-5">
        <div className="min-w-0">
      <Card className="gap-0 py-0">
        <CardContent className="divide-y px-0">
          {list.length === 0 && <Empty>{isApp && (f.from || f.to) ? "ما في سائق معتمد على الخط دا حالياً." : "ما في نتائج."}</Empty>}
          {list.slice(0, limit).map(({ r, m }) => <DriverRow key={r.id} r={r} match={isApp && (f.from || f.to) ? m : undefined} time={!isApp} active={r.id === selId} onPick={pick} />)}
        </CardContent>
      </Card>
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>{Math.min(limit, list.length)} من {list.length}</span>
        {list.length > limit && <Button variant="outline" size="sm" onClick={() => setLimit(limit + PAGE)}>عرض المزيد</Button>}
      </div>
        </div>
        {wide && (
          <aside className="sticky top-6 max-h-[calc(100svh-3rem)] min-w-0 overflow-y-auto rounded-2xl pb-2">
            {selId ? <Driver id={selId} panel key={selId} /> : <Card><Empty>اختار سائق من القائمة.</Empty></Card>}
          </aside>
        )}
      </div>
    </>
  )
}
