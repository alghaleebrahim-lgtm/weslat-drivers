import { useEffect, useLayoutEffect, useRef, useState } from "react"
import gsap from "gsap"
import { MotionPathPlugin } from "gsap/MotionPathPlugin"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { ArrowLeft, ArrowRight, ArrowRightLeft, BadgeDollarSign, Check, Clock3, Handshake, MapPinned, Route, ShieldCheck, Truck } from "lucide-react"
import "@fontsource/cairo/400.css"
import "@fontsource/cairo/600.css"
import "@fontsource/cairo/700.css"
import "@fontsource/cairo/800.css"
import { Boot } from "@/components/Boot"
import { db, type NewDriver } from "@/lib/data"
import { normPhone, validPhone } from "@/lib/format"
import { AVAILABILITY, CITIES, COVERS, LICENSES, OWNERSHIP, PRICING, SCOPES } from "@/lib/vehicles"
import { Chips, Field, inputCls, PhotoPicker, VehiclePicker } from "@/components/fields"
import { cn } from "@/lib/utils"

gsap.registerPlugin(MotionPathPlugin, ScrollTrigger)

const WHATSAPP = "https://wa.me/249127695968"
const STEPS = ["بيانات السائق", "بيانات المركبة", "الخط والأجرة"]

const FEATURES = [
  { icon: Route, title: "شغل على خطك", text: "بنرسل ليك نقلات على الخط البتشتغل فيهو، داخل المدينة أو بين الولايات." },
  { icon: BadgeDollarSign, title: "أجرتك واضحة", text: "إنت بتحدد سعرك المقترح، وبنتفق قبل أي نقلة." },
  { icon: Handshake, title: "شغل مستمر", text: "نقلات منتظمة من تجار وشركات بيشحنوا مع وصلت." },
  { icon: Clock3, title: "تسجيل في دقايق", text: "عبّي بياناتك مرة واحدة، وفريقنا بيتواصل معاك." },
]

type F = {
  full_name: string; phone: string; whatsapp: string; residence_city: string; residence_area: string; license_type: string; experience_years: string
  vehicle_type: string; vehicle_model: string; vehicle_year: string; capacity_tons: string; plate_number: string; cover_type: string; ownership: string
  work_scope: string; route_from: string; route_to: string; other_routes: string; cities: string[]; availability: string; pricing_method: string
  approx_price: string; worked_with_companies: string; notes: string
}
const EMPTY: F = {
  full_name: "", phone: "", whatsapp: "", residence_city: "", residence_area: "", license_type: "", experience_years: "",
  vehicle_type: "", vehicle_model: "", vehicle_year: "", capacity_tons: "", plate_number: "", cover_type: "", ownership: "",
  work_scope: "", route_from: "", route_to: "", other_routes: "", cities: [], availability: "", pricing_method: "",
  approx_price: "", worked_with_companies: "", notes: "",
}

