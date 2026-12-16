import React, { useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'

interface Vec3 {
  x: number
  y: number
  z: number
}

const TOTAL_RESIDUES = 34
const MOTIF_START = 12
const MOTIF_END = 21 // Fixed target binding motif anchored in terracotta

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function buildTargetAndNoise(seed: number): { target: Vec3[]; noise: Vec3[] } {
  const rand = seededRandom(seed)
  const target: Vec3[] = []
  const noise: Vec3[] = []

  // Vary scaffold flanking fold slightly with each seed while preserving the core target motif
  const variant = seed % 3
  const leftTwist = variant === 0 ? 1.55 : variant === 1 ? 1.85 : 1.3
  const rightLift = variant === 0 ? 0.15 : variant === 1 ? -0.18 : 0.28

  for (let i = 0; i < TOTAL_RESIDUES; i++) {
    let x = 0
    let y = 0
    let z = 0

    if (i < MOTIF_START) {
      // Generated N-terminal flanking helix/loop
      const t = i / (MOTIF_START - 1)
      const ang = i * leftTwist
      x = -1.25 + t * 0.72 + Math.cos(ang) * 0.19
      y = 0.55 - t * 0.65 + Math.sin(ang) * 0.16
      z = -0.25 + t * 0.25 + Math.sin(ang) * 0.22
    } else if (i <= MOTIF_END) {
      // Fixed functional target motif (central cradle arch)
      const t = (i - MOTIF_START) / (MOTIF_END - MOTIF_START)
      const arch = Math.sin(t * Math.PI)
      x = -0.48 + t * 0.96
      y = -0.12 - arch * 0.42 + Math.sin(t * Math.PI * 3) * 0.05
      z = 0.05 + arch * 0.32
    } else {
      // Generated C-terminal flanking helix/strand
      const t = (i - MOTIF_END) / (TOTAL_RESIDUES - 1 - MOTIF_END)
      const ang = i * (leftTwist + 0.2) + 0.8
      x = 0.52 + t * 0.78 + Math.cos(ang) * 0.2
      y = -0.1 + t * (0.68 + rightLift) + Math.sin(ang) * 0.15
      z = 0.04 - t * 0.35 + Math.sin(ang) * 0.22
    }

    target.push({ x, y, z })

    // Fixed motif stays anchored; flanking scaffold residues start from Gaussian-like noise cloud
    const isMotif = i >= MOTIF_START && i <= MOTIF_END
    if (isMotif) {
      noise.push({ x, y, z })
    } else {
      const r = 0.7 + rand() * 0.75
      const theta = rand() * Math.PI * 2
      const phi = (rand() - 0.5) * Math.PI
      noise.push({
        x: Math.cos(theta) * Math.cos(phi) * r * 1.15,
        y: Math.sin(phi) * r * 0.75,
        z: Math.sin(theta) * Math.cos(phi) * r,
      })
    }
  }

  return { target, noise }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

function rotate3D(p: Vec3, rotY: number, rotX: number): Vec3 {
  const cy = Math.cos(rotY)
  const sy = Math.sin(rotY)
  const x1 = p.x * cy - p.z * sy
  const z1 = p.x * sy + p.z * cy
  const cx = Math.cos(rotX)
  const sx = Math.sin(rotX)
  return {
    x: x1,
    y: p.y * cx - z1 * sx,
    z: p.y * sx + z1 * cx,
  }
}

function drawSmoothRibbon(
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

export const ProteinDiffusionMini: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const [stepDisplay, setStepDisplay] = useState<number>(0)
  const seedRef = useRef<number>(42)
  const dataRef = useRef(buildTargetAndNoise(42))
  const cycleTimeRef = useRef<number>(0)

  const handleResample = () => {
    seedRef.current += 7
    dataRef.current = buildTargetAndNoise(seedRef.current)
    cycleTimeRef.current = 0
  }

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
    let lastNow = performance.now()
    let lastReportedStep = -1

    // Cycle: 0..3.6s denoise (t=50 -> 0), 3.6..6.8s hold folded & orbit, 6.8..7.4s soft re-noise -> new seed
    const DENOISE_DUR = 3.4
    const HOLD_DUR = 3.2
    const RESET_DUR = 0.55
    const TOTAL_CYCLE = DENOISE_DUR + HOLD_DUR + RESET_DUR

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) * 0.001)
      lastNow = now
      const elapsed = now * 0.001

      if (!reducedMotion) {
        cycleTimeRef.current += dt
        if (cycleTimeRef.current >= TOTAL_CYCLE) {
          cycleTimeRef.current = 0
          seedRef.current += 7
          dataRef.current = buildTargetAndNoise(seedRef.current)
        }
      }

      const ct = reducedMotion ? DENOISE_DUR : cycleTimeRef.current
      let denoiseProgress = 1 // 0 = noisy, 1 = folded scaffold
      if (ct < DENOISE_DUR) {
        denoiseProgress = easeOutCubic(ct / DENOISE_DUR)
      } else if (ct < DENOISE_DUR + HOLD_DUR) {
        denoiseProgress = 1
      } else {
        const rt = (ct - DENOISE_DUR - HOLD_DUR) / RESET_DUR
        denoiseProgress = 1 - easeOutCubic(rt)
      }

      const tStep = Math.round((1 - denoiseProgress) * 50)
      if (tStep !== lastReportedStep) {
        lastReportedStep = tStep
        setStepDisplay(tStep)
      }

      ctx.clearRect(0, 0, width, height)

      const { target, noise } = dataRef.current
      const rotY = reducedMotion ? 0.25 : elapsed * 0.36
      const rotX = 0.22 + Math.sin(elapsed * 0.45) * 0.08
      const scale = Math.min(width * 0.31, height * 0.58)
      const camDist = 4.6

      const proj = (p: Vec3) => {
        const r = rotate3D(p, rotY, rotX)
        const persp = camDist / (camDist - r.z)
        return {
          x: width * 0.5 + r.x * scale * persp,
          y: height * 0.51 - r.y * scale * persp,
          z: r.z,
          persp,
        }
      }

      // Interpolate current 3D backbone coordinates
      const currentPts = target.map((tgt, i) => {
        const n = noise[i]
        const jitter =
          (1 - denoiseProgress) *
          0.07 *
          Math.sin(elapsed * 8 + i * 1.9) *
          (i >= MOTIF_START && i <= MOTIF_END ? 0 : 1)
        return proj({
          x: n.x + (tgt.x - n.x) * denoiseProgress + jitter,
          y: n.y + (tgt.y - n.y) * denoiseProgress - jitter * 0.7,
          z: n.z + (tgt.z - n.z) * denoiseProgress,
        })
      })

      // Faint diffusion trajectory guides while denoising
      if (denoiseProgress < 0.92) {
        const guideAlpha = (1 - denoiseProgress) * 0.2
        ctx.save()
        ctx.setLineDash([2, 3])
        ctx.lineWidth = 0.75
        ctx.strokeStyle = `rgba(43, 91, 132, ${guideAlpha})`
        ctx.beginPath()
        for (let i = 0; i < TOTAL_RESIDUES; i += 2) {
          if (i >= MOTIF_START && i <= MOTIF_END) continue
          const pCur = currentPts[i]
          const pTgt = proj(target[i])
          ctx.moveTo(pCur.x, pCur.y)
          ctx.lineTo(pTgt.x, pTgt.y)
        }
        ctx.stroke()
        ctx.setLineDash([])
        ctx.restore()
      }

      // Draw generated flanking scaffold ribbons (emerge smoothly as denoiseProgress -> 1)
      const scaffoldAlpha = Math.max(0.14, Math.pow(denoiseProgress, 1.35) * 0.92)
      const leftFlank = currentPts.slice(0, MOTIF_START + 1)
      const rightFlank = currentPts.slice(MOTIF_END)
      const motifPts = currentPts.slice(MOTIF_START, MOTIF_END + 1)

      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      // Paper halo underlay for crisp ribbon crossings
      ctx.lineWidth = 4.2
      ctx.strokeStyle = `rgba(246, 243, 236, ${0.7 * denoiseProgress})`
      drawSmoothRibbon(ctx, leftFlank)
      drawSmoothRibbon(ctx, rightFlank)

      // Generated de novo scaffold (lab teal)
      ctx.lineWidth = 1.6 + denoiseProgress * 0.9
      ctx.strokeStyle = `rgba(27, 94, 87, ${scaffoldAlpha})`
      drawSmoothRibbon(ctx, leftFlank)
      drawSmoothRibbon(ctx, rightFlank)

      // Anchored target motif (terracotta)
      ctx.lineWidth = 4.6
      ctx.strokeStyle = 'rgba(246, 243, 236, 0.85)'
      drawSmoothRibbon(ctx, motifPts)
      ctx.lineWidth = 2.6
      ctx.strokeStyle = 'rgba(184, 86, 54, 0.95)'
      drawSmoothRibbon(ctx, motifPts)
      ctx.restore()

      // Residue C-alpha nodes (scattered blue cloud while noisy, settling into fine scaffold ticks)
      for (let i = 0; i < TOTAL_RESIDUES; i++) {
        const p = currentPts[i]
        const isMotif = i >= MOTIF_START && i <= MOTIF_END
        const r = isMotif ? 2.2 : lerp(2.3, 1.5, denoiseProgress)
        ctx.beginPath()
        ctx.arc(p.x, p.y, r * p.persp, 0, Math.PI * 2)
        if (isMotif) {
          ctx.fillStyle = '#FAF8F4'
          ctx.fill()
          ctx.lineWidth = 1.2
          ctx.strokeStyle = '#B85636'
          ctx.stroke()
        } else {
          const alpha = lerp(0.55, 0.35, denoiseProgress)
          ctx.fillStyle =
            denoiseProgress < 0.55
              ? `rgba(43, 91, 132, ${alpha})`
              : `rgba(27, 94, 87, ${alpha})`
          ctx.fill()
        }
      }

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(animId)
      observer.disconnect()
    }
  }, [])

  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#F6F3EC]/85">
      {/* Ultra-minimal header */}
      <div className="flex items-center justify-between border-b border-[#E5DFD3] px-3 py-1.5 font-mono text-[10px] text-[#525750]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full transition-colors duration-300"
            style={{ backgroundColor: stepDisplay === 0 ? '#1B5E57' : '#2B5B84' }}
          />
          <span>RFDIFFUSION · t = {String(stepDisplay).padStart(2, '0')}</span>
        </span>
        <button
          type="button"
          onClick={handleResample}
          className="inline-flex items-center gap-1 text-[#7D827A] hover:text-[#1B5E57] transition-colors cursor-pointer"
          aria-label="Resample diffusion scaffold"
        >
          <RefreshCw className="h-2.5 w-2.5" />
          <span>Resample</span>
        </button>
      </div>

      {/* Delicate canvas vignette */}
      <div
        ref={containerRef}
        onClick={handleResample}
        className="relative h-[168px] w-full paper-grid cursor-pointer select-none"
        title="Click to sample a new scaffold"
      >
        <canvas
          ref={canvasRef}
          aria-label="Mini animation of RFdiffusion denoising a protein backbone scaffold around a fixed target motif"
          className="h-full w-full"
        />
        <span className="pointer-events-none absolute top-2 left-2 h-2 w-2 border-t border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute top-2 right-2 h-2 w-2 border-t border-r border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 border-b border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 border-b border-r border-[#C9C1B2]" />

        <div className="pointer-events-none absolute bottom-2 left-3.5 right-3.5 flex items-center justify-between font-mono text-[9.5px] text-[#7D827A]">
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-[2px] w-2.5 bg-[#B85636]" />
              Motif
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-[2px] w-2.5 bg-[#1B5E57]" />
              Scaffold
            </span>
          </span>
          <span>{stepDisplay === 0 ? 'FOLDED' : 'DENOISING'}</span>
        </div>
      </div>
    </div>
  )
}
