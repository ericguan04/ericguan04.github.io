import React, { useEffect, useRef } from 'react'

interface Vec3 {
  x: number
  y: number
  z: number
}

type MotifKind =
  | 'coiled-coil'
  | 'beta-sheet'
  | 'helix-turn-helix'
  | 'ring-fold'
  | 'beta-beta-alpha'
  | 'helix-loop'

interface ProteinMotifSpec {
  kind: MotifKind
  anchorX: number // 0..1 across viewport width
  anchorY: number // 0..1 across document height
  scale: number
  parallax: number
  palette: 'teal' | 'cryo' | 'rt'
  baseRotX: number
  baseRotY: number
  spinSpeed: number // scroll-driven rotation multiplier
}

interface GeneratedMotif {
  strands: Vec3[][] // smooth 3D backbone ribbons
  hbonds: [Vec3, Vec3][] // delicate dashed hydrogen bonds or coordination lines
  nodes: Vec3[] // subtle C-alpha / landmark dots
}

const PALETTES: Record<ProteinMotifSpec['palette'], [number, number, number]> = {
  teal: [27, 94, 87], // #1B5E57
  cryo: [43, 91, 132], // #2B5B84
  rt: [184, 86, 54], // #B85636
}

const MOTIF_SPECS: ProteinMotifSpec[] = [
  {
    kind: 'coiled-coil',
    anchorX: 0.075,
    anchorY: 0.09,
    scale: 88,
    parallax: 0.2,
    palette: 'teal',
    baseRotX: 0.28,
    baseRotY: 0.4,
    spinSpeed: 2.2,
  },
  {
    kind: 'beta-sheet',
    anchorX: 0.875,
    anchorY: 0.145,
    scale: 92,
    parallax: 0.24,
    palette: 'cryo',
    baseRotX: 0.35,
    baseRotY: -0.5,
    spinSpeed: -2.0,
  },
  {
    kind: 'helix-turn-helix',
    anchorX: 0.065,
    anchorY: 0.37,
    scale: 92,
    parallax: 0.24,
    palette: 'rt',
    baseRotX: 0.24,
    baseRotY: 0.8,
    spinSpeed: 2.4,
  },
  {
    kind: 'ring-fold',
    anchorX: 0.875,
    anchorY: 0.55,
    scale: 90,
    parallax: 0.25,
    palette: 'teal',
    baseRotX: 0.52,
    baseRotY: 0.2,
    spinSpeed: -2.1,
  },
  {
    kind: 'beta-beta-alpha',
    anchorX: 0.075,
    anchorY: 0.74,
    scale: 90,
    parallax: 0.22,
    palette: 'cryo',
    baseRotX: 0.3,
    baseRotY: -0.35,
    spinSpeed: 2.3,
  },
  {
    kind: 'helix-loop',
    anchorX: 0.875,
    anchorY: 0.89,
    scale: 88,
    parallax: 0.22,
    palette: 'rt',
    baseRotX: 0.25,
    baseRotY: 0.65,
    spinSpeed: -2.2,
  },
]

