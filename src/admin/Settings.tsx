import { useEffect, useState } from "react"
import { Bell, ChevronLeft, Copy, KeyRound, LogOut, MessageCircle, Plus, Trash2, UserRound, Users } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { db, ROLES, toEmail, userLabel, type Role, type Staff } from "@/lib/data"
import { BRANCHES } from "@/lib/vehicles"
import { cn } from "@/lib/utils"
import { Empty, PageHeader } from "./ui"
import { chime, enableNotify, logout, notifyOn, useStore } from "./store"

export default function Settings() {
  const me = useStore((s) => s.me)
  const email = useStore((s) => s.email)
  const [, force] = useState(0)
  return (
    <>
      <PageHeader title="الإعدادات" />
      <div className="grid gap-4">
        <Card className="gap-4">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><UserRound className="size-4 text-brand" /> حسابك</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-medium">{me?.name || userLabel(email)}</div>
              <div className="mt-0.5 text-sm text-muted-foreground"><span className="ltr">{userLabel(email)}</span> · {me ? ROLES[me.role] : ""}{me?.branch ? ` · ${me.branch}` : ""}</div>
            </div>
            <Button variant="outline" onClick={logout}><LogOut /> خروج</Button>
          </CardContent>
        </Card>
        <Card className="gap-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Bell className="size-4 text-brand" /> الإشعارات</CardTitle>
            <CardDescription>أي سائق يسجّل من الفورم بيطلع ليك صوت ورسالة في اللوحة، وإشعار في الجهاز لو اللوحة في الخلفية.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <span className={cn("rounded-md px-2 py-1 text-xs font-medium", notifyOn() ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800")}>{notifyOn() ? "إشعارات الجهاز شغّالة" : "إشعارات الجهاز مقفولة"}</span>
            {!notifyOn() && <Button onClick={async () => { await enableNotify(); force((n) => n + 1) }}>شغّل الإشعارات</Button>}
            <Button variant="outline" onClick={chime}>جرّب الصوت</Button>
          </CardContent>
        </Card>
        {me?.role === "owner" && (
          <a href="#/team" className="flex items-center gap-3 rounded-xl border bg-card p-5 transition-colors hover:border-brand/30">
            <span className="flex size-10 items-center justify-center rounded-lg bg-brand/10 text-brand"><Users className="size-5" /></span>
            <div className="flex-1"><div className="font-medium">الموظفين</div><div className="text-sm text-muted-foreground">حسابات موظفي الفروع وصلاحياتهم</div></div>
            <ChevronLeft className="size-4 text-muted-foreground" />
          </a>
        )}
      </div>
    </>
  )
}

const genPass = () => { const c = "abcdefghjkmnpqrstuvwxyz23456789"; return Array.from(crypto.getRandomValues(new Uint32Array(8)), (n) => c[n % c.length]).join("") }
const ROLE_HINT: Record<Role, string> = { owner: "كل الصلاحيات، وبيدير الموظفين", manager: "يشوف ويقرر في كل الطلبات", staff: "يضيف سائقين لفرعو فقط" }

export function Team() {
  const me = useStore((s) => s.me)
  const email = useStore((s) => s.email)
  const [list, setList] = useState<Staff[] | null>(null)
  const [adding, setAdding] = useState(false)
  const [pw, setPw] = useState<Staff | null>(null)
  const [del, setDel] = useState<Staff | null>(null)
  const load = () => db.staff().then(setList).catch((e) => toast.error(e.message))
  useEffect(() => { if (me?.role === "owner") load() }, [me])
  if (me?.role !== "owner") return <><PageHeader title="الموظفين" back={{ href: "#/settings", label: "الإعدادات" }} /><Card><Empty>الصفحة دي لمالك النظام بس.</Empty></Card></>

  async function update(s: Staff, patch: Partial<Staff>, msg: string) {
    try { await db.updateStaff(s.email, patch); toast.success(msg); load() } catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر الحفظ") }
  }
  return (
    <>
      <PageHeader title="الموظفين" description="كل موظف بيدخل باسم المستخدم وكلمة المرور، وبيشوف حسب صلاحيتو." back={{ href: "#/settings", label: "الإعدادات" }}
        actions={<Button onClick={() => setAdding(true)}><Plus /> موظف جديد</Button>} />
      <Card className="gap-0 py-0">
        <CardContent className="divide-y px-0">
          {!list && Array.from({ length: 3 }).map((_, i) => <div key={i} className="flex items-center gap-3 p-4"><Skeleton className="size-9 rounded-full" /><Skeleton className="h-4 flex-1" /></div>)}
          {list?.map((s) => (
            <div key={s.email} className={cn("flex flex-wrap items-center gap-3 px-4 py-3.5", !s.active && "opacity-60")}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand"><UserRound className="size-[55%]" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm font-medium">{s.name || "—"}{!s.active && <span className="rounded bg-muted px-1.5 text-[11px] text-muted-foreground">موقوف</span>}</div>
                <div className="text-xs text-muted-foreground"><span className="ltr">{userLabel(s.email)}</span>{s.branch ? ` · ${s.branch}` : ""}</div>
              </div>
              {s.email === email ? <span className="text-xs text-muted-foreground">{ROLES[s.role]} · حسابك</span> : (
                <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                  <div className="w-32"><NativeSelect size="sm" value={s.role} onChange={(e) => update(s, { role: e.target.value as Role }, "اتغيّرت الصلاحية")}>{(Object.keys(ROLES) as Role[]).map((r) => <NativeSelectOption key={r} value={r}>{ROLES[r]}</NativeSelectOption>)}</NativeSelect></div>
                  <div className="w-28"><NativeSelect size="sm" value={s.branch || ""} onChange={(e) => update(s, { branch: e.target.value || null }, "اتغيّر الفرع")}><NativeSelectOption value="">بدون فرع</NativeSelectOption>{BRANCHES.map((b) => <NativeSelectOption key={b}>{b}</NativeSelectOption>)}</NativeSelect></div>
                  <Button size="sm" variant="outline" onClick={() => setPw(s)}><KeyRound /> كلمة المرور</Button>
                  <Button size="sm" variant="outline" onClick={() => update(s, { active: !s.active }, s.active ? "اتوقف الحساب" : "اتفعّل الحساب")}>{s.active ? "إيقاف" : "تفعيل"}</Button>
                  <Button size="icon-sm" variant="ghost" onClick={() => setDel(s)} aria-label="حذف"><Trash2 className="text-muted-foreground" /></Button>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
      <p className="mt-3 text-xs text-muted-foreground">{(Object.keys(ROLE_HINT) as Role[]).map((r) => `${ROLES[r]}: ${ROLE_HINT[r]}`).join(" · ")}</p>

      <NewStaff open={adding} onClose={() => setAdding(false)} onDone={load} />
      <PasswordDialog staff={pw} onClose={() => setPw(null)} />
      <Dialog open={!!del} onOpenChange={(o) => !o && setDel(null)}>
        <DialogContent dir="rtl" className="sm:max-w-sm">
          <DialogHeader><DialogTitle>حذف {del?.name}؟</DialogTitle><DialogDescription>الحساب بيتمسح نهائياً وما بيقدر يدخل تاني. السائقين البضافهم بيفضلوا.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDel(null)}>رجوع</Button>
            <Button variant="destructive" onClick={async () => { try { await db.deleteStaff(del!.email); toast.success("اتحذف الحساب"); setDel(null); load() } catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر الحذف") } }}>حذف</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function Credentials({ msg }: { msg: string }) {
  return (
    <div className="grid gap-3 rounded-lg border bg-emerald-50/60 p-4">
      <pre className="text-sm leading-7 whitespace-pre-wrap" style={{ fontFamily: "inherit" }}>{msg}</pre>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(msg).then(() => toast.success("اتنسخ"))}><Copy /> نسخ</Button>
        <Button size="sm" asChild className="bg-emerald-600 hover:bg-emerald-700"><a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"><MessageCircle /> واتساب</a></Button>
      </div>
    </div>
  )
}
const loginUrl = () => location.origin + location.pathname

function NewStaff({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [v, setV] = useState({ name: "", user: "", password: "", branch: "", role: "staff" as Role })
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState("")
  useEffect(() => { if (open) { setV({ name: "", user: "", password: genPass(), branch: "", role: "staff" }); setDone("") } }, [open])
  async function save() {
    if (!v.name.trim() || !v.user.trim() || !v.branch) return toast.error("عبّي كل الخانات")
    if (!v.user.includes("@") && !/^[a-z0-9._-]{3,}$/i.test(v.user)) return toast.error("اسم المستخدم: حروف إنجليزية وأرقام (3 أو أكتر)")
    if (v.password.length < 6) return toast.error("كلمة المرور 6 حروف أو أكتر")
    setBusy(true)
    try {
      await db.createStaff({ ...v, user: v.user.trim(), name: v.name.trim() })
      setDone(`حسابك في لوحة سائقين وصلت:\nالرابط: ${loginUrl()}\nاسم المستخدم: ${userLabel(toEmail(v.user))}\nكلمة المرور: ${v.password}\nالفرع: ${v.branch}`)
      onDone()
    } catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر الإنشاء") }
    setBusy(false)
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="sm:max-w-md">
        <DialogHeader><DialogTitle>{done ? "اتعمل الحساب" : "موظف جديد"}</DialogTitle>{done && <DialogDescription>أرسل البيانات دي للموظف.</DialogDescription>}</DialogHeader>
        {done ? <Credentials msg={done} /> : (
          <div className="grid gap-4">
            <div className="grid gap-1.5"><Label>الاسم</Label><Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="اسم الموظف" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5"><Label>اسم المستخدم</Label><Input dir="ltr" autoCapitalize="none" spellCheck={false} value={v.user} onChange={(e) => setV({ ...v, user: e.target.value })} placeholder="kassala1" /></div>
              <div className="grid gap-1.5"><Label>كلمة المرور</Label>
                <div className="flex gap-1.5"><Input dir="ltr" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} /><Button type="button" variant="outline" size="icon" onClick={() => setV({ ...v, password: genPass() })} aria-label="كلمة مرور جديدة"><KeyRound /></Button></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5"><Label>الفرع</Label><NativeSelect value={v.branch} onChange={(e) => setV({ ...v, branch: e.target.value })}><NativeSelectOption value="">اختار</NativeSelectOption>{BRANCHES.map((b) => <NativeSelectOption key={b}>{b}</NativeSelectOption>)}</NativeSelect></div>
              <div className="grid gap-1.5"><Label>الصلاحية</Label><NativeSelect value={v.role} onChange={(e) => setV({ ...v, role: e.target.value as Role })}>{(Object.keys(ROLES) as Role[]).map((r) => <NativeSelectOption key={r} value={r}>{ROLES[r]}</NativeSelectOption>)}</NativeSelect></div>
            </div>
            <p className="text-xs text-muted-foreground">{ROLE_HINT[v.role]}</p>
          </div>
        )}
        <DialogFooter>{done ? <Button onClick={onClose}>تمام</Button> : <Button onClick={save} disabled={busy}>{busy && <Spinner />} إنشاء الحساب</Button>}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PasswordDialog({ staff, onClose }: { staff: Staff | null; onClose: () => void }) {
  const [p, setP] = useState("")
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState("")
  useEffect(() => { if (staff) { setP(genPass()); setDone("") } }, [staff])
  async function save() {
    if (p.length < 6) return toast.error("كلمة المرور 6 حروف أو أكتر")
    setBusy(true)
    try { await db.setPassword(staff!.email, p); setDone(`لوحة سائقين وصلت:\nالرابط: ${loginUrl()}\nاسم المستخدم: ${userLabel(staff!.email)}\nكلمة المرور الجديدة: ${p}`) } catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر الحفظ") }
    setBusy(false)
  }
  return (
    <Dialog open={!!staff} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="sm:max-w-sm">
        <DialogHeader><DialogTitle>كلمة مرور {staff?.name}</DialogTitle></DialogHeader>
        {done ? <Credentials msg={done} /> : (
          <div className="flex gap-1.5"><Input dir="ltr" value={p} onChange={(e) => setP(e.target.value)} /><Button variant="outline" size="icon" onClick={() => setP(genPass())} aria-label="كلمة مرور جديدة"><KeyRound /></Button></div>
        )}
        <DialogFooter>{done ? <Button onClick={onClose}>تمام</Button> : <Button onClick={save} disabled={busy}>{busy && <Spinner />} حفظ</Button>}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
