import { lazy, Suspense, useMemo, useState } from "react"
import { AlertTriangle, Box as BoxIcon, Package, Plus, RotateCcw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { Empty, PageHeader } from "../ui"
import { useStore } from "../store"
import { boxFor, COLORS, pack, PRESETS, type Box, type Item } from "./pack"

const Scene = lazy(() => import("./Scene"))
const num = "h-9 w-full rounded-md border bg-background px-2 text-center text-sm tabular-nums outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
const fmt = (n: number, d = 1) => n.toLocaleString("en-US", { maximumFractionDigits: d })

function Meter({ label, pct, text, warn }: { label: string; pct: number; text: string; warn?: boolean }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-xs"><span className="text-muted-foreground">{label}</span><span className={cn("font-semibold tabular-nums", warn && "text-rose-600")}>{text}</span></div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className={cn("h-full rounded-full transition-all duration-500", warn ? "bg-rose-500" : pct > 85 ? "bg-amber-500" : "bg-brand")} style={{ width: `${Math.min(100, pct)}%` }} /></div>
    </div>
  )
}

export default function LoadPlan({ id }: { id?: string }) {
  const r = useStore((s) => s.rows.find((x) => String(x.id) === String(id)))
  const [box, setBox] = useState<Box | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const b = box || (r ? boxFor(r.vehicle_type, r.capacity_tons) : { l: 4, w: 2, h: 2, kg: 1000 })
  const res = useMemo(() => pack(b, items), [b, items])
  if (!r) return <><PageHeader title="مخطط التحميل" back={{ href: "#/approved", label: "المعتمدين" }} /><Card><Empty>السائق دا ما موجود.</Empty></Card></>

  const setDim = (k: keyof Box, v: string) => setBox({ ...b, [k]: Math.max(0, Number(v) || 0) })
  const addItem = (p = PRESETS[1]) => setItems((s) => [...s, { ...p, id: Math.random().toString(36).slice(2, 8), qty: 10, color: COLORS[s.length % COLORS.length] }])
  const upd = (i: number, patch: Partial<Item>) => setItems((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const frontPct = res.kg ? (res.front / res.kg) * 100 : 50

  return (
    <>
      <PageHeader title="مخطط التحميل" description={`${r.full_name} · ${r.vehicle_type} · ${r.capacity_tons} طن`} back={{ href: `#/driver/${r.id}`, label: "تفاصيل السائق" }} />
      <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
        نسخة تجريبية: مقاسات الصندوق مبدئية حسب نوع العربية، وعدّلها حسب المعاينة. التعديلات ما بتتحفظ لسه.
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="gap-0 overflow-hidden py-0">
          <div className="relative h-[46svh] min-h-80 bg-gradient-to-b from-slate-50 to-slate-100 lg:h-[62svh]">
            <Suspense fallback={<div className="flex h-full items-center justify-center"><Spinner /></div>}><Scene box={b} placed={res.placed} /></Suspense>
            <div className="pointer-events-none absolute top-3 right-3 rounded-lg bg-white/85 px-2.5 py-1.5 text-[11px] text-muted-foreground shadow-xs backdrop-blur">قدّام ← الكابينة · اسحب عشان تلف · اقرص عشان تكبّر</div>
          </div>
          <div className="grid gap-4 border-t p-4 sm:grid-cols-3">
            <Meter label="الحجم المستخدم" pct={res.volPct} text={`${fmt(res.volPct, 0)}% · ${fmt(res.volUsed)} م³`} />
            <Meter label="الوزن" pct={res.kgPct} text={`${fmt(res.kg, 0)} / ${fmt(b.kg, 0)} كجم`} warn={res.over} />
            <div>
              <div className="mb-1.5 flex justify-between text-xs text-muted-foreground"><span>قدّام {fmt(frontPct, 0)}%</span><span>ورا {fmt(100 - frontPct, 0)}%</span></div>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-muted"><div className="bg-brand transition-all" style={{ width: `${frontPct}%` }} /><div className="bg-[#FFBA08] transition-all" style={{ width: `${100 - frontPct}%` }} /></div>
              {res.kg > 0 && Math.abs(frontPct - 50) > 20 && <div className="mt-1 text-[11px] text-amber-700">الوزن مايل لي {frontPct > 50 ? "قدّام" : "ورا"}</div>}
            </div>
          </div>
          {(res.left.length > 0 || res.over) && (
            <div className="border-t bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
              {res.over && <div>الوزن أكتر من الحمولة المعتمدة بـ {fmt(res.kg - b.kg, 0)} كجم.</div>}
              {res.left.map((x) => <div key={x.item.id}>ما دخل: {x.n} × {x.item.name}</div>)}
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base"><BoxIcon className="size-4 text-brand" /> الصندوق من جوّه</CardTitle>
              <CardDescription>بالمتر · الحجم {fmt(b.l * b.w * b.h)} م³</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-4 gap-2">
              {([["l", "الطول"], ["w", "العرض"], ["h", "الارتفاع"], ["kg", "الحمولة كجم"]] as const).map(([k, l]) => (
                <label key={k} className="grid gap-1 text-center text-[11px] text-muted-foreground">{l}
                  <input className={num} type="number" inputMode="decimal" step={k === "kg" ? 100 : 0.1} value={b[k]} onChange={(e) => setDim(k, e.target.value)} />
                </label>
              ))}
              {box && <Button variant="ghost" size="sm" className="col-span-4" onClick={() => setBox(null)}><RotateCcw /> رجّع المقاسات المبدئية</Button>}
            </CardContent>
          </Card>

          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base"><Package className="size-4 text-brand" /> الشحنة</CardTitle>
              <CardDescription>المقاسات بالسنتيمتر، والوزن للوحدة</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => <Button key={p.name} size="sm" variant="outline" onClick={() => addItem(p)}><Plus /> {p.name}</Button>)}
              </div>
              {items.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">ضيف أصناف الشحنة عشان تشوفها جوّه العربية.</p>}
              {items.map((it, i) => (
                <div key={it.id} className="rounded-lg border p-2.5">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="size-3 shrink-0 rounded-sm" style={{ background: it.color }} />
                    <input className="h-8 flex-1 rounded-md border-0 bg-transparent px-1 text-sm font-medium outline-none focus:bg-muted" value={it.name} onChange={(e) => upd(i, { name: e.target.value })} />
                    <Button size="icon-sm" variant="ghost" aria-label="مسح" onClick={() => setItems((s) => s.filter((_, j) => j !== i))}><Trash2 className="text-muted-foreground" /></Button>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {([["l", "طول"], ["w", "عرض"], ["h", "ارتفاع"], ["kg", "كجم"], ["qty", "العدد"]] as const).map(([k, l]) => (
                      <label key={k} className="grid gap-1 text-center text-[10px] text-muted-foreground">{l}
                        <input className={cn(num, "h-8 px-1", k === "qty" && "border-brand/40 font-semibold")} type="number" inputMode="numeric" min={0} value={it[k]} onChange={(e) => upd(i, { [k]: Math.max(0, Number(e.target.value) || 0) })} />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              {items.length > 0 && <Button variant="ghost" size="sm" onClick={() => addItem({ name: "صنف جديد", l: 50, w: 40, h: 40, kg: 10 })}><Plus /> صنف تاني</Button>}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
