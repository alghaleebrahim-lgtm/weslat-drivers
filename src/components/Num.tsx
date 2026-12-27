import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

// رقم بيظهر بعدّاد ناعم أول مرة، وبيتحرك بهدوء لما يتغيّر
export function Num({ value, className }: { value: number | null | undefined; className?: string }) {
  const [shown, setShown] = useState<number | null>(value ?? null)
  const from = useRef<number>(0)
  useEffect(() => {
    if (value == null) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const start = shown ?? 0
    if (reduce || start === value) { setShown(value); return }
    from.current = start
    const t0 = performance.now(), dur = 600
    let raf = 0
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3)
      setShown(Math.round(from.current + (value - from.current) * e))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value]) // eslint-disable-line
  if (shown == null) return <span className={cn("inline-block h-[1em] w-10 rounded-md shimmer align-middle", className)} aria-label="جاري التحميل" />
  return <span className={cn("ltr tabular-nums", className)}>{shown.toLocaleString("en-US")}</span>
}