function rgba(rgb: [number, number, number], a: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`
}

function rotate3D(p: Vec3, rotY: number, rotX: number): Vec3 {
  const cosY = Math.cos(rotY)
  const sinY = Math.sin(rotY)
  const x1 = p.x * cosY - p.z * sinY
  const z1 = p.x * sinY + p.z * cosY

  const cosX = Math.cos(rotX)
  const sinX = Math.sin(rotX)
  const y2 = p.y * cosX - z1 * sinX
  const z2 = p.y * sinX + z1 * cosX

  return { x: x1, y: y2, z: z2 }
}

function buildHelixPoints(
  count: number,
  turns: number,
  radius: number,
  height: number,
  phaseOffset: number,
  centerOffset: Vec3,
  tiltX = 0,
): Vec3[] {
  const pts: Vec3[] = []
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1)
    const theta = u * turns * Math.PI * 2 + phaseOffset
    const x = Math.cos(theta) * radius + centerOffset.x + (u - 0.5) * tiltX
    const y = (u - 0.5) * height + centerOffset.y
    const z = Math.sin(theta) * radius + centerOffset.z
    pts.push({ x, y, z })
  }
  return pts
}

function generateMotif(kind: MotifKind): GeneratedMotif {
  if (kind === 'coiled-coil') {
    // Two gently supercoiled alpha-helices with delicate inter-turn H-bond struts
    const s1: Vec3[] = []
    const s2: Vec3[] = []
    const hbonds: [Vec3, Vec3][] = []
    const nodes: Vec3[] = []
    const steps = 68

    for (let i = 0; i < steps; i++) {
      const u = i / (steps - 1)
      const y = (u - 0.5) * 2.5
      const superAngle = u * Math.PI * 1.15
      const coilR = 0.42
      const localAngle = u * Math.PI * 2 * 4.2
      const hR = 0.22

      const c1x = Math.cos(superAngle) * coilR
      const c1z = Math.sin(superAngle) * coilR
      const p1: Vec3 = {
        x: c1x + Math.cos(localAngle) * hR,
        y,
        z: c1z + Math.sin(localAngle) * hR,
      }
      const p2: Vec3 = {
        x: -c1x + Math.cos(localAngle + Math.PI) * hR,
        y,
        z: -c1z + Math.sin(localAngle + Math.PI) * hR,
      }
      s1.push(p1)
      s2.push(p2)

      if (i % 10 === 4) {
        hbonds.push([p1, p2])
        nodes.push(p1, p2)
      }
    }
    return { strands: [s1, s2], hbonds, nodes }
  }

  if (kind === 'beta-sheet') {
    // Three graceful antiparallel pleated beta-strands connected by hairpin turns
    const strandPts: Vec3[] = []
    const hbonds: [Vec3, Vec3][] = []
    const nodes: Vec3[] = []
    const colXs = [-0.72, 0, 0.72]
    const rowsPerStrand = 14
    const columns: Vec3[][] = [[], [], []]

    for (let s = 0; s < 3; s++) {
      const dir = s % 2 === 0 ? 1 : -1
      const pts: Vec3[] = []
      for (let i = 0; i < rowsPerStrand; i++) {
        const u = i / (rowsPerStrand - 1)
        const yRaw = (u - 0.5) * 2.05 * dir
        // Subtle beta-sheet twist + pleat
        const twist = (u - 0.5) * 0.42 * (s - 1)
        const pleatZ = Math.sin(u * Math.PI * 5) * 0.14 + twist
        const x = colXs[s] + Math.sin(u * Math.PI) * 0.08 * (s - 1)
        const pt: Vec3 = { x, y: yRaw, z: pleatZ }
        pts.push(pt)
        columns[s].push(pt)
        if (i % 4 === 2) nodes.push(pt)
      }

      // Append strand and smooth hairpin loop into next strand
      strandPts.push(...pts)
      if (s < 2) {
        const endPt = pts[pts.length - 1]
        const nextY = dir > 0 ? 1.025 : -1.025
        for (let k = 1; k <= 5; k++) {
          const t = k / 6
          const arch = Math.sin(t * Math.PI) * 0.32 * dir
          strandPts.push({
            x: endPt.x + (colXs[s + 1] - colXs[s]) * t,
            y: nextY + arch,
            z: endPt.z * (1 - t) + Math.sin(t * Math.PI) * 0.25,
          })
        }
      }
    }

    // Cross-strand H-bonds between adjacent antiparallel beta-strands
    for (let i = 2; i < rowsPerStrand - 2; i += 3) {
      hbonds.push([columns[0][i], columns[1][rowsPerStrand - 1 - i]])
      hbonds.push([columns[1][i], columns[2][rowsPerStrand - 1 - i]])
    }
    return { strands: [strandPts], hbonds, nodes }
  }

  if (kind === 'helix-turn-helix') {
    // Two angled alpha-helices joined by a supple loop
    const h1 = buildHelixPoints(
      36,
      3.2,
      0.28,
      1.65,
      0,
      { x: -0.62, y: 0.12, z: -0.15 },
      0.24,
    )
    const h2Raw = buildHelixPoints(
      36,
      3.2,
      0.28,
      1.65,
      1.2,
      { x: 0.62, y: -0.05, z: 0.18 },
      -0.28,
    ).reverse()

    const turn: Vec3[] = []
    const a = h1[h1.length - 1]
    const b = h2Raw[0]
    for (let k = 1; k <= 9; k++) {
      const t = k / 10
      const arch = Math.sin(t * Math.PI)
      turn.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t + arch * 0.44,
        z: a.z + (b.z - a.z) * t + arch * 0.36,
      })
    }

    const full = [...h1, ...turn, ...h2Raw]
    const hbonds: [Vec3, Vec3][] = []
    const nodes: Vec3[] = []
    for (let i = 3; i < h1.length - 6; i += 6) {
      hbonds.push([h1[i], h1[i + 5]])
      nodes.push(h1[i])
    }
    for (let i = 3; i < h2Raw.length - 6; i += 6) {
      hbonds.push([h2Raw[i], h2Raw[i + 5]])
      nodes.push(h2Raw[i])
    }
    return { strands: [full], hbonds, nodes }
  }

  if (kind === 'ring-fold') {
    // TIM-barrel inspired circular crown of alternating inner beta-ring & outer alpha-helices
    const innerRing: Vec3[] = []
    const outerCrown: Vec3[] = []
    const hbonds: [Vec3, Vec3][] = []
    const nodes: Vec3[] = []
    const segments = 72
    const petals = 6

    for (let i = 0; i <= segments; i++) {
      const u = i / segments
      const ang = u * Math.PI * 2
      const rIn = 0.56 + Math.sin(ang * petals) * 0.06
      const zIn = Math.cos(ang * petals) * 0.24
      const pIn: Vec3 = { x: Math.cos(ang) * rIn, y: Math.sin(ang) * rIn, z: zIn }
      innerRing.push(pIn)

      // Outer helical wave wrapping the barrel circumference
      const rOut = 1.05 + Math.cos(ang * petals * 3) * 0.14
      const zOut = Math.sin(ang * petals * 3) * 0.28
      const pOut: Vec3 = { x: Math.cos(ang) * rOut, y: Math.sin(ang) * rOut, z: zOut }
      outerCrown.push(pOut)

      if (i % 12 === 0 && i < segments) {
        hbonds.push([pIn, pOut])
        nodes.push(pIn, pOut)
      }
    }
    return { strands: [innerRing, outerCrown], hbonds, nodes }
  }

  if (kind === 'beta-beta-alpha') {
    // Classic zinc-finger (beta-beta-alpha) fold with a central coordinated focal site
    const hairpin: Vec3[] = []
    const steps = 28
    for (let i = 0; i < steps; i++) {
      const u = i / (steps - 1)
      const angle = u * Math.PI
      const x = -0.68 + Math.sin(angle) * 0.28 + (u < 0.5 ? -0.18 : 0.18)
      const y = (Math.cos(angle) * 0.95) - 0.05
      const z = Math.sin(u * Math.PI * 4) * 0.15 - 0.22
      hairpin.push({ x, y, z })
    }
    const helix = buildHelixPoints(
      34,
      3.0,
      0.26,
      1.65,
      0.5,
      { x: 0.48, y: 0.05, z: 0.24 },
      -0.12,
    )
    const center: Vec3 = { x: -0.04, y: 0.02, z: 0.04 }
    const hbonds: [Vec3, Vec3][] = [
      [hairpin[6], center],
      [hairpin[21], center],
      [helix[10], center],
      [helix[24], center],
    ]
    const nodes: Vec3[] = [center, hairpin[6], hairpin[21], helix[10], helix[24]]
    return { strands: [hairpin, helix], hbonds, nodes }
  }

  // 'helix-loop': graceful alpha-helix unwinding into a flowing terminal loop
  const h = buildHelixPoints(
    40,
    3.6,
    0.29,
    1.5,
    0.3,
    { x: -0.25, y: -0.35, z: 0 },
    0.18,
  )
  const loop: Vec3[] = []
  const last = h[h.length - 1]
  for (let k = 1; k <= 24; k++) {
    const t = k / 24
    loop.push({
      x: last.x + Math.sin(t * Math.PI * 1.4) * 0.85 + t * 0.45,
      y: last.y + t * 1.05 - Math.sin(t * Math.PI) * 0.22,
      z: last.z + Math.cos(t * Math.PI * 1.6) * 0.55 - 0.2,
    })
  }
  const hbonds: [Vec3, Vec3][] = []
  const nodes: Vec3[] = []
  for (let i = 4; i < h.length - 6; i += 6) {
    hbonds.push([h[i], h[i + 5]])
    nodes.push(h[i])
  }
  nodes.push(loop[10], loop[20])
  return { strands: [[...h, ...loop]], hbonds, nodes }
}

export const AmbientBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const motifsRef = useRef<GeneratedMotif[] | null>(null)

  if (!motifsRef.current) {
    motifsRef.current = MOTIF_SPECS.map((spec) => generateMotif(spec.kind))
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize, { passive: true })

    let targetScrollY = window.scrollY
    let smoothScrollY = window.scrollY
    let targetProgress = 0
    let smoothProgress = 0

    const updateScrollTargets = () => {
      targetScrollY = window.scrollY
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      )
      targetProgress = Math.min(1, Math.max(0, targetScrollY / maxScroll))
    }

    updateScrollTargets()
    window.addEventListener('scroll', updateScrollTargets, { passive: true })

    let animId = 0
    const startTime = performance.now()
    const motifs = motifsRef.current!

    const draw = (now: number) => {
      const elapsed = reducedMotion ? 0 : (now - startTime) * 0.001

      // Silky damped scroll state
      smoothScrollY += (targetScrollY - smoothScrollY) * 0.1
      smoothProgress += (targetProgress - smoothProgress) * 0.1

      ctx.clearRect(0, 0, width, height)

      // 1) Ultra-subtle parallax architectural dot matrix
      const gridSpacing = 36
      const offsetY = -((smoothScrollY * 0.14) % gridSpacing)
      ctx.fillStyle = 'rgba(24, 26, 24, 0.042)'
      for (let gx = (width % gridSpacing) * 0.5; gx < width; gx += gridSpacing) {
        for (let gy = offsetY; gy < height; gy += gridSpacing) {
          ctx.fillRect(gx, gy, 1.1, 1.1)
        }
      }

      // 2) Whisper-soft watercolor wash along outer margins (evolves gently on scroll)
      const washShift = smoothProgress * Math.PI * 2
      const leftGlowY = height * (0.28 + Math.sin(washShift) * 0.16)
      const rightGlowY = height * (0.68 + Math.cos(washShift) * 0.16)

      const gradLeft = ctx.createRadialGradient(
        width * 0.05,
        leftGlowY,
        10,
        width * 0.05,
        leftGlowY,
        Math.max(width * 0.34, 320),
      )
      gradLeft.addColorStop(0, 'rgba(27, 94, 87, 0.05)')
      gradLeft.addColorStop(1, 'rgba(250, 248, 244, 0)')
      ctx.fillStyle = gradLeft
      ctx.fillRect(0, 0, width, height)

      const gradRight = ctx.createRadialGradient(
        width * 0.95,
        rightGlowY,
        10,
        width * 0.95,
        rightGlowY,
        Math.max(width * 0.36, 340),
      )
      const rtMix = Math.sin(smoothProgress * Math.PI)
      const rCol = Math.round(43 + (184 - 43) * rtMix)
      const gCol = Math.round(91 + (86 - 91) * rtMix)
      const bCol = Math.round(132 + (54 - 132) * rtMix)
      gradRight.addColorStop(0, `rgba(${rCol}, ${gCol}, ${bCol}, 0.05)`)
      gradRight.addColorStop(1, 'rgba(250, 248, 244, 0)')
      ctx.fillStyle = gradRight
      ctx.fillRect(0, 0, width, height)

      // 3) Delicate 3D Protein Structural Motifs (rotate smoothly as you scroll)
      const docHeight = Math.max(
        height * 2,
        document.documentElement.scrollHeight,
      )
      const camDist = 4.6

      MOTIF_SPECS.forEach((spec, idx) => {
        const worldY = spec.anchorY * docHeight
        const screenY = worldY - smoothScrollY * (0.62 + spec.parallax)
        if (screenY < -spec.scale * 2.4 || screenY > height + spec.scale * 2.4) {
          return
        }

        const screenX =
          spec.anchorX * width +
          Math.sin(smoothProgress * 3.8 + idx * 1.4) * 16
        const rgb = PALETTES[spec.palette]
        const rotY = spec.baseRotY + smoothProgress * spec.spinSpeed + elapsed * 0.075
        const rotX = spec.baseRotX + Math.sin(smoothProgress * 2.4 + idx) * 0.16

        const proj = (p: Vec3) => {
          const r = rotate3D(p, rotY, rotX)
          const persp = camDist / (camDist - r.z)
          return {
            x: screenX + r.x * spec.scale * persp,
            y: screenY + r.y * spec.scale * persp,
            z: r.z,
            persp,
          }
        }

        const motif = motifs[idx]

        // 3a) Delicate dashed hydrogen bonds / coordination lines
        ctx.save()
        ctx.setLineDash([2.5, 4])
        ctx.lineWidth = 0.8
        motif.hbonds.forEach(([a, b]) => {
          const pa = proj(a)
          const pb = proj(b)
          const depth = (pa.z + pb.z) * 0.5
          const alpha = Math.max(0.04, Math.min(0.16, 0.1 + depth * 0.04))
          ctx.beginPath()
          ctx.moveTo(pa.x, pa.y)
          ctx.lineTo(pb.x, pb.y)
          ctx.strokeStyle = rgba(rgb, alpha)
          ctx.stroke()
        })
        ctx.setLineDash([])
        ctx.restore()

        // 3b) Depth-shaded delicate double-ink ribbon backbone strands
        const segments: {
          x1: number
          y1: number
          x2: number
          y2: number
          z: number
          persp: number
        }[] = []

        motif.strands.forEach((strand) => {
          const projected = strand.map(proj)
          for (let i = 0; i < projected.length - 1; i++) {
            const p1 = projected[i]
            const p2 = projected[i + 1]
            segments.push({
              x1: p1.x,
              y1: p1.y,
              x2: p2.x,
              y2: p2.y,
              z: (p1.z + p2.z) * 0.5,
              persp: (p1.persp + p2.persp) * 0.5,
            })
          }
        })

        segments.sort((a, b) => a.z - b.z)

        ctx.lineCap = 'round'
        segments.forEach((seg) => {
          const alpha = Math.max(0.06, Math.min(0.24, 0.145 + seg.z * 0.085))
          // Subtle archival paper halo for crisp front/back overlap
          ctx.beginPath()
          ctx.moveTo(seg.x1, seg.y1)
          ctx.lineTo(seg.x2, seg.y2)
          ctx.lineWidth = (3.4 + seg.z * 0.5) * seg.persp
          ctx.strokeStyle = 'rgba(250, 248, 244, 0.45)'
          ctx.stroke()

          // Fine structural ink ribbon
          ctx.beginPath()
          ctx.moveTo(seg.x1, seg.y1)
          ctx.lineTo(seg.x2, seg.y2)
          ctx.lineWidth = (1.35 + seg.z * 0.4) * seg.persp
          ctx.strokeStyle = rgba(rgb, alpha)
          ctx.stroke()
        })

        // 3c) Tiny C-alpha / landmark circles
        motif.nodes.forEach((n) => {
          const pn = proj(n)
          const alpha = Math.max(0.08, Math.min(0.28, 0.18 + pn.z * 0.08))
          ctx.beginPath()
          ctx.arc(pn.x, pn.y, 2.0 * pn.persp, 0, Math.PI * 2)
          ctx.fillStyle = '#FAF8F4'
          ctx.fill()
          ctx.lineWidth = 0.9
          ctx.strokeStyle = rgba(rgb, alpha)
          ctx.stroke()
        })
      })

      // 4) Delicate Scroll-Reactive Helical Margin Thread (wide screens >= 1200px)
      if (width >= 1200) {
        const marginX = width - 28
        const topPad = 88
        const botPad = height - 48
        const span = Math.max(100, botPad - topPad)
        const freq = 0.022
        const amp = 11
        const phase = smoothScrollY * 0.0085 + elapsed * 0.22

        for (let strand = 0; strand < 2; strand++) {
          const offset = strand === 0 ? 0 : Math.PI
          ctx.beginPath()
          for (let y = topPad; y <= botPad; y += 6) {
            const x = marginX + Math.sin(y * freq + phase + offset) * amp
            if (y === topPad) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.strokeStyle =
            strand === 0
              ? 'rgba(27, 94, 87, 0.14)'
              : 'rgba(43, 91, 132, 0.1)'
          ctx.lineWidth = strand === 0 ? 1.1 : 0.9
          ctx.stroke()
        }

        ctx.strokeStyle = 'rgba(24, 26, 24, 0.075)'
        ctx.lineWidth = 0.75
        for (let y = topPad + 12; y <= botPad - 12; y += 22) {
          const x1 = marginX + Math.sin(y * freq + phase) * amp
          const x2 = marginX + Math.sin(y * freq + phase + Math.PI) * amp
          ctx.beginPath()
          ctx.moveTo(x1, y)
          ctx.lineTo(x2, y)
          ctx.stroke()
        }

        const markerY = topPad + smoothProgress * span
        const markerX = marginX + Math.sin(markerY * freq + phase) * amp
        ctx.beginPath()
        ctx.arc(markerX, markerY, 5.5, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(27, 94, 87, 0.14)'
        ctx.fill()
        ctx.beginPath()
        ctx.arc(markerX, markerY, 2.7, 0, Math.PI * 2)
        ctx.fillStyle = '#1B5E57'
        ctx.fill()
      }

      if (!reducedMotion) {
        animId = requestAnimationFrame(draw)
      }
    }

    if (reducedMotion) {
      draw(performance.now())
      window.addEventListener('scroll', () => draw(performance.now()), {
        passive: true,
      })
    } else {
      animId = requestAnimationFrame(draw)
    }

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', updateScrollTargets)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  )
}
