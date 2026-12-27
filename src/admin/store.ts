import { useSyncExternalStore } from "react"
import { toast } from "sonner"
import { db, type Driver, type NewDriver, type Staff } from "@/lib/data"

type State = { rows: Driver[]; loaded: boolean; error: string; me: Staff | null; email: string; unread: number; busy: number }
let s: State = { rows: [], loaded: false, error: "", me: null, email: "", unread: 0, busy: 0 }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => { s = { ...s, ...p }; subs.forEach((f) => f()) }
export const getState = () => s
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => sel(s))
}
export const track = async <T,>(p: Promise<T>) => { set({ busy: s.busy + 1 }); try { return await p } finally { set({ busy: Math.max(0, s.busy - 1) }) } }

export async function enter(email: string) {
  set({ email, error: "" })
  const me = await db.myStaff().catch(() => null)
  set({ me })
  await reload()
  startLive()
}
export async function reload() {
  try {
    const rows = await track(db.list())
    if (!rows.length && !(await db.isAdmin())) return set({ loaded: true, error: "الحساب دا ما مضاف كموظف في نظام السائقين." })
    set({ rows, loaded: true, error: "" })
  } catch (e) { set({ loaded: true, error: e instanceof Error ? e.message : "تعذّر تحميل البيانات" }) }
}
export async function logout() { await db.logout(); location.hash = ""; location.reload() }

export async function save(id: string, patch: Partial<Driver>) {
  const d = await track(db.update(id, patch))
  set({ rows: s.rows.map((r) => (r.id === id ? { ...r, ...d } : r)) })
  return d
}
export async function addDriver(row: NewDriver) {
  const d = await track(db.insert(row))
  set({ rows: [d, ...s.rows] })
  return d
}

// ── الإشعارات: صوت + إشعار المتصفح + رسالة جوّه اللوحة
let audio: AudioContext | null = null
export function unlockAudio() {
  try { audio ||= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)(); if (audio.state === "suspended") audio.resume() } catch { /* */ }
}
export function chime() {
  try {
    unlockAudio(); if (!audio) return
    ;[[880, 0], [1320, 0.18], [1760, 0.36]].forEach(([f, t]) => {
      const o = audio!.createOscillator(), g = audio!.createGain(), at = audio!.currentTime + t
      o.type = "sine"; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.35, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.5)
      o.connect(g).connect(audio!.destination); o.start(at); o.stop(at + 0.55)
    })
  } catch { /* */ }
}
export const notifyOn = () => ("Notification" in window ? Notification.permission === "granted" : false)
export async function enableNotify() {
  unlockAudio(); chime()
  if ("Notification" in window && Notification.permission === "default") { try { await Notification.requestPermission() } catch { /* */ } }
  set({})
}
export const clearUnread = () => set({ unread: 0 })

function announce(r: Driver) {
  set({ unread: s.unread + 1 })
  chime()
  toast("طلب تسجيل جديد", {
    description: `${r.full_name} · ${r.vehicle_type} · ${r.route_from} ← ${r.route_to}`,
    action: { label: "عرض", onClick: () => { set({ unread: Math.max(0, s.unread - 1) }); location.hash = "#/driver/" + r.id } },
    duration: 15000,
  })
  if (notifyOn() && document.hidden) {
    try {
      const n = new Notification("طلب تسجيل جديد – وصلت", { body: `${r.full_name} · ${r.vehicle_type} · ${r.route_from} ← ${r.route_to}`, icon: "./brand/weslat-mark.png", tag: "drv-" + r.id })
      n.onclick = () => { window.focus(); location.hash = "#/driver/" + r.id; n.close() }
    } catch { /* */ }
  }
}
function onRow(r: Driver, isNew: boolean) {
  const i = s.rows.findIndex((x) => x.id === r.id)
  if (i >= 0) return set({ rows: s.rows.map((x) => (x.id === r.id ? { ...x, ...r } : x)) })
  set({ rows: [r, ...s.rows] })
  if (isNew && r.source !== "manual" && r.added_by !== s.email) announce(r)
}
let live = false
function startLive() {
  if (live) return
  live = true
  let lastSeen = s.rows[0]?.created_at || new Date().toISOString()
  try { db.subscribe((r) => onRow(r, true), (r) => onRow(r, false)) } catch { /* */ }
  // احتياطي لو الإشعارات اللحظية وقفت
  setInterval(async () => {
    const data = await db.since(lastSeen).catch(() => [])
    data.forEach((r) => { if (r.created_at > lastSeen) lastSeen = r.created_at; onRow(r, true) })
  }, 45000)
  document.title = "لوحة السائقين — وصلت"
}
subs.add(() => { const t = "لوحة السائقين — وصلت"; document.title = s.unread ? `(${s.unread}) طلب جديد – ${t}` : t })
