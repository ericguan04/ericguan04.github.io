import React, { useEffect, useRef, useState } from 'react'

interface Vec3 {
  x: number
  y: number
  z: number
}

interface Residue {
  base: Vec3
  flexibility: number // 0.15 (core) -> 1.0 (flexible loop / active-site hinge)
  phase: number
  normal: Vec3
  hasSideChain: boolean
  rotamerBaseAngle: number
  rotamerLen: number
}

// Sculptural, biophysically inspired 2-helix + flexible functional loop motif
function createProteinMotif(): Residue[] {
  const residues: Residue[] = []
  const total = 44

  for (let i = 0; i < total; i++) {
    const u = i / (total - 1)
    let x = 0
    let y = 0
    let z = 0
    let flexibility = 0.25

    if (i < 16) {
      // Alpha-helix 1 (left, gently tilted)
      const t = i / 15
      const angle = i * 1.68
      const r = 0.22
      x = -0.98 + t * 0.48 + Math.cos(angle) * r
      y = 0.88 - t * 1.28 + Math.sin(angle) * 0.06
      z = -0.28 + t * 0.36 + Math.sin(angle) * r
      flexibility = 0.2 + 0.18 * Math.sin(t * Math.PI)
    } else if (i < 28) {
      // Flexible functional loop / active-site hinge
      const t = (i - 15) / 13
      const arch = Math.sin(t * Math.PI)
      x = -0.5 + t * 1.04 + Math.sin(t * Math.PI * 2) * 0.12
      y = -0.42 - arch * 0.36 + Math.cos(t * Math.PI * 1.5) * 0.08
      z = 0.08 + arch * 0.56 + Math.sin(t * Math.PI * 2.5) * 0.08
      flexibility = 0.55 + 0.45 * arch
    } else {
      // Alpha-helix 2 (right, packed antiparallel at an editorial angle)
      const t = (i - 27) / (total - 28)
      const angle = i * 1.68 + 0.9
      const r = 0.22
      x = 0.56 + t * 0.42 + Math.cos(angle) * r
      y = -0.38 + t * 1.32 + Math.sin(angle) * 0.06
      z = 0.16 - t * 0.44 + Math.sin(angle) * r
      flexibility = 0.24 + 0.26 * Math.sin(t * Math.PI)
    }

    const base: Vec3 = { x, y: y - 0.04, z }

    const nLen = Math.hypot(x, y, z) || 1
    const normal: Vec3 = {
      x: (x / nLen) * 0.65 + Math.cos(i * 2.1) * 0.52,
      y: (y / nLen) * 0.45 + Math.sin(i * 1.7) * 0.52,
      z: (z / nLen) * 0.65 + Math.cos(i * 1.3 + 1.1) * 0.52,
    }
    const nl = Math.hypot(normal.x, normal.y, normal.z) || 1
    normal.x /= nl
    normal.y /= nl
    normal.z /= nl

    const keySideChains = new Set([4, 10, 17, 21, 24, 31, 36, 40])

    residues.push({
      base,
      flexibility,
      phase: i * 0.54 + u * 2.0,
      normal,
      hasSideChain: keySideChains.has(i),
      rotamerBaseAngle: (i * 1.41) % (Math.PI * 2),
      rotamerLen: 0.25 + (i % 3) * 0.045,
    })
  }

  return residues
}

