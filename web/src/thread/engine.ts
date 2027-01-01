/**
 * One Thread: a single cord of N points that changes shape as the page scrolls.
 * Each <section data-shape="..."> names the shape it rests in. No dependencies.
 */
type P = [number, number]
type Box = [cx: number, cy: number, scale: number]
interface Shape {
  pts: P[]
  nodes?: P[]
  art?: P[][]
  dashed?: P[][]
  labels?: [number, number, string][]
}

const N = 640
/** Time for the bead to travel the whole thread once. */
const BEAD_LAP_MS = 12000
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => t * t * (3 - 2 * t)
const TAU = Math.PI * 2

function resample(p: P[], soft = 3): P[] {
  const d = [0]
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
  let j = 1
  const out = Array.from({ length: N }, (_, k): P => {
    const t = (k / (N - 1)) * d[d.length - 1]
    while (j < p.length - 1 && d[j] < t) j++
    const f = (t - d[j - 1]) / (d[j] - d[j - 1] || 1)
    return [lerp(p[j - 1][0], p[j][0], f), lerp(p[j - 1][1], p[j][1], f)]
  })
  return out.map((_, i): P => {
    const w = Math.min(soft, i, N - 1 - i)
    let x = 0
    let y = 0
    for (let k = -w; k <= w; k++) {
      x += out[i + k][0]
      y += out[i + k][1]
    }
    return [x / (2 * w + 1), y / (2 * w + 1)]
  })
}

function spline(c: P[]): P[] {
  const p: P[] = []
  for (let i = 0; i < c.length - 1; i++) {
    const a = c[i - 1] || c[i]
    const b = c[i]
    const d = c[i + 1]
    const e = c[i + 2] || d
    for (let t = 0; t < 1; t += 0.08) {
      const f = (k: 0 | 1) =>
        0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t)
      p.push([f(0), f(1)])
    }
  }
  p.push(c[c.length - 1])
  return p
}

const param = (n: number, f: (u: number) => P) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
const ring = (x: number, y: number, r: number, from = 0): P[] =>
  param(32, (u) => [x + r * Math.cos(from + u * TAU), y + r * Math.sin(from + u * TAU)])
const rect = (x: number, y: number, w: number, h: number): P[] => [
  [x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y],
]

/* ---------- shapes ---------- */

const knot = param(900, (u) => {
  const t = u * TAU
  return [0.64 * Math.sin(5 * t + 1) + 0.36 * Math.sin(13 * t), 0.64 * Math.cos(7 * t) + 0.36 * Math.sin(11 * t + 2)]
})

/* three log streams, crossing each other on the way through */
const stream = (row: number, waves: number, phase: number) =>
  param(240, (u): P => {
    const v = row === 1 ? 1 - u : u
    const swell = Math.sin(Math.PI * v)
    return [v * 2 - 1, (row - 1) * 0.5 + 0.4 * swell * Math.sin(v * TAU * waves + phase)]
  })
/* a round turn from the end of one stream into the next */
const turn = (x: number, y: number, dir: 1 | -1) =>
  param(40, (u): P => [x + dir * 0.24 * Math.sin(u * Math.PI), y - 0.25 * Math.cos(u * Math.PI)])

const noise: P[] = [
  ...stream(0, 2, 0.4),
  ...turn(1, -0.25, 1),
  ...stream(1, 1.5, 2.2),
  ...turn(-1, 0.25, -1),
  ...stream(2, 2.5, 4),
]

/* the same lines, counted: ERROR 3, WARN 1, INFO 2 (the sample in the terminal) */
const findings: P[] = [
  [-1.1, -0.95], [-1.1, -0.75], ...rect(-1.1, -0.75, 2.1, 0.34), [-1.1, -0.1], ...rect(-1.1, -0.1, 0.7, 0.34),
  [-1.1, 0.55], ...rect(-1.1, 0.55, 1.4, 0.34), [-1.1, 1.05],
]

const dag: P[] = [
  [-1.1, 0], [-0.55, -0.62], [0.2, -0.62], [0.7, 0], [1.15, 0], [0.7, 0], [0.2, 0.62], [-0.55, 0.62], [-1.1, 0],
  [-0.2, 0], [0.7, 0],
]

