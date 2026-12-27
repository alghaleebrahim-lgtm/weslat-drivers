// رص الشحنات جوّه الصندوق: من قدّام (جنب الكابينة) لورا، طبقات من تحت لفوق
export type Item = { id: string; name: string; l: number; w: number; h: number; kg: number; qty: number; color: string } // سم وكيلو
export type Box = { l: number; w: number; h: number; kg: number } // متر وكيلو
export type Placed = { item: Item; x: number; y: number; z: number; l: number; w: number; h: number } // متر، x على الطول من قدّام

export type PackResult = {
  placed: Placed[]; left: { item: Item; n: number }[]
  volUsed: number; volPct: number; kg: number; kgPct: number; front: number; back: number; over: boolean; lengthUsed: number
}

// كل صنف بيتصف في "شرائح" على طول الصندوق؛ داخل الشريحة صفوف على العرض وطبقات على الارتفاع
export function pack(box: Box, items: Item[]): PackResult {
  const units: Item[] = []
  items.forEach((it) => { for (let i = 0; i < it.qty; i++) units.push(it) })
  units.sort((a, b) => b.l * b.w * b.h - a.l * a.w * a.h || b.kg - a.kg)

  const placed: Placed[] = []
  const leftMap = new Map<string, { item: Item; n: number }>()
  let cursor = 0 // بداية الشريحة الحالية على الطول
  let slice: { depth: number; rows: { y: number; width: number; z: number; height: number; x: number }[] } | null = null

  // كل وحدة بنجرّب نلفها عشان تاخد أقل طول
  const orient = (it: Item) => {
    const d = [it.l / 100, it.w / 100, it.h / 100]
    const opts = [[d[0], d[1], d[2]], [d[1], d[0], d[2]]] // ما بنقلب الحاجة على جنبها
    return opts.filter(([, w, h]) => w <= box.w + 1e-9 && h <= box.h + 1e-9).sort((a, b) => a[0] - b[0])
  }

  let kg = 0
  for (const it of units) {
    const os = orient(it)
    let done = false
    for (const [l, w, h] of os) {
      if (kg + it.kg > box.kg * 1.25) break // ما نحمّل أكتر من 125% في الرسم
      // نحاول في الشريحة الحالية
      if (slice && l <= slice.depth + 1e-9) {
        // طبقة فوق صف موجود بنفس العرض
        for (const row of slice.rows) {
          if (w <= row.width + 1e-9 && row.z + row.height + h <= box.h + 1e-9 && Math.abs(row.height - h) < 0.15) {
            placed.push({ item: it, x: cursor, y: row.y, z: row.z + row.height, l, w, h })
            row.z += row.height; row.height = h; done = true; break
          }
        }
        if (!done) {
          const usedW = slice.rows.reduce((s, r) => Math.max(s, r.y + r.width), 0)
          if (usedW + w <= box.w + 1e-9) {
            slice.rows.push({ y: usedW, width: w, z: 0, height: h, x: cursor })
            placed.push({ item: it, x: cursor, y: usedW, z: 0, l, w, h }); done = true
          }
        }
      }
      if (!done) {
        const next = slice ? cursor + slice.depth : 0
        if (next + l <= box.l + 1e-9) {
          cursor = next
          slice = { depth: l, rows: [{ y: 0, width: w, z: 0, height: h, x: cursor }] }
          placed.push({ item: it, x: cursor, y: 0, z: 0, l, w, h }); done = true
        }
      }
      if (done) break
    }
    if (done) kg += it.kg
    else { const e = leftMap.get(it.id) || { item: it, n: 0 }; e.n++; leftMap.set(it.id, e) }
  }

  const volUsed = placed.reduce((s, p) => s + p.l * p.w * p.h, 0)
  const boxVol = box.l * box.w * box.h
  const mid = box.l / 2
  let front = 0, back = 0
  placed.forEach((p) => { const c = p.x + p.l / 2; if (c < mid) front += p.item.kg; else back += p.item.kg })
  const lengthUsed = placed.reduce((s, p) => Math.max(s, p.x + p.l), 0)
  return { placed, left: [...leftMap.values()], volUsed, volPct: boxVol ? (volUsed / boxVol) * 100 : 0, kg, kgPct: box.kg ? (kg / box.kg) * 100 : 0, front, back, over: kg > box.kg, lengthUsed }
}

// مقاسات تقريبية للصندوق من جوّه حسب نوع العربية — الأوبريشن بيعدّلها بعد المعاينة
export const DEFAULT_BOX: Record<string, Omit<Box, "kg">> = {
  "دفار متوسط مقفول": { l: 5.0, w: 2.2, h: 2.2 },
  "بورتر": { l: 3.0, w: 1.7, h: 1.5 },
  "بوكس": { l: 1.8, w: 1.5, h: 0.8 },
  "حافلة مقفولة (هايس)": { l: 3.0, w: 1.6, h: 1.4 },
  "دفار كبير": { l: 7.2, w: 2.4, h: 2.5 },
  "تريلا": { l: 12.0, w: 2.45, h: 2.6 },
  "ثلاجة": { l: 5.0, w: 2.1, h: 2.1 },
  "موتر": { l: 0.5, w: 0.4, h: 0.4 },
}
export const boxFor = (type: string, tons: number): Box => ({ ...(DEFAULT_BOX[type] || { l: 4, w: 2, h: 2 }), kg: Math.round((tons || 1) * 1000) })

export const PRESETS: Omit<Item, "id" | "qty" | "color">[] = [
  { name: "كرتونة صغيرة", l: 40, w: 30, h: 30, kg: 8 },
  { name: "كرتونة كبيرة", l: 60, w: 40, h: 40, kg: 15 },
  { name: "شوال", l: 80, w: 50, h: 25, kg: 50 },
  { name: "طبلية", l: 120, w: 100, h: 110, kg: 400 },
]
export const COLORS = ["#2563eb", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#f97316", "#84cc16"]
