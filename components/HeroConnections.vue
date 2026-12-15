<script setup lang="ts">
/* global HTMLCanvasElement, CanvasRenderingContext2D, ResizeObserver, IntersectionObserver, requestAnimationFrame, cancelAnimationFrame, performance */
/**
 * Fundo animado do hero: "a agenda que conecta".
 * Uma grade de pontos discreta lembra a agenda; clientes (pontos claros) e
 * profissionais (anéis azuis) flutuam devagar. De tempos em tempos um cliente
 * se liga a um profissional por uma curva que se desenha, uma luz percorre o
 * caminho e, ao chegar, um horário da grade é "reservado" (bloco com check).
 * Tudo em baixa opacidade, pausado fora da tela e estático com reduced-motion.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'

type Kind = 'client' | 'pro'
interface Dot { x: number, y: number, vx: number, vy: number, r: number, kind: Kind, phase: number, busy: boolean }
interface Link { a: Dot, b: Dot, bend: number, t0: number, cell: { x: number, y: number } }

const canvas = ref<HTMLCanvasElement | null>(null)

const BLUE = '19, 111, 208' // agenva-blue
const SKY = '84, 183, 234' // agenva-sky
const NAVY = '22, 50, 92' // agenva-navy
const GRID = 56
const NEAR = 150
const SPAWN_MS = 2600
const MAX_LINKS = 3
// linha do tempo de uma conexão (ms)
const DRAW = 1600
const BOOK = 700
const HOLD = 2200
const FADE = 1500
const LIFE = DRAW + BOOK + HOLD + FADE

let ctx: CanvasRenderingContext2D | null = null
let w = 0
let h = 0
let dots: Dot[] = []
let links: Link[] = []
let raf = 0
let last = 0
let nextSpawn = 0
let visible = true
let reduced = false
let resizeObs: ResizeObserver | undefined
let viewObs: IntersectionObserver | undefined

const rand = (a: number, b: number) => a + Math.random() * (b - a)
const ease = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3)

function seed() {
  const count = Math.round(Math.min(Math.max((w * h) / 24000, 14), 42))
  dots = Array.from({ length: count }, (_, i) => {
    const kind: Kind = i % 3 === 0 ? 'pro' : 'client'
    const speed = rand(0.004, 0.012)
    const ang = rand(0, Math.PI * 2)
    return {
      x: rand(0, w),
      y: rand(0, h),
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      r: kind === 'pro' ? rand(3.2, 4.2) : rand(1.6, 2.4),
      kind,
      phase: rand(0, Math.PI * 2),
      busy: false,
    }
  })
  links = []
}

function resize() {
  const el = canvas.value
  if (!el || !ctx) return
  const rect = el.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const changed = Math.abs(rect.width - w) > 40 || Math.abs(rect.height - h) > 40
  w = rect.width
  h = rect.height
  el.width = Math.round(w * dpr)
  el.height = Math.round(h * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (changed || dots.length === 0) seed()
  if (reduced) drawStatic()
}

function spawn(now: number) {
  if (links.length >= MAX_LINKS) return
  const pros = dots.filter(d => d.kind === 'pro' && !d.busy)
  const clients = dots.filter(d => d.kind === 'client' && !d.busy)
  if (!pros.length || !clients.length) return
  const b = pros[Math.floor(Math.random() * pros.length)]!
  const near = clients.filter((c) => {
    const d = Math.hypot(c.x - b.x, c.y - b.y)
    return d > 110 && d < 380
  })
  const pool = near.length ? near : clients
  const a = pool[Math.floor(Math.random() * pool.length)]!
  a.busy = true
  b.busy = true
  // horário reservado: uma célula da grade ao lado do profissional
  const cx = Math.round(b.x / GRID) * GRID + (b.x > w / 2 ? -GRID : 0)
  const cy = Math.round(b.y / GRID) * GRID - GRID / 2
  links.push({ a, b, bend: rand(0.18, 0.32) * (Math.random() < 0.5 ? -1 : 1), t0: now, cell: { x: cx, y: cy } })
}

function ctrl(l: Link) {
  const mx = (l.a.x + l.b.x) / 2
  const my = (l.a.y + l.b.y) / 2
  const dx = l.b.x - l.a.x
  const dy = l.b.y - l.a.y
  return { x: mx - dy * l.bend, y: my + dx * l.bend }
}

function point(l: Link, t: number) {
  const c = ctrl(l)
  const u = 1 - t
  return {
    x: u * u * l.a.x + 2 * u * t * c.x + t * t * l.b.x,
    y: u * u * l.a.y + 2 * u * t * c.y + t * t * l.b.y,
  }
}

function roundRect(x: number, y: number, rw: number, rh: number, r: number) {
  if (!ctx) return
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + rw, y, x + rw, y + rh, r)
  ctx.arcTo(x + rw, y + rh, x, y + rh, r)
  ctx.arcTo(x, y + rh, x, y, r)
  ctx.arcTo(x, y, x + rw, y, r)
  ctx.closePath()
}

function drawGrid() {
  if (!ctx) return
  ctx.fillStyle = `rgba(${NAVY}, 0.07)`
  for (let x = GRID / 2; x < w; x += GRID) {
    for (let y = GRID / 2; y < h; y += GRID) {
      ctx.fillRect(x - 1, y - 1, 2, 2)
    }
  }
}

function drawMesh() {
  if (!ctx) return
  ctx.lineWidth = 1
  for (let i = 0; i < dots.length; i++) {
    for (let j = i + 1; j < dots.length; j++) {
      const p = dots[i]!
      const q = dots[j]!
      const d = Math.hypot(p.x - q.x, p.y - q.y)
      if (d > NEAR) continue
      ctx.strokeStyle = `rgba(${BLUE}, ${(1 - d / NEAR) * 0.09})`
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(q.x, q.y)
      ctx.stroke()
    }
  }
}

function drawDots(now: number) {
  if (!ctx) return
  for (const d of dots) {
    const breathe = 1 + Math.sin(now / 1400 + d.phase) * 0.12
    if (d.kind === 'pro') {
      ctx.strokeStyle = `rgba(${BLUE}, ${d.busy ? 0.55 : 0.32})`
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(d.x, d.y, d.r * breathe, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = `rgba(${BLUE}, ${d.busy ? 0.5 : 0.25})`
      ctx.beginPath()
      ctx.arc(d.x, d.y, 1.4, 0, Math.PI * 2)
      ctx.fill()
    }
    else {
      ctx.fillStyle = `rgba(${SKY}, ${d.busy ? 0.75 : 0.45})`
      ctx.beginPath()
      ctx.arc(d.x, d.y, d.r * breathe, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function drawLink(l: Link, age: number) {
  if (!ctx) return
  const fade = age > LIFE - FADE ? 1 - (age - (LIFE - FADE)) / FADE : 1
  const p = ease(age / DRAW)
  const steps = 32

  // caminho
  ctx.strokeStyle = `rgba(${BLUE}, ${0.32 * fade})`
  ctx.lineWidth = 1.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let i = 0; i <= steps; i++) {
    const pt = point(l, (i / steps) * p)
    if (i === 0) ctx.moveTo(pt.x, pt.y)
    else ctx.lineTo(pt.x, pt.y)
  }
  ctx.stroke()

  // luz que percorre o caminho
  if (age < DRAW + 200) {
    const head = point(l, p)
    const g = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 14)
    g.addColorStop(0, `rgba(${SKY}, 0.55)`)
    g.addColorStop(1, `rgba(${SKY}, 0)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(head.x, head.y, 14, 0, Math.PI * 2)
    ctx.fill()
  }

  // chegada: onda no profissional + horário reservado na grade
  if (age > DRAW) {
    const t = (age - DRAW) / BOOK
    const ring = ease(Math.min(t, 1))
    if (t < 1.6) {
      ctx.strokeStyle = `rgba(${BLUE}, ${0.35 * (1 - Math.min(t / 1.6, 1))})`
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.arc(l.b.x, l.b.y, 6 + ring * 22, 0, Math.PI * 2)
      ctx.stroke()
    }

    const s = ease(t)
    const cw = GRID - 12
    const ch = GRID / 2 - 6
    const x = l.cell.x + 6 + (cw * (1 - s)) / 2
    const y = l.cell.y + 3
    roundRect(x, y, cw * s, ch, 6)
    ctx.fillStyle = `rgba(${BLUE}, ${0.1 * fade})`
    ctx.fill()
    ctx.strokeStyle = `rgba(${BLUE}, ${0.3 * fade})`
    ctx.lineWidth = 1
    ctx.stroke()

    if (s > 0.6) {
      const k = ease((s - 0.6) / 0.4)
      const ox = l.cell.x + 6 + cw / 2 - 5
      const oy = y + ch / 2
      ctx.strokeStyle = `rgba(${BLUE}, ${0.6 * fade * k})`
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(ox, oy)
      ctx.lineTo(ox + 3.5, oy + 3.5)
      ctx.lineTo(ox + 10, oy - 3)
      ctx.stroke()
    }
  }
}

function step(dt: number) {
  for (const d of dots) {
    d.x += d.vx * dt
    d.y += d.vy * dt
    if (d.x < -20) d.x = w + 20
    else if (d.x > w + 20) d.x = -20
    if (d.y < -20) d.y = h + 20
    else if (d.y > h + 20) d.y = -20
  }
}

function render(now: number) {
  if (!ctx) return
  ctx.clearRect(0, 0, w, h)
  drawGrid()
  drawMesh()
  for (const l of links) drawLink(l, now - l.t0)
  drawDots(now)
}

function frame(now: number) {
  raf = requestAnimationFrame(frame)
  const dt = Math.min(now - last, 50)
  last = now
  step(dt)
  if (now >= nextSpawn) {
    spawn(now)
    nextSpawn = now + SPAWN_MS * rand(0.8, 1.2)
  }
  links = links.filter((l) => {
    const alive = now - l.t0 < LIFE
    if (!alive) {
      l.a.busy = false
      l.b.busy = false
    }
    return alive
  })
  render(now)
}

function start() {
  if (raf || reduced || !visible || document.hidden) return
  last = performance.now()
  raf = requestAnimationFrame(frame)
}

function stop() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
}

function drawStatic() {
  // reduced-motion: um quadro parado com duas conexões já concluídas
  links = []
  for (const d of dots) d.busy = false
  const now = 0
  spawn(now)
  spawn(now)
  for (const l of links) l.t0 = now - (DRAW + BOOK + 200)
  render(now)
}

function onVisibility() {
  if (document.hidden) stop()
  else start()
}

onMounted(() => {
  const el = canvas.value
  if (!el) return
  ctx = el.getContext('2d')
  if (!ctx) return
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  resizeObs = new ResizeObserver(resize)
  resizeObs.observe(el)
  resize()
  viewObs = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    if (visible) start()
    else stop()
  })
  viewObs.observe(el)
  document.addEventListener('visibilitychange', onVisibility)
  start()
})

onBeforeUnmount(() => {
  stop()
  resizeObs?.disconnect()
  viewObs?.disconnect()
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<template>
  <canvas
    ref="canvas"
    class="hero-connections pointer-events-none absolute inset-0 size-full"
    aria-hidden="true"
  />
</template>

<style scoped>
/* o centro (onde ficam título e botões) recebe a animação bem mais apagada */
.hero-connections {
  -webkit-mask-image: radial-gradient(ellipse 48% 46% at 50% 48%, rgb(0 0 0 / 0.18), #000 92%);
  mask-image: radial-gradient(ellipse 48% 46% at 50% 48%, rgb(0 0 0 / 0.18), #000 92%);
}
</style>
