import { useMemo } from "react"
import { ArrowLeft, Route } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AreaChart, HBars } from "@/components/Charts"
import { Num } from "@/components/Num"
import { cn } from "@/lib/utils"
import { DriverRow, PageHeader, STATUS_STYLE } from "./ui"
import { useStore } from "./store"
import { setFinder } from "./Drivers"

const DAY = 864e5
const ymd = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Africa/Khartoum" })

export default function Home() {
  const rows = useStore((s) => s.rows)
  const me = useStore((s) => s.me)
  const d = useMemo(() => {
    const by = (st: string) => rows.filter((r) => r.status === st).length
    const ok = rows.filter((r) => r.status === "مقبول")
    const week = rows.filter((r) => Date.now() - new Date(r.created_at).getTime() < 7 * DAY).length
    const prevWeek = rows.filter((r) => { const a = Date.now() - new Date(r.created_at).getTime(); return a >= 7 * DAY && a < 14 * DAY }).length
    const series = Array.from({ length: 14 }, (_, i) => { const day = ymd(Date.now() - (13 - i) * DAY); return { d: day, v: rows.filter((r) => ymd(new Date(r.created_at).getTime()) === day).length } })
    const count = (list: typeof rows, key: (r: (typeof rows)[number]) => string) => { const m: Record<string, number> = {}; list.forEach((r) => { const k = key(r); m[k] = (m[k] || 0) + 1 }); return Object.entries(m).sort((a, b) => b[1] - a[1]) }
    return {
      byStatus: Object.keys(STATUS_STYLE).map((s) => ({ s, n: by(s) })), week, prevWeek, series, total: rows.length,
      vehicles: count(ok, (r) => r.vehicle_type).slice(0, 6), routes: count(ok, (r) => `${r.route_from} ← ${r.route_to}`).slice(0, 6),
    }
  }, [rows])

  const kpis = [
    { label: "طلبات جديدة", value: d.byStatus[0].n, href: "#/requests?status=جديد", tone: "text-amber-700" },
    { label: "تم التواصل", value: d.byStatus[1].n, href: "#/requests?status=تم التواصل", tone: "text-sky-700" },
    { label: "سائقين معتمدين", value: d.byStatus[2].n, href: "#/approved", tone: "text-emerald-700" },
    { label: "سجّلوا الأسبوع دا", value: d.week, sub: d.prevWeek ? `الأسبوع الفات ${d.prevWeek}` : undefined, href: "#/requests" },
  ]
  return (
    <>
      <PageHeader title={`أهلاً ${me?.name?.split(" ")[0] || ""}`} description="ملخص السائقين وطلبات الانضمام." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {kpis.map((k) => (
          <a key={k.label} href={k.href} className="rounded-xl border bg-card p-4 transition-colors hover:border-brand/30">
            <div className="text-xs text-muted-foreground">{k.label}</div>
            <div className={cn("mt-1.5 text-3xl font-semibold tabular-nums", k.tone)}><Num value={k.value} /></div>
            {k.sub && <div className="mt-1 text-[11px] text-muted-foreground">{k.sub}</div>}
          </a>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="gap-3">
          <CardHeader><CardTitle className="text-base">التسجيلات في آخر ١٤ يوم</CardTitle><CardDescription>كل السائقين البسجّلوا من الفورم أو اتضافوا من الفروع</CardDescription></CardHeader>
          <CardContent><AreaChart data={d.series} label="تسجيل" /></CardContent>
        </Card>
        <Card className="gap-3">
          <CardHeader><CardTitle className="text-base">حسب الحالة</CardTitle><CardDescription>من أصل {d.total} سائق</CardDescription></CardHeader>
          <CardContent>
            <HBars items={d.byStatus.map((x) => ({ label: x.s, value: x.n, dot: STATUS_STYLE[x.s].color, href: x.s === "مقبول" ? "#/approved" : `#/requests?status=${x.s}` }))} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-2">
        <Card className="gap-3">
          <CardHeader><CardTitle className="text-base">المعتمدين حسب المركبة</CardTitle></CardHeader>
          <CardContent>{d.vehicles.length ? <HBars items={d.vehicles.map(([label, value]) => ({ label, value }))} /> : <p className="text-sm text-muted-foreground">ما في سائقين معتمدين لسه.</p>}</CardContent>
        </Card>
        <Card className="gap-0 pb-0">
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Route className="size-4 text-brand" /> الخطوط المغطاة</CardTitle><CardDescription>اضغط على خط عشان تشوف سائقينو</CardDescription></CardHeader>
          <CardContent className="divide-y border-t px-0">
            {d.routes.length ? d.routes.map(([k, n]) => (
              <button key={k} onClick={() => { const [f, t] = k.split(" ← "); setFinder(f, t); location.hash = "#/approved" }} className="flex w-full items-center gap-3 px-6 py-3 text-start text-sm transition-colors hover:bg-muted/50">
                <span className="flex-1">{k}</span><span className="rounded-full bg-muted px-2 text-xs font-semibold tabular-nums">{n}</span><ArrowLeft className="size-3.5 text-muted-foreground" />
              </button>
            )) : <p className="px-6 py-4 text-sm text-muted-foreground">ما في خطوط لسه.</p>}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 lg:mt-5">
        <div className="mb-2.5 flex items-center justify-between"><h2 className="font-semibold">آخر التسجيلات</h2><a href="#/requests" className="text-sm text-brand">الكل</a></div>
        <Card className="gap-0 py-0"><CardContent className="divide-y px-0">{rows.slice(0, 6).map((r) => <DriverRow key={r.id} r={r} />)}</CardContent></Card>
      </div>
    </>
  )
}
