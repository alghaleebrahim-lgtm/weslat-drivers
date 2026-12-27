import { cn } from "@/lib/utils"
import type { Driver } from "@/lib/data"
import { code, timeAgo } from "@/lib/format"
import { VehicleIcon } from "@/lib/vehicles"

export const STATUS_STYLE: Record<string, { dot: string; chip: string; color: string }> = {
  "جديد": { dot: "bg-amber-500", chip: "bg-amber-50 text-amber-800", color: "#F59E0B" },
  "تم التواصل": { dot: "bg-sky-500", chip: "bg-sky-50 text-sky-700", color: "#0EA5E9" },
  "مقبول": { dot: "bg-emerald-600", chip: "bg-emerald-50 text-emerald-700", color: "#059669" },
  "مرفوض": { dot: "bg-rose-500", chip: "bg-rose-50 text-rose-700", color: "#F43F5E" },
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE["جديد"]
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", s.chip, className)}>
      <span className={cn("size-1.5 rounded-full", s.dot)} />{status}
    </span>
  )
}

export const Code = ({ r, className }: { r: Driver; className?: string }) => (
  <span className={cn("ltr inline-block rounded-md bg-brand/8 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-brand", className)}>{code(r)}</span>
)

// سطر سائق في القوائم
export function DriverRow({ r, match, time = true, active, onPick }: { r: Driver; match?: string; time?: boolean; active?: boolean; onPick?: (r: Driver) => boolean }) {
  return (
    <a href={`#/driver/${r.id}`} onClick={(e) => { if (onPick?.(r)) e.preventDefault() }} aria-current={active || undefined}
      className={cn("relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50", active && "bg-brand/[.06] hover:bg-brand/[.08] before:absolute before:inset-y-2 before:start-0 before:w-1 before:rounded-full before:bg-brand")}>
      <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg bg-brand/[.06] text-brand"><VehicleIcon type={r.vehicle_type} className="h-6 w-12" /></span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{r.full_name}</span>
          <Code r={r} className="hidden sm:inline-block" />
        </div>
        <div className="mt-0.5 truncate text-xs text-muted-foreground">
          {r.vehicle_type} · {r.capacity_tons} طن · <span className="text-foreground/70">{r.route_from} ← {r.route_to}</span>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {match ? <span className="rounded-md bg-brand px-2 py-0.5 text-[11px] font-semibold text-white">{match}</span> : <StatusBadge status={r.status} />}
        {time && <span className="text-[11px] text-muted-foreground">{timeAgo(r.created_at)}</span>}
      </div>
    </a>
  )
}

export function PageHeader({ title, description, actions, back }: { title: string; description?: string; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-5 md:mb-7">
      {back && <a href={back.href} className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">→ {back.label}</a>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold tracking-tight md:text-2xl">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  )
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="px-6 py-12 text-center text-sm text-muted-foreground">{children}</div>
}