/* one small machine in the middle, four jobs around it */
const hubLoop = (x: number, y: number): P[] => [[0, 0], ...ring(x, y, 0.24, Math.atan2(-y, -x)), [0, 0]]
const homelab: P[] = [
  ...rect(-0.34, -0.2, 0.68, 0.4), [0, 0], ...hubLoop(-0.85, -0.72), ...hubLoop(0.85, -0.72), ...hubLoop(0.85, 0.72),
  ...hubLoop(-0.85, 0.72),
]

/* a request: in through the proxy, to the app and API, down to the data */
const stops: P[] = [[-0.9, -0.8], [0.05, -0.45], [0.85, -0.05], [0.05, 0.4], [-0.8, 0.8]]
const request: P[] = [[-1.3, -0.95], ...stops.flatMap(([x, y]) => ring(x, y, 0.17, -2.5)), [-0.2, 0.95], [0.7, 0.9]]

/* sun, panel, controller, and back again. `a` is the sun angle. */
function solar(a: number): Shape {
  const sx = Math.sin(a) * 0.95
  const sy = -Math.cos(a) * 0.95 + 0.2
  const dx = Math.sin(a)
  const dy = -Math.cos(a)
  const at = (along: number, up: number): P => [-dy * along + dx * up, 0.25 + dx * along + dy * up]
  return {
    pts: [
      ...ring(sx, sy, 0.2, a + Math.PI / 2), at(0, 0.12), at(-0.55, 0.06), at(0.55, 0.06), at(0.55, -0.06),
      at(-0.55, -0.06), at(0, -0.06), [0, 0.75], ...rect(-0.22, 0.75, 0.44, 0.3), [0.22, 0.9], [1.15, 0.9], [1.15, sy],
      [sx, sy],
    ],
    dashed: [param(40, (u) => [Math.sin((u - 0.5) * 2.2) * 0.95, -Math.cos((u - 0.5) * 2.2) * 0.95 + 0.2])],
    labels: [[0, 1.22, 'PLC'], [0.82, 1.06, 'feedback'], [-0.82, 0.42, 'panel']],
  }
}

/* what exists, stacked. what does not yet, dashed. */
const forge: P[] = [
  [-1.2, 1], ...rect(-1, 0.55, 2, 0.45), [-1, 0.45], ...rect(-1, 0.05, 0.92, 0.4), [-0.08, 0.05],
  ...rect(0.08, 0.05, 0.92, 0.4), [0.08, 0.05], [0, -0.05], ...rect(-0.6, -0.45, 1.2, 0.4), [1.2, -0.45],
]

const spool: P[] = [
  [-0.95, -0.95], [0.95, -0.95], [0.6, -0.95],
  ...param(500, (u): P => [0.62 * Math.cos(u * TAU * 9 + 0.2), -0.82 + u * 1.64 + 0.1 * Math.sin(u * TAU * 9 + 0.2)]),
  [0.6, 0.95], [0.95, 0.95], [-0.95, 0.95],
]

const hello = spline([
  [0, 2.6], [0.55, 1.9], [1.1, 0.6], [1.12, 0.05], [0.85, 0.15], [0.72, 0.9], [0.68, 2.1], [0.65, 3], [0.85, 2.2],
  [1.35, 1.65], [1.7, 1.85], [1.68, 2.6], [1.85, 3], [2.2, 2.85], [2.65, 2.45], [3.1, 1.95], [3, 1.62], [2.65, 1.72],
  [2.48, 2.25], [2.62, 2.85], [3.05, 3.02], [3.55, 2.7], [4.1, 1.75], [4.55, 0.6], [4.5, 0.05], [4.22, 0.18],
  [4.06, 0.95], [4, 2.2], [4.18, 2.95], [4.6, 2.98], [5.05, 2.55], [5.55, 1.75], [6, 0.6], [5.95, 0.05],
  [5.67, 0.18], [5.51, 0.95], [5.45, 2.2], [5.63, 2.95], [6.05, 2.98], [6.5, 2.6], [6.9, 1.9], [7.35, 1.65],
  [6.98, 1.78], [6.78, 2.35], [6.98, 2.95], [7.45, 2.98], [7.82, 2.5], [7.75, 1.9], [7.4, 1.65], [7.65, 1.98],
  [8.1, 2.08], [8.65, 1.8],
]).map(([x, y]): P => [x - 4.32, y - 1.52])

