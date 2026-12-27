import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

const BLUE = "#002EB0"

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

const dayLabel = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" })

// منحنى مساحة بسيط، فيه خط عمودي ونافذة صغيرة لما تمرّر أو تلمس
export function AreaChart({ data, height = 180, label }: { data: { d: string; v: number }[]; height?: number; label: string }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const pad = { t: 12, b: 24, s: 8 }
  const max = Math.max(1, ...data.map((p) => p.v))
  const niceMax = max <= 4 ? 4 : Math.ceil(max / 4) * 4
  const w = Math.max(0, width)
  const innerW = w - pad.s * 2, innerH = height - pad.t - pad.b
  // من اليمين لليسار: أقدم يوم في اليمين
  const x = (i: number) => w - pad.s - (data.length <= 1 ? 0 : (i / (data.length - 1)) * innerW)
  const y = (v: number) => pad.t + innerH - (v / niceMax) * innerH
  // منحنى ناعم بدون ما يطلع فوق أو تحت النقاط (monotone cubic)
  const pts = data.map((p, i) => [x(i), y(p.v)] as const)
  const n = pts.length
  const dx = (i: number) => pts[i + 1][0] - pts[i][0]
  const sl = Array.from({ length: Math.max(0, n - 1) }, (_, i) => (pts[i + 1][1] - pts[i][1]) / (dx(i) || 1))
  const m = pts.map((_, i) => (i === 0 ? sl[0] : i === n - 1 ? sl[n - 2] : sl[i - 1] * sl[i] <= 0 ? 0 : (sl[i - 1] + sl[i]) / 2) || 0)
  const line = pts.map(([px, py], i) => {
    if (i === 0) return `M${px.toFixed(1)},${py.toFixed(1)}`
    const [x0, y0] = pts[i - 1], h = (px - x0) / 3
    return `C${(x0 + h).toFixed(1)},${(y0 + m[i - 1] * h).toFixed(1)} ${(px - h).toFixed(1)},${(py - m[i] * h).toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)}`
  }).join(" ")
  const area = data.length ? `${line} L${x(data.length - 1)},${pad.t + innerH} L${x(0)},${pad.t + innerH} Z` : ""
  const total = data.reduce((a, p) => a + p.v, 0)

  function pick(clientX: number) {
    const r = ref.current?.getBoundingClientRect()
    if (!r || data.length < 2) return
    const rel = (r.right - pad.s - clientX) / innerW
    setHover(Math.max(0, Math.min(data.length - 1, Math.round(rel * (data.length - 1)))))
  }

  return (
    <div ref={ref} className="relative select-none" style={{ height }}
      onMouseMove={(e) => pick(e.clientX)} onMouseLeave={() => setHover(null)}
      onTouchStart={(e) => pick(e.touches[0].clientX)} onTouchMove={(e) => pick(e.touches[0].clientX)} onTouchEnd={() => setTimeout(() => setHover(null), 1500)}
      role="img" aria-label={`${label}: ${total} خلال ${data.length} يوم`}>
      {w > 0 && (
        <svg width={w} height={height} className="overflow-visible" style={{ direction: "ltr" }}>
          <defs>
            <linearGradient id="area-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={BLUE} stopOpacity=".16" /><stop offset="1" stopColor={BLUE} stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map((k) => (
            <g key={k}>
              <line x1={pad.s} x2={w - pad.s} y1={y(niceMax * k)} y2={y(niceMax * k)} stroke="currentColor" className="text-border" strokeDasharray={k ? "3 4" : undefined} />
              {k > 0 && <text x={pad.s} y={y(niceMax * k) - 4} className="fill-muted-foreground text-[10px]">{niceMax * k}</text>}
            </g>
          ))}
          <path d={area} fill="url(#area-fill)" />
          <path d={line} fill="none" stroke={BLUE} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {[0, Math.floor((data.length - 1) / 2), data.length - 1].map((i) => data[i] && (
            <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? "end" : i === data.length - 1 ? "start" : "middle"} className="fill-muted-foreground text-[10px]">{dayLabel(data[i].d)}</text>
          ))}
          {hover != null && data[hover] && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + innerH} stroke={BLUE} strokeOpacity=".3" />
              <circle cx={x(hover)} cy={y(data[hover].v)} r="5" fill={BLUE} stroke="white" strokeWidth="2" />
            </g>
          )}
        </svg>
      )}
      {hover != null && data[hover] && (
        <div className="pointer-events-none absolute top-0 rounded-lg border bg-background px-2.5 py-1.5 text-xs shadow-md"
          style={{ left: Math.min(Math.max(x(hover) - 50, 0), w - 100), width: 100 }}>
          <div className="text-muted-foreground">{dayLabel(data[hover].d)}</div>
          <div className="font-semibold"><span className="ltr">{data[hover].v}</span> {label}</div>
        </div>
      )}
    </div>
  )
}

// أعمدة أفقية: للمراحل والمصادر
export function HBars({ items, color = BLUE, onPick }: { items: { label: string; value: number; dot?: string; href?: string }[]; color?: string; onPick?: (label: string) => void }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <div className="flex flex-col gap-2.5">
      {items.map((it) => {
        const Row = it.href ? "a" : "div"
        return (
          <Row key={it.label} {...(it.href ? { href: it.href } : {})} onClick={() => onPick?.(it.label)}
            className={cn("group grid grid-cols-[minmax(0,104px)_1fr_40px] items-center gap-3 text-sm", it.href && "cursor-pointer")}>
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground group-hover:text-foreground">
              {it.dot && <span className={cn("size-2 shrink-0 rounded-full", it.dot)} />}<span className="truncate">{it.label}</span>
            </span>
            <span className="h-2.5 overflow-hidden rounded-full bg-muted" title={`${it.label}: ${it.value}`}>
              <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${(it.value / max) * 100}%`, background: color, minWidth: it.value ? 6 : 0 }} />
            </span>
            <span className="ltr text-end font-medium tabular-nums">{it.value.toLocaleString("en-US")}</span>
          </Row>
        )
      })}
    </div>
  )
}

export function Delta({ now, prev }: { now?: number; prev?: number }) {
  if (now == null || prev == null) return null
  if (prev === 0 && now === 0) return <span className="text-xs text-muted-foreground">زي الأسبوع الفات</span>
  const diff = now - prev
  const up = diff >= 0
  return (
    <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium", up ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>
      {up ? "↑" : "↓"} <span className="ltr">{Math.abs(diff)}</span> عن الأسبوع الفات
    </span>
  )
}
