/*
 * The rose field. A letter is drawn to an off-screen canvas, white roses are packed inside its strokes
 * (two abreast, the way the shop does it), and coloured roses fill everything else.
 */
export type RoseColor = 'pink' | 'red' | 'white'

const SHADES: Record<RoseColor, string[]> = {
  // outer petals to heart
  pink: ['#9E1766', '#C93188', '#DA4C9C', '#B9227A', '#E873B3', '#8A1258'],
  red: ['#8A0F1C', '#C01B29', '#D22835', '#A21420', '#E4545C', '#6E0914'],
  white: ['#E9DFC8', '#FFFDF7', '#F7F0E0', '#FFFFFF', '#EADFC6', '#CDBD98'],
}
const EDGE: Record<RoseColor, string> = { pink: '#7A0E4D', red: '#5E0710', white: '#C6B68F' }

function rng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const VARIANTS = 9
/** Real spray roses are never one pink: each variant is a little lighter or deeper. */
const TONE = [0, -0.16, 0.12, 0.02, -0.08, 0.2, -0.24, 0.07, -0.02]
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16)
  const to = k > 0 ? 255 : 0
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * Math.abs(k)))
  return `rgb(${c})`
}
const SPRITE = 128
const cache = new Map<string, HTMLCanvasElement>()

/** One rose head seen from above: rings of cupped petals closing on a small spiral. */
function sprite(color: RoseColor, variant: number) {
  const key = color + variant
  const hit = cache.get(key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = c.height = SPRITE
  const g = c.getContext('2d')!
  const r = rng(variant * 97 + 11)
  const tone = color === 'white' ? 0 : TONE[variant]
  const S = SHADES[color].map((h) => shade(h, tone))
  const R = SPRITE * 0.44
  g.translate(SPRITE / 2, SPRITE / 2)
  // contact shadow on the leaves below
  g.fillStyle = color === 'white' ? 'rgba(96,58,40,.34)' : 'rgba(24,2,14,.5)'
  g.beginPath()
  g.arc(2, 5, R * 1.02, 0, 7)
  g.fill()
  const rings: [number, number, number][] = [
    [6, 0.56, 0.5],
    [5, 0.44, 0.44],
    [5, 0.3, 0.36],
    [4, 0.18, 0.27],
    [3, 0.08, 0.18],
  ]
  let turn = r() * 6
  rings.forEach(([n, dist, size], ring) => {
    turn += 0.7
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2 + (r() - 0.5) * 0.25
      const x = Math.cos(a) * R * dist
      const y = Math.sin(a) * R * dist
      const pr = R * size * (0.94 + r() * 0.12)
      g.save()
      g.translate(x, y)
      g.rotate(a)
      const f = g.createRadialGradient(-pr * 0.5, 0, pr * 0.15, 0, 0, pr)
      f.addColorStop(0, S[ring === 4 ? 5 : ring % 2 ? 3 : 0])
      f.addColorStop(0.62, S[1 + (ring % 2)])
      f.addColorStop(1, S[4 - (ring % 2)])
      g.fillStyle = f
      g.beginPath()
      g.ellipse(0, 0, pr * 0.86, pr * 1.08, 0, 0, 7)
      g.fill()
      g.strokeStyle = EDGE[color]
      g.globalAlpha = 0.55
      g.lineWidth = SPRITE * 0.012
      g.beginPath()
      g.ellipse(0, 0, pr * 0.86, pr * 1.08, 0, -1.9, 1.9)
      g.stroke()
      g.restore()
    }
  })
  g.strokeStyle = EDGE[color]
  g.lineWidth = SPRITE * 0.02
  g.lineCap = 'round'
  g.beginPath()
  for (let t = 0; t < 9; t += 0.3) {
    const q = (t / 9) * R * 0.17
    g.lineTo(Math.cos(t + turn) * q, Math.sin(t + turn) * q)
  }
  g.stroke()
  cache.set(key, c)
  return c
}

type Rose = {
  x: number
  y: number
  size: number
  rot: number
  v: number
  color: RoseColor
  next: RoseColor
  from: number
  to: number
  t0: number
  dur: number
  /** colour change in progress */
  swap: number
  near: number
}