const SHAPES: Record<string, Shape & { colors: [bg: string, ink: string, cord: string] }> = {
  knot: { pts: resample(knot, 0), colors: ['#fbe9e4', '#221a4a', '#ee4b1f'] },
  noise: { pts: resample(noise, 1), colors: ['#ffedb0', '#221a4a', '#343bd1'] },
  findings: {
    pts: resample(findings, 2),
    colors: ['#ffe7c2', '#221a4a', '#343bd1'],
    labels: [[0.55, -0.58, 'ERROR 3'], [0.0, 0.07, 'WARN 1'], [0.7, 0.72, 'INFO 2']],
  },
  dag: {
    pts: resample(dag),
    colors: ['#e5dcff', '#1d1750', '#ee4b1f'],
    nodes: [[-1.1, 0], [-0.55, -0.62], [0.2, -0.62], [0.7, 0], [1.15, 0], [0.2, 0.62], [-0.55, 0.62], [-0.2, 0]],
    labels: [[-0.55, -0.82, 'schedule'], [0.2, -0.82, 'run'], [0.2, 0.84, 'observe'], [1.15, 0.22, 'ship']],
  },
  homelab: {
    pts: resample(homelab, 2),
    colors: ['#d9efe1', '#10362f', '#1b7a63'],
    labels: [
      [0, -0.34, 'M710q'], [-0.85, -1.1, 'network'], [0.85, -1.1, 'services'], [0.85, 1.12, 'monitoring'],
      [-0.85, 1.12, 'CI'],
    ],
  },
  request: {
    pts: resample(request, 2),
    colors: ['#dcebf7', '#14264d', '#2f5fd0'],
    nodes: stops,
    labels: [
      [-0.9, -1.08, 'Nginx'], [0.05, -0.73, 'React'], [0.85, -0.33, 'Spring API'], [0.05, 0.12, 'Redis (optional)'],
      [-0.8, 0.52, 'PostgreSQL'],
    ],
  },
  solar: { ...solar(0.5), pts: resample(solar(0.5).pts, 2), colors: ['#fff0a8', '#3a2a06', '#e06a00'] },
  forge: {
    pts: resample(forge, 2),
    colors: ['#ffd9c0', '#3a1a10', '#c8341a'],
    dashed: [rect(-0.95, -1, 0.9, 0.38), rect(0.05, -1, 0.9, 0.38)],
    labels: [
      [0, 0.775, 'container'], [-0.54, 0.25, '@Tool'], [0.54, 0.25, '@Agent'], [0, -0.25, 'LlmClient'],
      [-0.5, -0.81, 'agent loop'], [0.5, -0.81, 'prompts'],
    ],
  },
  spool: { pts: resample(spool, 1), colors: ['#f4efe4', '#221a4a', '#343bd1'] },
  hello: { pts: resample(hello, 2), colors: ['#ee4b1f', '#1c0c08', '#fff6e4'] },
}

const mix = (a: string, b: string, t: number) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

/** Below this size the page stops pinning and lets the copy flow under the art. */
export const FLOW_QUERY = '(max-width: 900px), (max-height: 639px)'