// Distal allosteric coupling pathways (RINFAIRE-inspired)
const ALLOSTERIC_PAIRS: [number, number][] = [
  [10, 21],
  [17, 31],
  [21, 36],
  [4, 24],
  [24, 40],
]

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function lerpColor(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number,
  alpha = 1,
): string {
  const r = Math.round(lerp(c1[0], c2[0], t))
  const g = Math.round(lerp(c1[1], c2[1], t))
  const b = Math.round(lerp(c1[2], c2[2], t))
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function rotatePoint(p: Vec3, rotY: number, rotX: number): Vec3 {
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

function project(
  p: Vec3,
  width: number,
  height: number,
  scale: number,
): { x: number; y: number; depth: number; perspective: number } {
  const cameraDist = 4.9
  const perspective = cameraDist / (cameraDist - p.z)
  return {
    x: width * 0.5 + p.x * scale * perspective,
    y: height * 0.455 - p.y * scale * perspective,
    depth: p.z,
    perspective,
  }
}

// Supersample a 3D backbone with Catmull-Rom interpolation for silky ribbon curves
function sampleCatmullRom3D(
  points: Vec3[],
  flexibilities: number[],
  subdivisions = 5,
): { p: Vec3; flex: number }[] {
  const out: { p: Vec3; flex: number }[] = []
  const n = points.length
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(n - 1, i + 2)]
    const f1 = flexibilities[i]
    const f2 = flexibilities[i + 1]

    for (let s = 0; s < subdivisions; s++) {
      const t = s / subdivisions
      const t2 = t * t
      const t3 = t2 * t
      const evalAxis = (a: number, b: number, c: number, d: number) =>
        0.5 *
        (2 * b +
          (-a + c) * t +
          (2 * a - 5 * b + 4 * c - d) * t2 +
          (-a + 3 * b - 3 * c + d) * t3)

      out.push({
        p: {
          x: evalAxis(p0.x, p1.x, p2.x, p3.x),
          y: evalAxis(p0.y, p1.y, p2.y, p3.y),
          z: evalAxis(p0.z, p1.z, p2.z, p3.z),
        },
        flex: lerp(f1, f2, t),
      })
    }
  }
  out.push({ p: points[n - 1], flex: flexibilities[n - 1] })
  return out
}

function drawSmoothCurve(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
) {
  if (pts.length < 2) return
  ctx.beginPath()
  ctx.moveTo(pts[0].x, pts[0].y)
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]

    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y)
  }
  ctx.stroke()
}

const CRYO_RGB: [number, number, number] = [43, 91, 132] // #2B5B84
const LAB_RGB: [number, number, number] = [27, 94, 87] // #1B5E57
const RT_RGB: [number, number, number] = [184, 86, 54] // #B85636