export type Rect = { x: number; y: number; w: number; h: number }
type Options = {
  /** Where the letter goes, in canvas pixels. */
  slot: () => Rect
  /** Keep only roses inside this shape (used for the heap in the footer box). */
  inside?: (x: number, y: number, w: number, h: number) => boolean
  interactive?: boolean
}

const FONT = '"Commissioner Variable"'
const backOut = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2

export function roseField(canvas: HTMLCanvasElement, opt: Options) {
  const g = canvas.getContext('2d')!
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let W = 0
  let H = 0
  let dpr = 1
  let field: Rose[] = []
  let letterRoses: Rose[] = []
  let dying: Rose[] = []
  let letter = ''
  let color: 'pink' | 'red' = 'pink'
  let raf = 0
  let bg: HTMLCanvasElement | null = null
  let pointer: { x: number; y: number } | null = null
  let dead = false

  const make = (x: number, y: number, size: number, c: RoseColor, r: () => number): Rose => ({
    x, y, size, rot: r() * 6.28, v: Math.floor(r() * VARIANTS), color: c, next: c, from: 0, to: 1, t0: 0, dur: 1, swap: -1, near: 0,
  })

  const scaleOf = (o: Rose, now: number) => {
    const t = Math.min(1, Math.max(0, (now - o.t0) / o.dur))
    return o.to > o.from ? o.from + (o.to - o.from) * backOut(t) : o.from + (o.to - o.from) * t * t
  }

  const aim = (o: Rose, to: number, now: number, delay: number, dur: number) => {
    o.from = scaleOf(o, now)
    o.to = to
    o.t0 = now + (still.matches ? -dur : delay)
    o.dur = dur
  }

  /** Packs points inside the glyph: hex start, then push apart while staying off the edges. */
  function pack(text: string): { pts: [number, number][]; d: number; hit: (x: number, y: number) => boolean } {
    const slot = opt.slot()
    const m = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    // Sh and Ch need air between the two signs, or the roses run together
    const air = text.length > 1 && text[1] === 'h' ? 0.07 : 0
    m.font = `620 200px ${FONT}`
    m.letterSpacing = `${200 * air}px`
    const b = m.measureText(text)
    const gw = b.actualBoundingBoxLeft + b.actualBoundingBoxRight
    const gh = b.actualBoundingBoxAscent + b.actualBoundingBoxDescent
    const k = Math.min(slot.w / gw, slot.h / gh)
    const em = 200 * k
    const w = Math.ceil(gw * k) + 4
    const h = Math.ceil(gh * k) + 4
    m.canvas.width = w
    m.canvas.height = h
    m.font = `620 ${em}px ${FONT}`
    m.letterSpacing = `${em * air}px`
    m.fillText(text, b.actualBoundingBoxLeft * k + 2, b.actualBoundingBoxAscent * k + 2)
    const px = m.getImageData(0, 0, w, h).data
    // distance to the nearest edge, two chamfer passes
    const D = new Float32Array(w * h)
    for (let i = 0; i < D.length; i++) D[i] = px[i * 4 + 3] > 127 ? 1e4 : 0
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : D[y * w + x])
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) if (D[y * w + x]) D[y * w + x] = Math.min(D[y * w + x], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.41, at(x + 1, y - 1) + 1.41)
    for (let y = h - 1; y >= 0; y--)
      for (let x = w - 1; x >= 0; x--) if (D[y * w + x]) D[y * w + x] = Math.min(D[y * w + x], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.41, at(x - 1, y + 1) + 1.41)
    const dist = (x: number, y: number) => at(Math.round(x), Math.round(y))
    const d = Math.max(11, em * 0.074)
    const wall = d * 0.4
    const r = rng(text.charCodeAt(0) * 7 + text.length)
    const pts: [number, number][] = []
    for (let row = 0, y = wall; y < h; y += d * 0.84, row++)
      for (let x = wall + (row % 2) * d * 0.5; x < w; x += d) if (dist(x, y) >= wall * 0.72) pts.push([x + (r() - 0.5) * 2, y + (r() - 0.5) * 2])
    for (let it = 0; it < 70; it++) {
      for (let i = 0; i < pts.length; i++) {
        let fx = 0
        let fy = 0
        for (let j = 0; j < pts.length; j++) {
          if (i === j) continue
          const dx = pts[i][0] - pts[j][0]
          const dy = pts[i][1] - pts[j][1]
          const q = Math.hypot(dx, dy) || 0.01
          if (q < d * 1.12) {
            const f = ((d * 1.12 - q) / q) * 0.28
            fx += dx * f
            fy += dy * f
          }
        }
        let x = pts[i][0] + fx
        let y = pts[i][1] + fy
        for (let s = 0; s < 6 && dist(x, y) < wall; s++) {
          const gx = dist(x + 2, y) - dist(x - 2, y)
          const gy = dist(x, y + 2) - dist(x, y - 2)
          const q = Math.hypot(gx, gy)
          if (!q) break
          x += (gx / q) * 1.2
          y += (gy / q) * 1.2
        }
        if (dist(x, y) > 0) pts[i] = [x, y]
      }
    }
    // plug any hole the packing left behind
    for (let y = wall; y < h; y += d / 4)
      for (let x = wall; x < w; x += d / 4)
        if (dist(x, y) >= wall && pts.every((q) => Math.hypot(q[0] - x, q[1] - y) > d * 0.86)) pts.push([x, y])
    const ox = slot.x + (slot.w - w) / 2
    const oy = slot.y + (slot.h - h) / 2
    return {
      d,
      pts: pts.map(([x, y]) => [x + ox, y + oy]),
      hit: (x, y) => pts.some((q) => Math.hypot(q[0] + ox - x, q[1] + oy - y) < d * 0.62),
    }
  }

  function plant(now: number, first: boolean) {
    const { x: sx, y: sy, w: sw, h: sh } = opt.slot()
    const cx = sx + sw / 2
    const cy = sy + sh / 2
    if (!letter) return
    const { pts, d, hit } = pack(letter)
    const r = rng(letter.charCodeAt(0))
    if (!first) {
      dying = letterRoses
      dying.forEach((o) => aim(o, 0, now, 0, 190))
    }
    const base = first ? 480 : 120
    letterRoses = pts.map(([x, y]) => {
      const o = make(x, y, d * (1.44 + r() * 0.2), 'white', r)
      aim(o, 1, now, base + ((y - sy) / sh) * 420 + r() * 120, 520)
      return o
    })
    for (const o of field) {
      const to = hit(o.x, o.y) ? 0 : 1
      if (first) aim(o, to, now, Math.hypot(o.x - cx, o.y - cy) * 0.7 + r() * 90, 520)
      else if (o.to !== to) aim(o, to, now, to ? 150 + r() * 150 : 0, to ? 420 : 160)
    }
  }

  function ground() {
    bg = document.createElement('canvas')
    bg.width = W * dpr
    bg.height = H * dpr
    const b = bg.getContext('2d')!
    b.scale(dpr, dpr)
    const r = rng(5)
    if (!opt.inside) {
      b.fillStyle = '#083A20'
      b.fillRect(0, 0, W, H)
    }
    const greens = ['#0F6236', '#0B4B29', '#1C7A47', '#083A20']
    const leaf = (x: number, y: number, a: number, s: number) => {
      b.save()
      b.translate(x, y)
      b.rotate(a)
      b.fillStyle = greens[Math.floor(r() * 4)]
      b.beginPath()
      b.moveTo(0, 0)
      b.quadraticCurveTo(s * 0.5, -s * 0.42, s, 0)
      b.quadraticCurveTo(s * 0.5, s * 0.42, 0, 0)
      b.fill()
      b.strokeStyle = 'rgba(255,255,255,.14)'
      b.beginPath()
      b.moveTo(0, 0)
      b.lineTo(s * 0.9, 0)
      b.stroke()
      b.restore()
    }
    if (opt.inside) {
      // a collar of leaves around the heap
      for (const o of field) {
        const a = Math.atan2(o.y - H, o.x - W / 2)
        if (!opt.inside(o.x + Math.cos(a) * o.size, o.y + Math.sin(a) * o.size, W, H))
          for (let i = 0; i < 3; i++) leaf(o.x, o.y, a + (r() - 0.5) * 1.5, o.size * (1 + r() * 0.5))
      }
    } else for (let i = 0; i < (W * H) / 900; i++) leaf(r() * W, r() * H, r() * 6.3, 22 + r() * 20)
  }

  function layout() {
    const box = canvas.getBoundingClientRect()
    if (!box.width || !box.height) return
    W = box.width
    H = box.height
    dpr = Math.min(2, devicePixelRatio || 1)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    const p = opt.inside ? Math.max(20, W / 24) : W < 700 ? 27 : 42
    const r = rng(42)
    field = []
    for (let row = -1, y = -p / 2; y < H + p; y += p * 0.83, row++)
      for (let x = -p / 2 + (row % 2 ? p / 2 : 0); x < W + p; x += p) {
        const jx = x + (r() - 0.5) * p * 0.34
        const jy = y + (r() - 0.5) * p * 0.34
        const s = p * (1.2 + r() * 0.52)
        if (!opt.inside || opt.inside(jx, jy, W, H)) field.push(make(jx, jy, s, color, r))
      }
    // draw order: bigger roses sit on top of smaller ones
    field.sort((a, b) => a.size - b.size)
    ground()
  }

  function draw(o: Rose, now: number) {
    let s = scaleOf(o, now)
    let c = o.color
    let busy = now < o.t0 + o.dur
    if (o.swap >= 0) {
      const t = (now - o.swap) / 420
      if (t >= 1) {
        o.color = c = o.next
        o.swap = -1
      } else {
        busy = true
        if (t > 0) {
          if (t > 0.5) c = o.next
          s *= Math.abs(Math.cos(t * Math.PI)) * 0.85 + 0.15
        }
      }
    }
    if (pointer || o.near > 0.002) {
      const q = pointer ? Math.max(0, 1 - Math.hypot(o.x - pointer.x, o.y - pointer.y) / 110) : 0
      o.near += (q - o.near) * 0.16
      if (Math.abs(q - o.near) > 0.004) busy = true
      s *= 1 + o.near * 0.26
    }
    if (s > 0.02) {
      const z = o.size * s
      const cos = Math.cos(o.rot + (1 - s) * 1.4 + o.near * 0.5) * dpr
      const sin = Math.sin(o.rot + (1 - s) * 1.4 + o.near * 0.5) * dpr
      g.setTransform(cos, sin, -sin, cos, o.x * dpr, o.y * dpr)
      g.drawImage(sprite(c, o.v), -z / 2, -z / 2, z, z)
    }
    return busy
  }

  function frame() {
    raf = 0
    if (dead || !W) return
    const now = performance.now()
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, canvas.width, canvas.height)
    if (bg) g.drawImage(bg, 0, 0)
    let busy = false
    for (const o of field) busy = draw(o, now) || busy
    dying = dying.filter((o) => now < o.t0 + o.dur)
    for (const o of dying) busy = draw(o, now) || busy
    for (const o of letterRoses) busy = draw(o, now) || busy
    if (busy || pointer) wake()
  }
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(frame)
  }

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || still.matches) return
    const b = canvas.getBoundingClientRect()
    pointer = { x: e.clientX - b.left, y: e.clientY - b.top }
    wake()
  }
  const onLeave = () => {
    pointer = null
    wake()
  }
  const host = canvas.parentElement!
  if (opt.interactive) {
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', onLeave)
  }

  let started = false
  const ro = new ResizeObserver(() => {
    const b = canvas.getBoundingClientRect()
    if (started && Math.abs(b.width - W) < 1 && Math.abs(b.height - H) < 1) return
    if (!started) return
    layout()
    const now = performance.now() - 5000
    plant(now, true)
    wake()
  })
  ro.observe(canvas)

  return {
    async start(l: string, c: 'pink' | 'red', instant = false) {
      letter = l
      color = c
      try {
        await document.fonts.load(`620 100px ${FONT}`, l)
      } catch {
        /* the fallback face still gives a readable letter */
      }
      if (dead) return
      layout()
      started = true
      plant(performance.now() - (instant ? 5000 : 0), true)
      wake()
    },
    async setLetter(l: string) {
      if (!started || l === letter) {
        letter = l
        return
      }
      letter = l
      try {
        await document.fonts.load(`620 100px ${FONT}`, l)
      } catch {
        /* see above */
      }
      if (dead || letter !== l) return
      plant(performance.now(), false)
      wake()
    },
    setColor(c: 'pink' | 'red') {
      if (c === color) return
      color = c
      const s = opt.slot()
      const now = performance.now()
      for (const o of field) {
        o.next = c
        if (still.matches) o.color = c
        else o.swap = now + Math.hypot(o.x - s.x - s.w / 2, o.y - s.y - s.h / 2) * 0.6
      }
      wake()
    },
    destroy() {
      dead = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
    },
  }
}
