import { useEffect, useRef } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import type { Box, Placed } from "./pack"

// شاحنة مبسّطة: كابينة قدّام، شاسيه، عجلات، وصندوق شفاف بالمقاسات الحقيقية
export default function Scene({ box, placed }: { box: Box; placed: Placed[] }) {
  const host = useRef<HTMLDivElement>(null)
  const api = useRef<{ group: THREE.Group; render: () => void } | null>(null)
  const lastDims = useRef("")

  useEffect(() => {
    const el = host.current!
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI / 2.05
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb8c2d6, 1.6))
    const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-6, 10, 8); scene.add(sun)
    const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: 0xeef1f7 }))
    ground.rotation.x = -Math.PI / 2; scene.add(ground)
    const group = new THREE.Group(); scene.add(group)

    const size = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix() }
    size()
    const ro = new ResizeObserver(size); ro.observe(el)
    let raf = 0
    const loop = () => { controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop) }
    loop()
    api.current = { group, render: () => renderer.render(scene, camera) }
    ;(el as HTMLDivElement & { _cam?: { camera: THREE.PerspectiveCamera; controls: OrbitControls } })._cam = { camera, controls }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); el.innerHTML = "" }
  }, [])

  // إعادة بناء الشاحنة والحمولة لما المقاسات أو الشحنات تتغيّر
  useEffect(() => {
    const a = api.current; if (!a) return
    const g = a.group
    g.children.slice().forEach((c) => { g.remove(c); c.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.() }) })
    const deck = 0.9 // ارتفاع أرضية الصندوق من الأرض
    const L = box.l, W = box.w, H = box.h
    const mat = (c: number | string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.1, ...o })
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); g.add(mesh); return mesh }

    // الشاسيه والكابينة (قدّام = x سالب)
    const cabL = Math.max(1.4, Math.min(2.2, L * 0.25)), cabH = Math.max(1.6, Math.min(2.6, H * 1.05))
    add(new THREE.BoxGeometry(L + cabL + 0.3, 0.25, Math.min(W, 2.2) * 0.8), mat(0x1f2937), (L - cabL) / 2 - 0.15, deck - 0.2, 0)
    const cab = add(new THREE.BoxGeometry(cabL, cabH, Math.min(W, 2.4)), mat(0x002eb0, { metalness: 0.3 }), -cabL / 2 - 0.1, deck + cabH / 2 - 0.15, 0)
    cab.castShadow = true
    add(new THREE.BoxGeometry(0.05, cabH * 0.38, Math.min(W, 2.4) * 0.86), mat(0x0b1020, { roughness: 0.2 }), -cabL - 0.1, deck + cabH * 0.62, 0)
    add(new THREE.BoxGeometry(cabL * 0.5, 0.18, Math.min(W, 2.4) * 1.02), mat(0xffba08), -cabL / 2 - 0.1, deck + cabH - 0.05, 0)
    // العجلات
    const wheel = new THREE.CylinderGeometry(0.45, 0.45, 0.3, 28); wheel.rotateX(Math.PI / 2)
    const wx = [-cabL * 0.6, L * 0.62, ...(L > 6 ? [L * 0.62 + 1.05] : []), ...(L > 10 ? [L * 0.62 + 2.1] : [])]
    wx.forEach((x) => [-1, 1].forEach((s) => add(wheel, mat(0x111827), x, 0.45, s * (Math.min(W, 2.4) / 2 - 0.05))))

    // الصندوق: أرضية + جدران شفافة + حواف
    add(new THREE.BoxGeometry(L, 0.06, W), mat(0x94a3b8), L / 2, deck - 0.03, 0)
    const shell = add(new THREE.BoxGeometry(L, H, W), mat(0xdbe4f5, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), L / 2, deck + H / 2, 0)
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(shell.geometry), new THREE.LineBasicMaterial({ color: 0x002eb0 }))
    edges.position.copy(shell.position); g.add(edges)
    // خط نص الطول عشان توزيع الوزن
    const midLine = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(H, W)), new THREE.LineDashedMaterial({ color: 0xf59e0b, dashSize: 0.12, gapSize: 0.08 }))
    midLine.rotation.y = Math.PI / 2; midLine.rotation.z = Math.PI / 2; midLine.position.set(L / 2, deck + H / 2, 0); midLine.computeLineDistances(); g.add(midLine)

    // الشحنات
    placed.forEach((p) => {
      const geo = new THREE.BoxGeometry(p.l * 0.985, p.h * 0.985, p.w * 0.985)
      const m = add(geo, mat(p.item.color), p.x + p.l / 2, deck + p.z + p.h / 2, -W / 2 + p.y + p.w / 2)
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }))
      e.position.copy(m.position); g.add(e)
    })

    // الكاميرا تشوف الشاحنة كلها
    const el = host.current as HTMLDivElement & { _cam?: { camera: THREE.PerspectiveCamera; controls: OrbitControls } }
    const c = el?._cam
    const dims = `${L}|${W}|${H}`
    if (c && lastDims.current !== dims) {
      lastDims.current = dims
      const span = L + cabL
      c.controls.target.set((L - cabL) / 2, deck + H / 2, 0)
      const dist = Math.max(span, 4); c.camera.position.set((L - cabL) / 2 + dist * 0.75, deck + H + dist * 0.55, dist * 1.45)
      c.controls.update()
    }
  }, [box.l, box.w, box.h, placed])

  return <div ref={host} className="h-full w-full touch-none" />
}