export function startThread(root: HTMLElement, cv: HTMLCanvasElement): () => void {
  const g = cv.getContext('2d')
  if (!g) return () => {}
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const flowQuery = window.matchMedia(FLOW_QUERY)
  const secs = [...root.querySelectorAll<HTMLElement>('section[data-shape]')]
  const copies = secs.map((s) => s.querySelector<HTMLElement>('.copy')!)
  const dots = [...root.querySelectorAll<HTMLElement>('.dots a')]
  const shapes = secs.map((s) => SHAPES[s.dataset.shape!])

  let W = 0
  let H = 0
  let marks: P[] = []
  let cur = -1
  let mx = -999
  let my = -999
  let start: number | null = null
  let sunAngle = 0.5
  let raf = 0

  function size() {
    const d = Math.min(window.devicePixelRatio || 1, 2)
    W = cv.clientWidth
    H = cv.clientHeight
    cv.width = W * d
    cv.height = H * d
    g!.setTransform(d, 0, 0, d, 0, 0)
    const vh = window.innerHeight
    marks = secs.map((s) => [s.offsetTop, s.offsetTop + Math.max(0, s.offsetHeight - vh)])
  }

  function box(i: number): Box {
    const name = secs[i].dataset.shape
    const vh = window.innerHeight
    const flow = flowQuery.matches
    let b: Box
    if (name === 'hello') {
      /* fit into whatever room is left between the header and the copy */
      const top = copies[i].offsetTop + (flow ? marks[i][0] - window.scrollY : 0)
      const k = Math.min(W * 0.9, 1100) / 8.8
      const room = Math.max(90, Math.min(top - (flow ? marks[i][0] - window.scrollY : 0), vh) - 90)
      return [W / 2, top - 20 - room / 2, Math.min(k, room / 3.2)]
    } else if (flow) {
      b = [W / 2, vh * 0.27, Math.min(W * 0.33, vh * 0.15)]
    } else {
      const side = secs[i].dataset.side
      const cx = side === 'right' ? 0.25 : side === 'wide' ? 0.79 : 0.74
      const scale = side === 'wide' ? Math.min(W * 0.14, vh * 0.27) : Math.min(W * 0.17, vh * 0.3)
      b = [W * cx, vh * 0.53, scale]
    }
    /* without pinning, each shape scrolls with its own section */
    if (flow) b[1] += marks[i][0] - window.scrollY
    return b
  }

  /** 2.5 means halfway between scene 2 and 3. */
  function where(y: number) {
    for (let i = 0; i < marks.length; i++) {
      const b = marks[i][1]
      if (y <= b + 1 || i === marks.length - 1) return i
      const next = marks[i + 1][0]
      if (y < next) return i + (y - b) / Math.max(1, next - b)
    }
    return 0
  }

  function frame(now: number) {
    start ??= now
    const rm = reduce.matches
    const goal = where(window.scrollY)
    cur = rm ? Math.round(goal) : cur < 0 ? goal : lerp(cur, goal, 0.11)
    if (Math.abs(goal - cur) < 0.001) cur = goal
    const i = Math.min(secs.length - 2, Math.floor(cur))
    const t = cur - i
    let A = shapes[i]
    let B = shapes[i + 1]

    /* the panel follows the sun, and the sun follows your pointer */
    const sunScene = A === SHAPES.solar || B === SHAPES.solar
    if (sunScene && !rm) {
      const target = mx > -999 ? (mx / W - 0.5) * 2 : Math.sin(now / 2600) * 0.8
      sunAngle = lerp(sunAngle, Math.max(-1, Math.min(1, target)), 0.05)
      const s = solar(sunAngle)
      const live = { ...SHAPES.solar, ...s, pts: resample(s.pts, 2) }
      if (A === SHAPES.solar) A = live
      else B = live
    }

    const ba = box(i)
    const bb = box(i + 1)
    const col = A.colors.map((c, k) => mix(c, B.colors[k], smooth(t)))
    root.style.setProperty('--bg', col[0])
    root.style.setProperty('--ink', col[1])
    /* anything the browser shows past the page edges matches the scene */
    document.documentElement.style.backgroundColor = col[0]
    g!.clearRect(0, 0, W, H)
    g!.lineCap = g!.lineJoin = 'round'
    const born = rm ? 1 : smooth(clamp((now - start) / 2200))
    const time = rm ? 0 : now
    const at = (b: Box, p: P): P => [b[0] + p[0] * b[2], b[1] + p[1] * b[2]]

    const pts = A.pts.map((p, k): P => {
      const f = smooth(clamp(t * 1.4 - (k / N) * 0.4))
      const a = at(ba, p)
      const b = at(bb, B.pts[k])
      const loose = rm ? 0 : Math.sin(Math.PI * f)
      let x = lerp(a[0], b[0], f) + Math.sin(k / 31 + time / 600) * loose * 22
      let y = lerp(a[1], b[1], f) + Math.cos(k / 27 + time / 700) * loose * 22
      if (!rm) {
        const breathe = cur < 1 ? (1 - cur) * 4 : 0.5
        x += Math.sin(time / 900 + k / 19) * breathe
        y += Math.cos(time / 1100 + k / 23) * breathe
        const dx = x - mx
        const dy = y - my
        const d = Math.hypot(dx, dy)
        if (d < 80 && d > 0) {
          const q = ((80 - d) / d) * 0.3
          x += dx * q
          y += dy * q
        }
      }
      return [x, y]
    })

    const wide = flowQuery.matches ? 4.5 : 7
    const path = (q: P[], dy = 0) => {
      g!.beginPath()
      q.forEach(([x, y], k) => (k ? g!.lineTo(x, y + dy) : g!.moveTo(x, y + dy)))
    }
    const n = Math.max(2, Math.floor(N * born))
    const cord = pts.slice(0, n)
    g!.globalAlpha = 0.13
    g!.strokeStyle = col[1]
    g!.lineWidth = wide
    path(cord, wide * 1.6)
    g!.stroke()
    g!.globalAlpha = 1
    g!.strokeStyle = col[2]
    path(cord)
    g!.stroke()

    /* nodes and labels appear only while a shape is at rest */
    const detail = (s: Shape, b: Box, o: number) => {
      if (o <= 0) return
      g!.globalAlpha = o * born
      g!.strokeStyle = col[1]
      g!.lineWidth = 1.5
      s.art?.forEach((l) => {
        path(l.map((p) => at(b, p)))
        g!.stroke()
      })
      g!.setLineDash([5, 7])
      s.dashed?.forEach((l) => {
        path(l.map((p) => at(b, p)))
        g!.stroke()
      })
      g!.setLineDash([])
      g!.lineWidth = wide * 0.4
      s.nodes?.forEach((p) => {
        const [x, y] = at(b, p)
        g!.beginPath()
        g!.arc(x, y, wide * 1.2, 0, TAU)
        g!.fillStyle = col[0]
        g!.fill()
        g!.stroke()
      })
      g!.font = `800 ${flowQuery.matches ? 12 : 14}px 'Bricolage Grotesque Variable', system-ui, sans-serif`
      g!.textAlign = 'center'
      g!.textBaseline = 'middle'
      s.labels?.forEach(([x, y, text]) => {
        const [px, py] = at(b, [x, y])
        g!.lineWidth = 6
        g!.strokeStyle = col[0]
        g!.strokeText(text, px, py)
        g!.fillStyle = col[1]
        g!.fillText(text, px, py)
      })
    }
    detail(A, ba, clamp(1 - t * 4))
    detail(B, bb, clamp(t * 4 - 3))
    g!.globalAlpha = 1

    if (!rm) {
      const bead = pts[Math.floor(((now / BEAD_LAP_MS) % 1) * (n - 1))]
      g!.beginPath()
      g!.arc(bead[0], bead[1], wide * 1.1, 0, TAU)
      g!.fillStyle = col[1]
      g!.fill()
    }

    const flow = flowQuery.matches
    copies.forEach((c, k) => {
      const still = rm || flow
      c.style.opacity = still ? '1' : String(clamp(1.3 - Math.abs(goal - k) * 2.8))
      c.style.transform = still ? '' : `translateY(${(k - goal) * 40}px)`
      /* invisible copy must not swallow clicks */
      c.style.pointerEvents = c.style.opacity === '0' ? 'none' : ''
    })
    dots.forEach((d, k) => d.classList.toggle('on', k === Math.round(goal)))
    raf = requestAnimationFrame(frame)
  }

  const move = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      mx = e.clientX
      my = e.clientY
    }
  }
  /* keyboard users: bring a focused scene into view */
  const focus = (e: FocusEvent) => {
    const c = (e.target as HTMLElement).closest<HTMLElement>('.copy')
    if (c && c.style.opacity === '0') c.closest('section')?.scrollIntoView()
  }
  const ro = new ResizeObserver(size)
  ro.observe(root)
  window.addEventListener('resize', size)
  window.addEventListener('pointermove', move)
  root.addEventListener('focusin', focus)
  const page = document.documentElement.style
  page.overscrollBehaviorY = 'none'
  size()
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    page.overscrollBehaviorY = page.backgroundColor = ''
    ro.disconnect()
    window.removeEventListener('resize', size)
    window.removeEventListener('pointermove', move)
    root.removeEventListener('focusin', focus)
  }
}