// رسم الشبكة: نقاط وخطوط وعربات ماشة عليها
function Network() {
  return (
    <svg viewBox="0 0 520 360" className="j-net pointer-events-none absolute inset-x-0 bottom-0 hidden h-[58%] w-full opacity-90 lg:block" aria-hidden="true">
      <defs>
        <linearGradient id="jl" x1="0" x2="1"><stop offset="0" stopColor="#FFBA08" stopOpacity=".1" /><stop offset=".5" stopColor="#FFBA08" stopOpacity=".9" /><stop offset="1" stopColor="#FFBA08" stopOpacity=".1" /></linearGradient>
      </defs>
      <path id="jp1" className="j-line" d="M30 300 C 140 250, 180 120, 300 140 S 470 80, 500 40" fill="none" stroke="url(#jl)" strokeWidth="2.5" strokeDasharray="6 8" />
      <path id="jp2" className="j-line" d="M20 180 C 120 200, 220 320, 340 280 S 480 230, 510 250" fill="none" stroke="url(#jl)" strokeWidth="2.5" strokeDasharray="6 8" />
      {[[30, 300], [300, 140], [500, 40], [20, 180], [340, 280], [510, 250]].map(([x, y], i) => (
        <g key={i} className="j-node"><circle cx={x} cy={y} r="14" fill="#FFBA08" opacity=".15" /><circle cx={x} cy={y} r="5" fill="#FFBA08" /></g>
      ))}
      {[1, 2].map((i) => (
        <g key={i} className={`j-box j-box${i}`}>
          <rect x="-16" y="-11" width="32" height="22" rx="6" fill="#fff" />
          <g transform="translate(-12 -6) scale(.38)" style={{ color: "#002EB0" }}>
            <path d="M5 25V6h34v19M42 25V11h9l7 7v7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
          </g>
        </g>
      ))}
    </svg>
  )
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [step, setStep] = useState(0)
  const [f, setF] = useState<F>(EMPTY)
  const [photos, setPhotos] = useState<{ vehicle: File | null; license: File | null }>({ vehicle: null, license: null })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sending, setSending] = useState("")
  const [done, setDone] = useState(false)
  const [fail, setFail] = useState("")
  const honey = useRef<HTMLInputElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)

  const set = <K extends keyof F>(k: K) => (v: F[K]) => { setF((s) => ({ ...s, [k]: v })); setErrors((e) => { const n = { ...e }; delete n[k]; return n }) }
  const toggle = (k: "license_type" | "cover_type" | "ownership" | "work_scope" | "pricing_method" | "worked_with_companies" | "availability") => (v: string) => set(k)(f[k] === v ? "" : v)
  const toggleCity = (c: string) => set("cities")(f.cities.includes(c) ? f.cities.filter((x) => x !== c) : [...f.cities, c])

  useEffect(() => {
    const fonts = Promise.all([document.fonts?.load("800 1em Cairo"), document.fonts?.load("400 1em Cairo")]).catch(() => {})
    Promise.race([fonts, new Promise((r) => setTimeout(r, 2000))]).then(() => setReady(true))
  }, [])

  useLayoutEffect(() => {
    if (!ready) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const ctx = gsap.context(() => {
      if (reduce) return
      gsap.utils.toArray<HTMLElement>(".j-reveal").forEach((el) => {
        gsap.from(el, { y: 28, opacity: 0, duration: 0.7, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%", once: true } })
      })
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } })
      tl.from(".j-logo", { y: -16, opacity: 0, duration: 0.6 })
        .from(".j-h1 > span", { y: 40, opacity: 0, duration: 0.8, stagger: 0.12 }, "-=0.3")
        .from(".j-sub", { y: 16, opacity: 0, duration: 0.6 }, "-=0.5")
        .from(".j-feat", { y: 20, opacity: 0, duration: 0.5, stagger: 0.08 }, "-=0.3")
        .from(".j-card", { y: 40, opacity: 0, duration: 0.8 }, 0.2)
        .from(".j-node", { scale: 0, transformOrigin: "center", opacity: 0, duration: 0.5, stagger: 0.06 }, 0.4)
      gsap.to(".j-line", { strokeDashoffset: -140, duration: 6, ease: "none", repeat: -1 })
      ;[["#jp1", ".j-box1", 0], ["#jp2", ".j-box2", 3]].forEach(([path, box, delay]) => {
        gsap.to(box as string, { motionPath: { path: path as string, align: path as string, alignOrigin: [0.5, 0.5], autoRotate: false }, duration: 7, ease: "power1.inOut", repeat: -1, delay: delay as number })
      })
      gsap.to(".j-mark", { y: -10, rotation: 4, duration: 3, yoyo: true, repeat: -1, ease: "sine.inOut" })
      gsap.to(".j-hero-bg", { yPercent: 18, ease: "none", scrollTrigger: { trigger: ".j-hero", start: "top top", end: "bottom top", scrub: true } })
    }, root)
    return () => ctx.revert()
  }, [ready])

  // انتقال ناعم بين الخطوات
  useLayoutEffect(() => {
    if (!ready || done || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const ctx = gsap.context(() => { gsap.from(".j-step > *", { x: -18, opacity: 0, duration: 0.45, stagger: 0.04, ease: "power3.out" }) }, card)
    return () => ctx.revert()
  }, [step, ready, done])

  useEffect(() => {
    if (!done) return
    gsap.from(".j-done > *", { y: 20, opacity: 0, duration: 0.6, stagger: 0.1, ease: "power3.out" })
    gsap.from(".j-check", { scale: 0, rotation: -90, duration: 0.7, ease: "back.out(2)" })
  }, [done])

  function validate(i: number) {
    const e: Record<string, string> = {}
    const need = (k: keyof F, msg = "مطلوب") => { const v = f[k]; if (Array.isArray(v) ? !v.length : !String(v).trim()) e[k] = msg }
    if (i === 0) {
      need("full_name"); need("residence_city"); need("residence_area"); need("license_type", "اختار نوع الرخصة")
      if (!validPhone(f.phone)) e.phone = "رقم موبايل من 10 أرقام يبدأ بـ 0"
      if (f.whatsapp.trim() && !validPhone(f.whatsapp)) e.whatsapp = "رقم غير صحيح"
    } else if (i === 1) {
      need("vehicle_type", "اختار نوع المركبة"); need("vehicle_model"); need("capacity_tons"); need("plate_number"); need("cover_type", "اختار"); need("ownership", "اختار")
      if (!photos.vehicle) e.vehicle_photo = "صورة المركبة مطلوبة"
      if (!photos.license) e.license_photo = "صورة الرخصة مطلوبة"
    } else {
      need("work_scope", "اختار نطاق العمل"); need("route_from"); need("route_to"); need("cities", "اختار مدينة واحدة على الأقل"); need("pricing_method", "اختار"); need("approx_price")
    }
    setErrors(e)
    if (Object.keys(e).length) {
      requestAnimationFrame(() => card.current?.querySelector("[data-error]")?.scrollIntoView({ behavior: "smooth", block: "center" }))
      return false
    }
    return true
  }

  function next() {
    if (!validate(step)) return
    if (step < 2) { setStep(step + 1); card.current?.scrollIntoView({ behavior: "smooth", block: "start" }); return }
    submit()
  }

  async function submit() {
    if (honey.current?.value) { setDone(true); return }
    setFail(""); setSending("بنرفع الصور…")
    try {
      const [vehicle_photo_path, license_photo_path] = await Promise.all([db.publicUpload(photos.vehicle, "vehicles"), db.publicUpload(photos.license, "licenses")])
      setSending("بنرسل البيانات…")
      const missing = [vehicle_photo_path ? "" : "صورة المركبة", license_photo_path ? "" : "صورة الرخصة"].filter(Boolean)
      const txt = (v: string) => v.trim() || null
      const num = (v: string) => (v.trim() ? Number(v) : null)
      const row: NewDriver = {
        full_name: f.full_name.trim(), phone: normPhone(f.phone), whatsapp: f.whatsapp.trim() ? normPhone(f.whatsapp) : null,
        residence_city: f.residence_city, residence_area: f.residence_area.trim(), license_type: f.license_type, experience_years: num(f.experience_years),
        vehicle_type: f.vehicle_type, vehicle_model: f.vehicle_model.trim(), vehicle_year: num(f.vehicle_year), capacity_tons: Number(f.capacity_tons),
        cover_type: f.cover_type, plate_number: f.plate_number.trim(), ownership: f.ownership,
        work_scope: f.work_scope, route_from: f.route_from, route_to: f.route_to, other_routes: txt(f.other_routes), cities: f.cities,
        availability: txt(f.availability), pricing_method: f.pricing_method, approx_price: num(f.approx_price), worked_with_companies: txt(f.worked_with_companies),
        notes: [f.notes.trim(), missing.length ? `⚠ لم تُرفع: ${missing.join(" و")} (ضعف الشبكة) – اطلبها واتساب` : ""].filter(Boolean).join("\n") || null,
        vehicle_photo_path, license_photo_path,
      }
      await db.publicInsert(row)
      setDone(true)
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch (e) {
      setFail("حصلت مشكلة في الإرسال. اتأكد من الإنترنت وجرّب تاني." + (e instanceof Error && e.message ? ` [${e.message}]` : ""))
    }
    setSending("")
  }

  if (!ready) return <Boot />
  const E = errors
  return (
    <div ref={root} dir="rtl" className="min-h-svh bg-[#F4F6FB] text-zinc-900" style={{ fontFamily: "Cairo, sans-serif" }}>
      <div className="mx-auto grid min-h-svh max-w-[1280px] lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:p-6">
        {/* الجانب الأزرق */}
        <section className="j-hero relative overflow-hidden bg-[#002EB0] px-6 pt-6 pb-24 text-white lg:sticky lg:top-6 lg:h-[calc(100svh-3rem)] lg:rounded-[28px] lg:px-12 lg:pt-10 lg:pb-12">
          <div className="j-hero-bg pointer-events-none absolute inset-0 opacity-[.07]" style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "36px 36px" }} />
          <img src="./brand/weslat-mark.png" alt="" className="j-mark pointer-events-none absolute -top-10 -left-14 w-64 opacity-[.12] lg:w-96" />
          <Network />
          <div className="relative flex items-center gap-3">
            <div className="j-logo rounded-2xl bg-white px-3.5 py-2 shadow-lg shadow-black/10"><img src="./brand/weslat-logo.png" alt="وصلت" className="h-9" /></div>
            <span className="j-logo rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-bold">السائقين والمركبات</span>
          </div>
          <div className="relative mt-10 max-w-xl lg:mt-16">
            <h1 className="j-h1 text-[34px] leading-[1.25] font-extrabold tracking-tight sm:text-5xl lg:text-[54px]">
              <span className="block">مركبتك تشتغل،</span>
              <span className="block text-[#FFBA08]">والشغل علينا.</span>
            </h1>
            <p className="j-sub mt-5 max-w-lg text-base leading-8 text-white/80 lg:text-lg">
              سجّل مركبتك واشتغل مع وصلت في النقل داخل المدن وبين الولايات. عبّي بياناتك، وفريق وصلت بيراجعها ويتواصل معاك.
            </p>
          </div>
          <div className="relative mt-10 hidden grid-cols-2 gap-3 lg:grid">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="j-feat rounded-2xl border border-white/10 bg-white/[.06] p-4 backdrop-blur-sm">
                <Icon className="mb-2.5 size-5 text-[#FFBA08]" />
                <div className="font-bold">{title}</div>
                <div className="mt-1 text-sm leading-6 text-white/70">{text}</div>
              </div>
            ))}
          </div>
          <svg className="absolute inset-x-0 bottom-0 h-5 w-full text-[#FFBA08] lg:hidden" viewBox="0 0 400 20" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 20 L0 10 L20 0 L40 10 L60 0 L80 10 L100 0 L120 10 L140 0 L160 10 L180 0 L200 10 L220 0 L240 10 L260 0 L280 10 L300 0 L320 10 L340 0 L360 10 L380 0 L400 10 L400 20 Z" fill="currentColor" />
          </svg>
        </section>

        {/* النموذج */}
        <section className="relative z-10 -mt-12 scroll-mt-4 px-4 pb-10 lg:mt-0 lg:px-0" ref={card}>
          <div className="j-card w-full rounded-[28px] border border-zinc-200/70 bg-white p-5 shadow-[0_30px_80px_-30px_rgba(0,46,176,.35)] sm:p-8 lg:p-10">
            {done ? (
              <div className="j-done flex flex-col items-center py-4 text-center">
                <div className="j-check flex size-20 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_12px_30px_-8px_rgb(16_185_129)]"><Check className="size-10" strokeWidth={3} /></div>
                <h2 className="mt-6 text-2xl font-extrabold">استلمنا بياناتك</h2>
                <p className="mt-2 max-w-sm leading-7 text-zinc-500">شكراً {f.full_name.split(" ")[0] || ""}، فريق وصلت حيراجع بياناتك ويتواصل معاك قريب.</p>
                <ol className="mt-8 grid w-full gap-3 text-start">
                  {[["١", "بنراجع بياناتك وصور المركبة"], ["٢", "بنتصل بيك ونتفق على طريقة الشغل"], ["٣", "بنرسل ليك نقلات على خطك"]].map(([n, t]) => (
                    <li key={n} className="flex items-center gap-3 rounded-2xl bg-zinc-50 p-3.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#002EB0] text-sm font-bold text-white">{n}</span>
                      <span className="font-semibold">{t}</span>
                    </li>
                  ))}
                </ol>
                <a href={WHATSAPP} target="_blank" rel="noreferrer" className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 font-bold text-zinc-700 hover:bg-zinc-50">
                  عندك سؤال؟ كلّمنا واتساب <ArrowLeft className="size-4" />
                </a>
              </div>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); next() }} noValidate>
                <div className="hidden" aria-hidden="true"><input ref={honey} type="text" name="website" tabIndex={-1} autoComplete="off" /></div>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-extrabold">سجّل مركبتك</h2>
                    <p className="mt-1 text-sm text-zinc-500">الخطوة {step + 1} من 3 · {STEPS[step]}</p>
                  </div>
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-[#002EB0]/8 text-[#002EB0]">{[<ShieldCheck key="a" className="size-6" />, <Truck key="b" className="size-6" />, <MapPinned key="c" className="size-6" />][step]}</span>
                </div>
                <div className="mt-4 mb-6 grid grid-cols-3 gap-2">
                  {STEPS.map((s, i) => (
                    <div key={s} className="grid gap-1.5">
                      <span className={cn("h-1.5 rounded-full transition-colors duration-500", i <= step ? "bg-[#002EB0]" : "bg-zinc-200")} />
                      <span className={cn("text-[11px] font-semibold", i === step ? "text-[#002EB0]" : "text-zinc-400")}>{s}</span>
                    </div>
                  ))}
                </div>

                <div className="j-step grid gap-5" key={step}>
                  {step === 0 && (<>
                    <Field label="الاسم الكامل" error={E.full_name}><input className={inputCls} aria-invalid={!!E.full_name} value={f.full_name} onChange={(e) => set("full_name")(e.target.value)} autoComplete="name" placeholder="الاسم رباعي" /></Field>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="رقم الموبايل" error={E.phone}><input className={cn(inputCls, "text-left tracking-wider")} dir="ltr" inputMode="tel" aria-invalid={!!E.phone} value={f.phone} onChange={(e) => set("phone")(e.target.value)} placeholder="0912345678" autoComplete="tel" /></Field>
                      <Field label="رقم الواتساب" hint="لو مختلف" error={E.whatsapp}><input className={cn(inputCls, "text-left tracking-wider")} dir="ltr" inputMode="tel" aria-invalid={!!E.whatsapp} value={f.whatsapp} onChange={(e) => set("whatsapp")(e.target.value)} placeholder="0912345678" /></Field>
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="مدينة الإقامة" error={E.residence_city}>
                        <select className={inputCls} aria-invalid={!!E.residence_city} value={f.residence_city} onChange={(e) => set("residence_city")(e.target.value)}>
                          <option value="">اختار المدينة</option>{CITIES.map((c) => <option key={c}>{c}</option>)}
                        </select>
                      </Field>
                      <Field label="الحي أو المنطقة" error={E.residence_area}><input className={inputCls} aria-invalid={!!E.residence_area} value={f.residence_area} onChange={(e) => set("residence_area")(e.target.value)} placeholder="مثلاً: الثورة الحارة 21" /></Field>
                    </div>
                    <Field label="نوع الرخصة" error={E.license_type}><Chips items={LICENSES} value={f.license_type} onChange={toggle("license_type")} invalid={!!E.license_type} /></Field>
                    <Field label="سنوات الخبرة في القيادة" hint="اختياري"><input className={inputCls} type="number" inputMode="numeric" min={0} max={60} value={f.experience_years} onChange={(e) => set("experience_years")(e.target.value)} /></Field>
                  </>)}

                  {step === 1 && (<>
                    <Field label="نوع المركبة" error={E.vehicle_type}><VehiclePicker value={f.vehicle_type} onChange={set("vehicle_type")} invalid={!!E.vehicle_type} /></Field>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="الماركة والموديل" error={E.vehicle_model} className="col-span-2 sm:col-span-1"><input className={inputCls} aria-invalid={!!E.vehicle_model} value={f.vehicle_model} onChange={(e) => set("vehicle_model")(e.target.value)} placeholder="مثلاً: إيسوزو NPR" /></Field>
                      <Field label="سنة الصنع" hint="اختياري" className="col-span-2 sm:col-span-1"><input className={inputCls} type="number" inputMode="numeric" min={1970} max={2027} value={f.vehicle_year} onChange={(e) => set("vehicle_year")(e.target.value)} placeholder="2015" /></Field>
                      <Field label="الحمولة بالطن" error={E.capacity_tons}><input className={inputCls} type="number" inputMode="decimal" min={0.1} step={0.1} aria-invalid={!!E.capacity_tons} value={f.capacity_tons} onChange={(e) => set("capacity_tons")(e.target.value)} placeholder="5" /></Field>
                      <Field label="رقم اللوحة" error={E.plate_number}><input className={inputCls} aria-invalid={!!E.plate_number} value={f.plate_number} onChange={(e) => set("plate_number")(e.target.value)} /></Field>
                    </div>
                    <Field label="المركبة مغطاة؟" error={E.cover_type}><Chips items={COVERS} value={f.cover_type} onChange={toggle("cover_type")} invalid={!!E.cover_type} /></Field>
                    <Field label="ملكية المركبة" error={E.ownership}><Chips items={OWNERSHIP} value={f.ownership} onChange={toggle("ownership")} cols={2} invalid={!!E.ownership} /></Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="صورة المركبة" error={E.vehicle_photo}><PhotoPicker label="صورة المركبة" file={photos.vehicle} onChange={(v) => { setPhotos((p) => ({ ...p, vehicle: v })); setErrors((e) => ({ ...e, vehicle_photo: "" })) }} invalid={!!E.vehicle_photo} /></Field>
                      <Field label="صورة الرخصة" error={E.license_photo}><PhotoPicker label="صورة الرخصة" file={photos.license} onChange={(v) => { setPhotos((p) => ({ ...p, license: v })); setErrors((e) => ({ ...e, license_photo: "" })) }} invalid={!!E.license_photo} /></Field>
                    </div>
                  </>)}

                  {step === 2 && (<>
                    <Field label="نطاق العمل" error={E.work_scope}><Chips items={SCOPES} value={f.work_scope} onChange={toggle("work_scope")} invalid={!!E.work_scope} /></Field>
                    <Field label="الخط البتشتغل فيهو عادةً" error={E.route_from || E.route_to}>
                      <div className="flex items-center gap-2">
                        <select className={inputCls} aria-invalid={!!E.route_from} value={f.route_from} onChange={(e) => set("route_from")(e.target.value)}><option value="">من</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
                        <button type="button" onClick={() => setF((s) => ({ ...s, route_from: s.route_to, route_to: s.route_from }))} aria-label="عكس الاتجاه" className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 hover:border-[#002EB0] hover:text-[#002EB0]"><ArrowRightLeft className="size-4" /></button>
                        <select className={inputCls} aria-invalid={!!E.route_to} value={f.route_to} onChange={(e) => set("route_to")(e.target.value)}><option value="">إلى</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
                      </div>
                    </Field>
                    <Field label="خطوط تانية" hint="اختياري"><input className={inputCls} value={f.other_routes} onChange={(e) => set("other_routes")(e.target.value)} placeholder="مثلاً: مدني – كسلا، عطبرة – بورتسودان" /></Field>
                    <Field label="المدن البتقدر تمشي ليها" error={E.cities}><Chips items={CITIES} value={f.cities} onChange={toggleCity} invalid={!!E.cities} /></Field>
                    <Field label="طريقة حساب الأجرة" error={E.pricing_method}><Chips items={PRICING} value={f.pricing_method} onChange={toggle("pricing_method")} invalid={!!E.pricing_method} /></Field>
                    <Field label="السعر التقريبي للرحلة داخل مدينتك" hint="بالجنيه" error={E.approx_price}>
                      <div className="relative">
                        <input className={cn(inputCls, "pe-16")} type="number" inputMode="numeric" min={0} aria-invalid={!!E.approx_price} value={f.approx_price} onChange={(e) => set("approx_price")(e.target.value)} placeholder="0" />
                        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm font-bold text-zinc-400">جنيه</span>
                      </div>
                    </Field>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="الأيام المتاحة" hint="اختياري"><Chips items={AVAILABILITY} value={f.availability} onChange={toggle("availability")} cols={2} /></Field>
                      <Field label="اشتغلت قبل كدا مع شركات؟" hint="اختياري"><Chips items={["نعم", "لا"]} value={f.worked_with_companies} onChange={toggle("worked_with_companies")} cols={2} /></Field>
                    </div>
                    <Field label="ملاحظات" hint="اختياري"><textarea className={cn(inputCls, "h-24 py-3")} value={f.notes} onChange={(e) => set("notes")(e.target.value)} /></Field>
                  </>)}
                </div>

                {fail && <div className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700" aria-live="polite">{fail}</div>}
                {Object.values(errors).some(Boolean) && <div className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700" aria-live="polite">في خانات ناقصة، راجع الحاجات المعلّمة بالأحمر.</div>}

                <div className="mt-7 flex gap-3">
                  {step > 0 && (
                    <button type="button" onClick={() => { setStep(step - 1); setErrors({}) }} disabled={!!sending}
                      className="flex h-14 items-center justify-center gap-1.5 rounded-2xl border border-zinc-200 px-5 font-bold text-zinc-700 transition-colors hover:bg-zinc-50"><ArrowRight className="size-5" /> رجوع</button>
                  )}
                  <button type="submit" disabled={!!sending}
                    className="group flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#002EB0] text-lg font-bold text-white shadow-[0_14px_30px_-12px_#002EB0] transition-colors hover:bg-[#0028a0] active:scale-[.99] disabled:opacity-75">
                    {sending ? <><span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> <span className="text-base">{sending}</span></>
                      : step < 2 ? <>التالي <ArrowLeft className="size-5 transition group-hover:-translate-x-1" /></>
                      : <>أرسل البيانات<Check className="size-5" /></>}
                  </button>
                </div>
                <div className="mt-4 flex items-center justify-center gap-1 text-xs text-zinc-400"><ShieldCheck className="size-3.5" /> بياناتك وصورك ما بتظهر لأي زول برا فريق وصلت</div>
              </form>
            )}
          </div>
        </section>
      </div>

      {!done && (
        <section className="grid gap-3 px-4 pb-12 sm:grid-cols-2 lg:hidden">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="j-reveal flex gap-3 rounded-2xl bg-white p-4 shadow-xs">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#002EB0]/8 text-[#002EB0]"><Icon className="size-5" /></span>
              <div><div className="font-bold">{title}</div><div className="mt-0.5 text-sm leading-6 text-zinc-500">{text}</div></div>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