export const ProteinEnsembleCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const residuesRef = useRef<Residue[]>(createProteinMotif())

  const [temperature, setTemperature] = useState<number>(298)
  const targetTempRef = useRef<number>(298)
  const currentTempRef = useRef<number>(298)

  const rotationRef = useRef({ y: -0.32, x: 0.16, vx: 0, vy: 0 })
  const draggingRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  })
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    targetTempRef.current = temperature
  }, [temperature])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let width = container.clientWidth
    let height = container.clientHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = container.clientWidth
      height = container.clientHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(container)

    let animId = 0
    const startTime = performance.now()

    const render = (now: number) => {
      const elapsed = (now - startTime) * 0.001

      currentTempRef.current +=
        (targetTempRef.current - currentTempRef.current) * 0.09
      const tempNorm = Math.max(
        0,
        Math.min(1, (currentTempRef.current - 100) / 198),
      )

      if (!draggingRef.current.active) {
        if (!reducedMotion) {
          rotationRef.current.y += 0.002 + rotationRef.current.vy
        } else {
          rotationRef.current.y += rotationRef.current.vy
        }
        rotationRef.current.x += rotationRef.current.vx
        rotationRef.current.vy *= 0.92
        rotationRef.current.vx *= 0.92
        rotationRef.current.x = Math.max(
          -0.82,
          Math.min(0.82, rotationRef.current.x),
        )
      }

      const rotY = rotationRef.current.y
      const rotX = rotationRef.current.x
      const scale = Math.min(width, height) * 0.31

      ctx.clearRect(0, 0, width, height)

      // Subtle architectural crosshairs & diffraction ring
      ctx.save()
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.045)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(width * 0.5, 20)
      ctx.lineTo(width * 0.5, height - 34)
      ctx.moveTo(22, height * 0.455)
      ctx.lineTo(width - 22, height * 0.455)
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(width * 0.5, height * 0.455, scale * 1.16, 0, Math.PI * 2)
      ctx.setLineDash([2, 6])
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.075)'
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()

      const residues = residuesRef.current
      const motionFactor = reducedMotion ? 0 : 1

      // Primary C-alpha positions with thermal normal-mode motion
      const primary3D: Vec3[] = residues.map((res) => {
        const amp = (0.003 + 0.044 * tempNorm) * res.flexibility * motionFactor
        const wobble = Math.sin(elapsed * 2.0 + res.phase) * amp
        const wobble2 = Math.cos(elapsed * 1.35 + res.phase * 1.3) * amp * 0.65
        return {
          x: res.base.x + res.normal.x * wobble + wobble2 * 0.25,
          y: res.base.y + res.normal.y * wobble - wobble2 * 0.2,
          z: res.base.z + res.normal.z * wobble,
        }
      })

      const primaryProj = primary3D.map((p) =>
        project(rotatePoint(p, rotY, rotX), width, height, scale),
      )

      // 1) Multiconformer ensemble echoes (emerge as T -> 298 K)
      if (tempNorm > 0.04) {
        const conformerOffsets = [-1.0, -0.48, 0.52, 1.0]
        conformerOffsets.forEach((offset, idx) => {
          const echoProj = residues.map((res, rIdx) => {
            const spread =
              0.072 * tempNorm * Math.pow(res.flexibility, 1.15) * offset
            const breathe =
              Math.sin(elapsed * (1.35 + idx * 0.22) + res.phase + idx) *
              0.015 *
              tempNorm *
              res.flexibility *
              motionFactor
            const p: Vec3 = {
              x: primary3D[rIdx].x + res.normal.x * (spread + breathe),
              y: primary3D[rIdx].y + res.normal.y * (spread - breathe * 0.8),
              z: primary3D[rIdx].z + res.normal.z * (spread * 0.9 + breathe),
            }
            return project(rotatePoint(p, rotY, rotX), width, height, scale)
          })

          ctx.save()
          ctx.lineWidth = idx === 1 || idx === 2 ? 1.3 : 0.9
          const alpha =
            (idx === 1 || idx === 2 ? 0.24 : 0.14) * Math.pow(tempNorm, 0.85)
          ctx.strokeStyle = lerpColor(LAB_RGB, RT_RGB, (idx + 1) / 4, alpha)
          drawSmoothCurve(ctx, echoProj)
          ctx.restore()
        })
      }

      // 2) Allosteric coupling arcs (RINFAIRE-inspired)
      if (tempNorm > 0.08) {
        ctx.save()
        ALLOSTERIC_PAIRS.forEach(([aIdx, bIdx], pairIdx) => {
          const a = primaryProj[aIdx]
          const b = primaryProj[bIdx]
          const mx = (a.x + b.x) * 0.5
          const my = (a.y + b.y) * 0.5 - 15 - (pairIdx % 2) * 12

          const couplingAlpha = Math.pow(tempNorm, 1.2) * 0.45
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.quadraticCurveTo(mx, my, b.x, b.y)
          ctx.setLineDash([3, 4])
          ctx.lineWidth = 1.1
          ctx.strokeStyle = `rgba(184, 86, 54, ${couplingAlpha})`
          ctx.stroke()

          if (!reducedMotion && tempNorm > 0.35) {
            const tPulse = (elapsed * 0.35 + pairIdx * 0.21) % 1
            const inv = 1 - tPulse
            const px =
              inv * inv * a.x + 2 * inv * tPulse * mx + tPulse * tPulse * b.x
            const py =
              inv * inv * a.y + 2 * inv * tPulse * my + tPulse * tPulse * b.y
            ctx.beginPath()
            ctx.setLineDash([])
            ctx.arc(px, py, 2.1, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(184, 86, 54, ${couplingAlpha * 1.5})`
            ctx.fill()
          }
        })
        ctx.setLineDash([])
        ctx.restore()
      }

      // 3) Supersampled smooth ribbon backbone (depth-sorted)
      const smoothSamples = sampleCatmullRom3D(
        primary3D,
        residues.map((r) => r.flexibility),
        5,
      )
      const smoothProj = smoothSamples.map((s) => ({
        ...project(rotatePoint(s.p, rotY, rotX), width, height, scale),
        flex: s.flex,
      }))

      const segments = []
      for (let i = 0; i < smoothProj.length - 1; i++) {
        const p1 = smoothProj[i]
        const p2 = smoothProj[i + 1]
        segments.push({
          p1,
          p2,
          depth: (p1.depth + p2.depth) * 0.5,
          flex: (p1.flex + p2.flex) * 0.5,
        })
      }
      segments.sort((a, b) => a.depth - b.depth)

      // Soft continuous paper underlay behind the ribbon so crossing strands separate cleanly
      ctx.save()
      ctx.lineWidth = 6.2
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = 'rgba(246, 243, 236, 0.75)'
      drawSmoothCurve(ctx, smoothProj)
      ctx.restore()

      segments.forEach(({ p1, p2, depth, flex }) => {
        const depthAlpha = Math.max(0.32, Math.min(0.98, 0.64 + depth * 0.32))
        const thermalMix = tempNorm * Math.min(1, flex * 1.15)
        const baseColor =
          flex > 0.52
            ? lerpColor(CRYO_RGB, RT_RGB, thermalMix, depthAlpha)
            : lerpColor(CRYO_RGB, LAB_RGB, tempNorm * 0.9, depthAlpha)

        // Main smooth ribbon stroke
        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.lineCap = 'round'
        ctx.lineWidth = (2.6 + depth * 0.9) * p1.perspective
        ctx.strokeStyle = baseColor
        ctx.stroke()
      })

      // 4) Key side-chain rotamers + RT alternative conformers (qFit-style)
      const sideChainIndices = residues
        .map((r, i) => ({ r, i, depth: primaryProj[i].depth }))
        .filter((item) => item.r.hasSideChain)
        .sort((a, b) => a.depth - b.depth)

      sideChainIndices.forEach(({ r, i }) => {
        const origin3D = primary3D[i]
        const origin2D = primaryProj[i]
        const depthAlpha = Math.max(
          0.35,
          Math.min(0.95, 0.66 + origin2D.depth * 0.28),
        )

        const drawRotamer = (
          angleDelta: number,
          alphaScale: number,
          isAlt: boolean,
        ) => {
          const ang = r.rotamerBaseAngle + angleDelta
          const tip3D: Vec3 = {
            x:
              origin3D.x +
              (r.normal.x * 0.72 + Math.cos(ang) * 0.45) * r.rotamerLen,
            y:
              origin3D.y +
              (r.normal.y * 0.72 + Math.sin(ang) * 0.45) * r.rotamerLen,
            z:
              origin3D.z +
              (r.normal.z * 0.72 + Math.sin(ang + 1.1) * 0.35) * r.rotamerLen,
          }
          const tip2D = project(
            rotatePoint(tip3D, rotY, rotX),
            width,
            height,
            scale,
          )

          ctx.save()
          ctx.beginPath()
          ctx.moveTo(origin2D.x, origin2D.y)
          ctx.lineTo(tip2D.x, tip2D.y)
          ctx.lineWidth = isAlt ? 1.15 : 1.5
          if (isAlt) ctx.setLineDash([2.5, 2.5])
          ctx.strokeStyle = isAlt
            ? `rgba(184, 86, 54, ${depthAlpha * alphaScale})`
            : lerpColor(CRYO_RGB, LAB_RGB, tempNorm, depthAlpha * alphaScale)
          ctx.stroke()
          ctx.setLineDash([])

          ctx.beginPath()
          ctx.arc(tip2D.x, tip2D.y, isAlt ? 2.5 : 3.1, 0, Math.PI * 2)
          ctx.fillStyle = '#FAF8F4'
          ctx.fill()
          ctx.lineWidth = isAlt ? 1.2 : 1.6
          ctx.strokeStyle = isAlt
            ? `rgba(184, 86, 54, ${depthAlpha * alphaScale})`
            : lerpColor(
                CRYO_RGB,
                RT_RGB,
                tempNorm * r.flexibility,
                depthAlpha * alphaScale,
              )
          ctx.stroke()

          if (!isAlt && tempNorm > 0.2 && r.flexibility > 0.45) {
            ctx.beginPath()
            ctx.arc(
              tip2D.x,
              tip2D.y,
              6.2 + tempNorm * 5.2 * r.flexibility,
              0,
              Math.PI * 2,
            )
            ctx.strokeStyle = `rgba(184, 86, 54, ${0.15 * tempNorm * depthAlpha})`
            ctx.lineWidth = 0.85
            ctx.stroke()
          }
          ctx.restore()
        }

        const primaryThermalJitter =
          Math.sin(elapsed * 2.2 + r.phase) * 0.09 * tempNorm * motionFactor
        drawRotamer(primaryThermalJitter, 0.95, false)

        if (tempNorm > 0.14) {
          const spreadAngle = (0.34 + 0.52 * r.flexibility) * tempNorm
          const altAlpha = Math.min(0.82, (tempNorm - 0.12) * 0.95)
          drawRotamer(spreadAngle + primaryThermalJitter * 0.6, altAlpha, true)
          if (r.flexibility > 0.45 && tempNorm > 0.42) {
            drawRotamer(-spreadAngle * 0.85, altAlpha * 0.7, true)
          }
        }

        ctx.beginPath()
        ctx.arc(origin2D.x, origin2D.y, 2.0, 0, Math.PI * 2)
        ctx.fillStyle = '#181A18'
        ctx.fill()
      })

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animId)
      observer.disconnect()
    }
  }, [])

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    draggingRef.current = { active: true, lastX: e.clientX, lastY: e.clientY }
    setIsDragging(true)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current.active) return
    const dx = e.clientX - draggingRef.current.lastX
    const dy = e.clientY - draggingRef.current.lastY
    draggingRef.current.lastX = e.clientX
    draggingRef.current.lastY = e.clientY
    rotationRef.current.y -= dx * 0.0085
    rotationRef.current.x = Math.max(
      -0.82,
      Math.min(0.82, rotationRef.current.x + dy * 0.0085),
    )
    rotationRef.current.vy = -dx * 0.002
    rotationRef.current.vx = dy * 0.002
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingRef.current.active) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    draggingRef.current.active = false
    setIsDragging(false)
  }

  const norm = Math.max(0, Math.min(1, (temperature - 100) / 198))
  const bFactor = (11.2 + norm * 17.8).toFixed(1)
  const altConformers = (1.0 + norm * 1.4).toFixed(1)
  const stateLabel =
    temperature <= 145
      ? 'CRYO GROUND STATE'
      : temperature >= 255
        ? 'RT DYNAMIC ENSEMBLE'
        : 'TRANSITION REGIME'

  return (
    <figure className="relative flex flex-col rounded-xl border border-[#E5DFD3] bg-[#F6F3EC]/85 shadow-[0_12px_36px_-20px_rgba(24,26,24,0.16)] overflow-hidden">
      {/* Editorial Plate Header */}
      <div className="flex items-center justify-between border-b border-[#E5DFD3] px-4 py-2.5 text-[11px] font-mono tracking-wide text-[#525750]">
        <span className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 rounded-full transition-colors duration-300"
            style={{
              backgroundColor:
                temperature <= 160
                  ? '#2B5B84'
                  : temperature >= 250
                    ? '#B85636'
                    : '#1B5E57',
            }}
          />
          FIG. 01 · {stateLabel}
        </span>
        <span className="text-[#7D827A] select-none hidden sm:inline">
          DRAG TO ORBIT
        </span>
      </div>

      {/* Interactive 3D Canvas Viewport */}
      <div
        ref={containerRef}
        className="relative h-[285px] sm:h-[310px] w-full paper-grid select-none"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label="Interactive 3D visualization of protein conformational flexibility transitioning between cryogenic 100 K and room temperature 298 K"
          className={`h-full w-full touch-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        />

        {/* Corner registration marks */}
        <span className="pointer-events-none absolute top-3 left-3 h-2.5 w-2.5 border-t border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute top-3 right-3 h-2.5 w-2.5 border-t border-r border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-3 right-3 h-2.5 w-2.5 border-b border-r border-[#C9C1B2]" />

        {/* Subtle legend pinned neatly in bottom bar */}
        <div className="pointer-events-none absolute bottom-2.5 left-4 flex items-center gap-3.5 text-[10px] font-mono text-[#7D827A]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-[2px] w-3 bg-[#1B5E57]" />
            Backbone
          </span>
          <span
            className="flex items-center gap-1.5 transition-opacity duration-300"
            style={{ opacity: Math.max(0.28, norm) }}
          >
            <span className="inline-block h-[1px] w-3 border-t border-dashed border-[#B85636]" />
            Alt. rotamers &amp; allostery
          </span>
        </div>
      </div>

      {/* Controls & Telemetry Tray */}
      <div className="border-t border-[#E5DFD3] bg-[#FAF8F4] px-4 py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-md border border-[#E5DFD3] bg-[#F3EFE7] p-0.5 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setTemperature(100)}
              className={`rounded px-2.5 py-1 transition-all cursor-pointer ${
                temperature <= 125
                  ? 'bg-[#2B5B84] text-[#FAF8F4] shadow-xs'
                  : 'text-[#525750] hover:text-[#181A18]'
              }`}
            >
              100 K · Cryo
            </button>
            <button
              type="button"
              onClick={() => setTemperature(298)}
              className={`rounded px-2.5 py-1 transition-all cursor-pointer ${
                temperature >= 275
                  ? 'bg-[#B85636] text-[#FAF8F4] shadow-xs'
                  : 'text-[#525750] hover:text-[#181A18]'
              }`}
            >
              298 K · RT
            </button>
          </div>

          <div className="flex items-center gap-2.5 flex-1 min-w-[130px] max-w-[210px]">
            <input
              type="range"
              min={100}
              max={298}
              step={1}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              aria-label="Simulation temperature in Kelvin"
              className="temp-slider w-full"
              style={{
                background:
                  'linear-gradient(90deg, #2B5B84 0%, #1B5E57 50%, #B85636 100%)',
              }}
            />
            <span className="font-mono text-xs font-medium text-[#181A18] w-12 text-right tabular-nums">
              {temperature} K
            </span>
          </div>
        </div>

        {/* Telemetry Readout */}
        <div className="grid grid-cols-3 gap-2 border-t border-[#ECE7DC] pt-2.5 text-[10px] font-mono">
          <div>
            <div className="text-[#7D827A]">⟨B-FACTOR⟩</div>
            <div className="text-[#181A18] font-medium tabular-nums">
              {bFactor} Å²
            </div>
          </div>
          <div>
            <div className="text-[#7D827A]">STATES / RES</div>
            <div className="text-[#181A18] font-medium tabular-nums">
              {altConformers}×
            </div>
          </div>
          <div>
            <div className="text-[#7D827A]">ALLOSTERY</div>
            <div
              className="font-medium transition-colors duration-300"
              style={{
                color:
                  norm > 0.5 ? '#B85636' : norm > 0.2 ? '#1B5E57' : '#2B5B84',
              }}
            >
              {norm > 0.55 ? 'COUPLED' : norm > 0.2 ? 'PARTIAL' : 'FROZEN'}
            </div>
          </div>
        </div>
      </div>

      {/* Caption */}
      <figcaption className="border-t border-[#E5DFD3] bg-[#F3EFE7]/60 px-4 py-2 text-[11px] leading-relaxed text-[#525750]">
        Over 90% of PDB structures are solved at ~100 K, freezing out
        room-temperature conformational dynamics. Toggle temperature to compare
        static cryo ground states with dynamic RT ensembles.
      </figcaption>
    </figure>
  )
}
