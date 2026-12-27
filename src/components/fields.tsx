import { useEffect, useRef, useState } from "react"
import { Camera, Check, X } from "lucide-react"
import { VEHICLES, VehicleIcon } from "@/lib/vehicles"
import { cn } from "@/lib/utils"

export const inputCls = "h-12 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-4 text-[15px] outline-none transition focus:border-[#002EB0] focus:bg-white focus:ring-4 focus:ring-[#002EB0]/10 aria-[invalid=true]:border-rose-400 aria-[invalid=true]:bg-rose-50/40"

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("j-field grid content-start gap-2", className)} data-error={error ? "1" : undefined}>
      <span className="flex items-baseline justify-between gap-2 text-sm font-bold text-zinc-800">{label}{hint && <span className="text-xs font-normal text-zinc-400">{hint}</span>}</span>
      {children}
      {error && <span className="text-xs font-semibold text-rose-600">{error}</span>}
    </div>
  )
}

export function Chips({ items, value, onChange, cols = 3, invalid }: { items: string[]; value: string | string[]; onChange: (v: string) => void; cols?: number; invalid?: boolean }) {
  const on = (it: string) => (Array.isArray(value) ? value.includes(it) : value === it)
  return (
    <div className={cn("grid gap-2", cols === 2 ? "grid-cols-2" : cols === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3", invalid && "rounded-xl ring-2 ring-rose-300 ring-offset-2")}>
      {items.map((it) => (
        <button type="button" key={it} onClick={() => onChange(it)} aria-pressed={on(it)}
          className={cn("min-h-11 rounded-xl border px-2.5 py-2 text-[13px] font-semibold transition-all",
            on(it) ? "border-[#002EB0] bg-[#002EB0] text-white shadow-[0_6px_16px_-6px_#002EB0]" : "border-zinc-200 bg-white text-zinc-700 hover:border-[#002EB0]/40")}>
          {it}
        </button>
      ))}
    </div>
  )
}

export function VehiclePicker({ value, onChange, invalid }: { value: string; onChange: (v: string) => void; invalid?: boolean }) {
  return (
    <div className={cn("grid grid-cols-3 gap-2", invalid && "rounded-2xl ring-2 ring-rose-300 ring-offset-2")}>
      {VEHICLES.map((x) => (
        <button type="button" key={x.v} onClick={() => onChange(x.v)} aria-pressed={value === x.v}
          className={cn("flex flex-col items-center gap-0.5 rounded-2xl border px-1.5 pt-3 pb-2.5 text-center transition-all",
            value === x.v ? "border-[#002EB0] bg-[#002EB0]/[.06] text-[#002EB0] shadow-[0_8px_20px_-10px_#002EB0] ring-2 ring-[#002EB0]" : "border-zinc-200 bg-white text-zinc-500 hover:border-[#002EB0]/40")}>
          <VehicleIcon icon={x.icon} className="mb-1.5 h-8 w-16" />
          <b className={cn("text-[13px] leading-tight", value === x.v ? "text-[#002EB0]" : "text-zinc-800")}>{x.t}</b>
          <small className="text-[11px] text-zinc-400">{x.s}</small>
        </button>
      ))}
    </div>
  )
}

export function PhotoPicker({ label, file, onChange, invalid }: { label: string; file: File | null; onChange: (f: File | null) => void; invalid?: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState("")
  useEffect(() => { if (!file) return setUrl(""); const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u) }, [file])
  return (
    <div>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => {
        const f = e.target.files?.[0] || null
        if (f && f.size > 15 * 1024 * 1024) { alert("حجم الصورة كبير، اختار صورة أصغر"); e.target.value = ""; return }
        onChange(f); e.target.value = ""
      }} />
      {file && url ? (
        <div className="relative overflow-hidden rounded-2xl border border-zinc-200">
          <img src={url} alt={label} className="h-36 w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-3 pt-6 pb-2 text-xs font-semibold text-white">
            <span className="flex items-center gap-1"><Check className="size-3.5" /> {label}</span>
            <button type="button" onClick={() => ref.current?.click()} className="rounded-lg bg-white/20 px-2.5 py-1 backdrop-blur">تغيير</button>
          </div>
          <button type="button" onClick={() => onChange(null)} aria-label="شيل الصورة" className="absolute top-2 left-2 rounded-full bg-black/50 p-1.5 text-white"><X className="size-3.5" /></button>
        </div>
      ) : (
        <button type="button" onClick={() => ref.current?.click()}
          className={cn("flex h-36 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed text-sm transition-colors",
            invalid ? "border-rose-300 bg-rose-50/50 text-rose-600" : "border-zinc-300 bg-zinc-50/60 text-zinc-500 hover:border-[#002EB0] hover:text-[#002EB0]")}>
          <span className="flex size-11 items-center justify-center rounded-full bg-white shadow-sm"><Camera className="size-5" /></span>
          <span className="font-bold">{label}</span>
          <span className="text-xs opacity-70">صوّر أو اختار من المعرض</span>
        </button>
      )}
    </div>
  )
}

