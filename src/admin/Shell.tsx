import { Bell, BellOff, Home, LogOut, Plus, Settings, Truck, UserRound, UserCheck } from "lucide-react"
import { Logo } from "@/components/Logo"
import { ROLES } from "@/lib/data"
import { cn } from "@/lib/utils"
import { clearUnread, enableNotify, logout, notifyOn, useStore } from "./store"

export const SECTIONS = [
  { key: "home", label: "الرئيسية", icon: Home, pages: ["home"] },
  { key: "requests", label: "الطلبات", icon: Truck, pages: ["requests", "driver", "load"] },
  { key: "approved", label: "المعتمدين", icon: UserCheck, pages: ["approved"] },
  { key: "add", label: "إضافة سائق", icon: Plus, pages: ["add"] },
  { key: "settings", label: "الإعدادات", icon: Settings, pages: ["settings", "team"] },
] as const
const sectionOf = (page: string) => SECTIONS.find((s) => (s.pages as readonly string[]).includes(page))?.key || "home"

export function BellButton({ className }: { className?: string }) {
  const unread = useStore((s) => s.unread)
  const on = notifyOn()
  return (
    <button onClick={() => { enableNotify(); if (unread) { clearUnread(); location.hash = "#/requests" } }}
      className={cn("relative flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted", className)}
      title={on ? "الإشعارات شغّالة" : "اضغط عشان تشغّل الصوت والإشعارات"} aria-label="الإشعارات">
      {on ? <Bell className="size-[18px]" /> : <BellOff className="size-[18px]" />}
      {unread > 0 && <span className="absolute -top-0.5 -left-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
    </button>
  )
}

export function Shell({ page, children }: { page: string; children: React.ReactNode }) {
  const me = useStore((s) => s.me)
  const busy = useStore((s) => s.busy)
  const newCount = useStore((s) => s.rows.filter((r) => r.status === "جديد").length)
  const active = sectionOf(page)
  return (
    <div className="min-h-svh bg-muted/40 lg:grid lg:grid-cols-[232px_1fr]">
      {busy > 0 && <div className="topbar-progress" aria-hidden="true" />}
      <aside className="sticky top-0 hidden h-svh flex-col border-e bg-background px-4 py-5 lg:flex">
        <div className="flex items-center justify-between px-2"><Logo className="h-10" /><BellButton /></div>
        <div className="mt-2 px-2 text-xs font-medium text-muted-foreground">لوحة السائقين</div>
        <nav className="mt-6 flex flex-col gap-1">
          {SECTIONS.map((s) => (
            <a key={s.key} href={`#/${s.key}`}
              className={cn("flex h-10 items-center gap-3 rounded-lg px-3 text-[15px] transition-colors",
                active === s.key ? "bg-brand text-white shadow-sm" : "text-foreground/75 hover:bg-muted hover:text-foreground")}>
              <s.icon className="size-[18px]" />{s.label}
              {s.key === "requests" && newCount > 0 && <span className={cn("ms-auto rounded-full px-1.5 text-[11px] font-semibold", active === s.key ? "bg-white/20" : "bg-amber-100 text-amber-800")}>{newCount}</span>}
            </a>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-2.5 px-1">
          <div className="flex size-8 items-center justify-center rounded-full bg-brand/10 text-brand"><UserRound className="size-[55%]" /></div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{me?.name || "…"}</div>
            <div className="truncate text-xs text-muted-foreground">{me ? ROLES[me.role] : ""}{me?.branch ? ` · ${me.branch}` : ""}</div>
          </div>
          <button onClick={logout} className="rounded-md p-2 text-muted-foreground hover:bg-muted" aria-label="خروج" title="خروج"><LogOut className="size-4" /></button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2"><Logo className="h-8" /><span className="text-xs font-medium text-muted-foreground">السائقين</span></div>
        <BellButton />
      </header>

      <main className="min-w-0 px-4 pt-5 pb-28 md:px-8 md:pt-8 lg:pb-10">
        <div key={page} className={cn("page-in mx-auto", page === "requests" || page === "approved" ? "max-w-7xl" : "max-w-5xl")}>{children}</div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {SECTIONS.map((s) => (
          <a key={s.key} href={`#/${s.key}`}
            className={cn("relative flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-medium", active === s.key ? "text-brand" : "text-muted-foreground")}>
            <s.icon className="size-[22px]" strokeWidth={active === s.key ? 2.2 : 1.8} />{s.key === "add" ? "إضافة" : s.label}
            {s.key === "requests" && newCount > 0 && <span className="absolute top-1.5 left-1/2 ms-2 rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">{newCount}</span>}
          </a>
        ))}
      </nav>
    </div>
  )
}
