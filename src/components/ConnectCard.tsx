import React, { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { PROFILE, SECTION_COPY } from '../data/profile'

interface ConnectCardProps {
  copied: boolean
  onCopyEmail: () => void
  onOpenCv: () => void
}

interface NodePt {
  homeX: number // normalized 0..1
  homeY: number // normalized 0..1
  x: number
  y: number
  vx: number
  vy: number
  phase: number
  speed: number
  radius: number
  tone: 0 | 1 | 2 // 0: lab teal, 1: cryo cobalt, 2: terracotta
}

const NODE_COUNT = 34
const TONES: [number, number, number][] = [
  [27, 94, 87], // #1B5E57 lab teal
  [43, 91, 132], // #2B5B84 cryo cobalt
  [184, 86, 54], // #B85636 warm terracotta
]

function createNodes(): NodePt[] {
  // Deterministic Halton-like distribution so nodes feel evenly balanced across the card
  const nodes: NodePt[] = []
  let seed = 4219
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  for (let i = 0; i < NODE_COUNT; i++) {
    const col = i % 9
    const row = Math.floor(i / 9)
    const hx = (col + 0.25 + rand() * 0.5) / 9
    const hy = (row + 0.22 + rand() * 0.56) / 4
    const toneRoll = rand()
    const tone: 0 | 1 | 2 = toneRoll < 0.62 ? 0 : toneRoll < 0.85 ? 1 : 2
    nodes.push({
      homeX: Math.max(0.03, Math.min(0.97, hx)),
      homeY: Math.max(0.08, Math.min(0.92, hy)),
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      phase: rand() * Math.PI * 2,
      speed: 0.45 + rand() * 0.55,
      radius: 1.5 + rand() * 1.15,
      tone,
    })
  }
  return nodes
}

export const ConnectCard: React.FC<ConnectCardProps> = ({
  copied,
  onCopyEmail,
  onOpenCv,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [hovered, setHovered] = useState(false)

  const stateRef = useRef({
    hovered: false,
    hoverAlpha: 0,
    targetX: 0,
    targetY: 0,
    smoothX: 0,
    smoothY: 0,
    hasPointer: false,
    width: 0,
    height: 0,
    rippleT: 1, // 0..1 expanding ring pulse on email copy
    rippleX: 0,
    rippleY: 0,
    running: false,
    rafId: 0,
    lastTime: 0,
    elapsed: 0,
    nodes: createNodes(),
    initializedPositions: false,
  })

  const drawFrameRef = useRef<((now: number) => void) | null>(null)

  const ensureRunning = () => {
    const s = stateRef.current
    if (!s.running && drawFrameRef.current) {
      s.running = true
      s.lastTime = performance.now()
      s.rafId = requestAnimationFrame(drawFrameRef.current)
    }
  }

  useEffect(() => {
    const card = cardRef.current
    const canvas = canvasRef.current
    if (!card || !canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    const syncSize = () => {
      const rect = card.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const s = stateRef.current
      s.width = rect.width
      s.height = rect.height
      if (!s.initializedPositions && rect.width > 0 && rect.height > 0) {
        s.nodes.forEach((n) => {
          n.x = n.homeX * rect.width
          n.y = n.homeY * rect.height
        })
        s.smoothX = rect.width * 0.55
        s.smoothY = rect.height * 0.5
        s.targetX = s.smoothX
        s.targetY = s.smoothY
        s.initializedPositions = true
      }
    }

    syncSize()
    const ro = new ResizeObserver(() => {
      syncSize()
      // Paint a single clean resting frame on resize
      if (drawFrameRef.current) {
        drawFrameRef.current(performance.now())
      }
    })
    ro.observe(card)

    const draw = (now: number) => {
      const s = stateRef.current
      const dt = Math.min(0.05, Math.max(0.001, (now - s.lastTime) / 1000))
      s.lastTime = now
      s.elapsed += dt

      const w = s.width
      const h = s.height
      if (w <= 0 || h <= 0) {
        s.running = false
        return
      }

      // Ease hover visibility & smooth cursor position
      const targetHover = s.hovered ? 1 : 0
      const hoverRate = s.hovered ? 6.5 : 3.2
      s.hoverAlpha += (targetHover - s.hoverAlpha) * Math.min(1, dt * hoverRate)
      if (Math.abs(targetHover - s.hoverAlpha) < 0.004) {
        s.hoverAlpha = targetHover
      }

      s.smoothX += (s.targetX - s.smoothX) * Math.min(1, dt * 11)
      s.smoothY += (s.targetY - s.smoothY) * Math.min(1, dt * 11)

      if (s.rippleT < 1) {
        s.rippleT = Math.min(1, s.rippleT + dt * 1.15)
      }

      ctx.clearRect(0, 0, w, h)

      const ha = s.hoverAlpha
      const px = s.smoothX
      const py = s.smoothY
      const influenceRadius = Math.max(155, Math.min(230, w * 0.25))

      // 1) Whisper-soft cursor-tracking radial glow
      if (ha > 0.005) {
        const grad = ctx.createRadialGradient(px, py, 0, px, py, influenceRadius * 1.25)
        grad.addColorStop(0, `rgba(27, 94, 87, ${(0.075 * ha).toFixed(4)})`)
        grad.addColorStop(0.55, `rgba(43, 91, 132, ${(0.025 * ha).toFixed(4)})`)
        grad.addColorStop(1, 'rgba(27, 94, 87, 0)')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)
      }

      // 2) Update node positions with gentle harmonic drift + subtle cursor attraction
      const activeNodes: { node: NodePt; weight: number; dist: number }[] = []

      for (let i = 0; i < s.nodes.length; i++) {
        const n = s.nodes[i]
        const baseX = n.homeX * w
        const baseY = n.homeY * h

        const driftAmp = reducedMotion ? 0 : 3.2 + ha * 3.8
        const goalX = baseX + Math.cos(s.elapsed * n.speed + n.phase) * driftAmp
        const goalY = baseY + Math.sin(s.elapsed * n.speed * 0.85 + n.phase * 1.3) * driftAmp

        let pullX = 0
        let pullY = 0
        const dx = px - n.x
        const dy = py - n.y
        const dist = Math.hypot(dx, dy)
        const weight =
          ha > 0.005 && dist < influenceRadius
            ? Math.pow(1 - dist / influenceRadius, 1.45) * ha
            : 0

        if (!reducedMotion && weight > 0.01 && dist > 18) {
          // Delicate equilibrium pull: nodes lean gently toward the pointer without collapsing onto it
          const pullStrength = Math.sin(Math.min(1, dist / influenceRadius) * Math.PI) * 11 * ha
          pullX = (dx / dist) * pullStrength
          pullY = (dy / dist) * pullStrength
        }

        // Ripple displacement if user clicked Copy
        if (!reducedMotion && s.rippleT < 1) {
          const rdx = n.x - s.rippleX
          const rdy = n.y - s.rippleY
          const rDist = Math.hypot(rdx, rdy) || 1
          const ringR = s.rippleT * Math.max(w, h) * 0.85
          const band = Math.exp(-Math.pow((rDist - ringR) / 48, 2))
          const kick = band * (1 - s.rippleT) * 14
          pullX += (rdx / rDist) * kick
          pullY += (rdy / rDist) * kick
        }

        const kSpring = 6.5
        const damping = 0.82
        n.vx = (n.vx + (goalX + pullX - n.x) * kSpring * dt) * Math.pow(damping, dt * 60)
        n.vy = (n.vy + (goalY + pullY - n.y) * kSpring * dt) * Math.pow(damping, dt * 60)
        n.x += n.vx
        n.y += n.vy

        if (weight > 0.03) {
          activeNodes.push({ node: n, weight, dist })
        }
      }

      // 3) Copy-email celebratory structural wave ring
      if (!reducedMotion && s.rippleT < 1) {
        const ringR = s.rippleT * Math.max(w, h) * 0.85
        const ringAlpha = (1 - s.rippleT) * 0.24
        ctx.beginPath()
        ctx.arc(s.rippleX, s.rippleY, ringR, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(27, 94, 87, ${ringAlpha.toFixed(3)})`
        ctx.lineWidth = 1.15
        ctx.setLineDash([4, 4])
        ctx.stroke()
        ctx.setLineDash([])
      }

      // 4) Contact-map edges between active nearby nodes (like Cα distance restraints)
      if (activeNodes.length > 1) {
        const maxEdgeDist = 112
        for (let i = 0; i < activeNodes.length; i++) {
          const a = activeNodes[i]
          for (let j = i + 1; j < activeNodes.length; j++) {
            const b = activeNodes[j]
            const d = Math.hypot(a.node.x - b.node.x, a.node.y - b.node.y)
            if (d < maxEdgeDist) {
              const proximity = 1 - d / maxEdgeDist
              const edgeAlpha = Math.min(a.weight, b.weight) * proximity * 0.34
              if (edgeAlpha > 0.01) {
                const [r, g, bl] = TONES[a.node.tone]
                ctx.beginPath()
                ctx.moveTo(a.node.x, a.node.y)
                ctx.lineTo(b.node.x, b.node.y)
                ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${edgeAlpha.toFixed(3)})`
                ctx.lineWidth = 0.85
                if (d > maxEdgeDist * 0.62) {
                  ctx.setLineDash([2.5, 3])
                } else {
                  ctx.setLineDash([])
                }
                ctx.stroke()
              }
            }
          }
        }
        ctx.setLineDash([])
      }

      // 5) Delicate folded backbone trace connecting the 5 closest active nodes around the cursor
      if (activeNodes.length >= 3 && ha > 0.05) {
        const nearest = [...activeNodes]
          .sort((a, b) => a.dist - b.dist)
          .slice(0, 6)
          .sort((a, b) => a.node.x - b.node.x)

        ctx.beginPath()
        ctx.moveTo(nearest[0].node.x, nearest[0].node.y)
        for (let i = 0; i < nearest.length - 1; i++) {
          const curr = nearest[i].node
          const next = nearest[i + 1].node
          const mx = (curr.x + next.x) * 0.5
          const my = (curr.y + next.y) * 0.5
          ctx.quadraticCurveTo(curr.x, curr.y, mx, my)
        }
        const last = nearest[nearest.length - 1].node
        ctx.lineTo(last.x, last.y)
        ctx.strokeStyle = `rgba(27, 94, 87, ${(0.2 * ha).toFixed(3)})`
        ctx.lineWidth = 1.4
        ctx.lineCap = 'round'
        ctx.stroke()
      }

      // 6) Draw residue nodes (whisper-quiet at rest, gently luminous near cursor)
      for (let i = 0; i < s.nodes.length; i++) {
        const n = s.nodes[i]
        const dist = Math.hypot(px - n.x, py - n.y)
        const weight =
          ha > 0.005 && dist < influenceRadius
            ? Math.pow(1 - dist / influenceRadius, 1.35) * ha
            : 0
        const [r, g, b] = TONES[n.tone]
        const baseAlpha = 0.1
        const alpha = baseAlpha + weight * 0.52
        const rad = n.radius + weight * 1.15

        // Soft halo ring for strongly activated nodes
        if (weight > 0.35) {
          ctx.beginPath()
          ctx.arc(n.x, n.y, rad + 3.2, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(weight * 0.22).toFixed(3)})`
          ctx.lineWidth = 0.8
          ctx.stroke()
        }

        ctx.beginPath()
        ctx.arc(n.x, n.y, rad, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`
        ctx.fill()
      }

      // Keep running only while hovered, fading out, or ripple active; sleep cleanly when idle!
      const stillAnimating =
        s.hovered || s.hoverAlpha > 0.005 || s.rippleT < 1
      if (stillAnimating && !reducedMotion) {
        s.rafId = requestAnimationFrame(draw)
      } else {
        s.running = false
      }
    }

    drawFrameRef.current = draw
    // Paint one crisp initial resting frame
    draw(performance.now())

    return () => {
      cancelAnimationFrame(stateRef.current.rafId)
      stateRef.current.running = false
      ro.disconnect()
    }
  }, [])

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect()
    const s = stateRef.current
    s.hovered = true
    if (rect) {
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      s.targetX = x
      s.targetY = y
      if (!s.hasPointer) {
        s.smoothX = x
        s.smoothY = y
        s.hasPointer = true
      }
    }
    setHovered(true)
    ensureRunning()
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect()
    if (!rect) return
    const s = stateRef.current
    s.targetX = e.clientX - rect.left
    s.targetY = e.clientY - rect.top
    if (!s.hovered) {
      s.hovered = true
      setHovered(true)
    }
    ensureRunning()
  }

  const handlePointerLeave = () => {
    stateRef.current.hovered = false
    setHovered(false)
    ensureRunning()
  }

  const handleCopyClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = cardRef.current?.getBoundingClientRect()
    if (rect) {
      const s = stateRef.current
      s.rippleX = e.clientX - rect.left
      s.rippleY = e.clientY - rect.top
      s.rippleT = 0
      ensureRunning()
    }
    onCopyEmail()
  }

  return (
    <div
      ref={cardRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`group/connect relative overflow-hidden rounded-2xl border bg-[#F3EFE7]/75 px-7 py-8 sm:px-10 sm:py-9 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        hovered
          ? 'border-[#1B5E57]/35 shadow-[0_14px_38px_-22px_rgba(27,94,87,0.22)]'
          : 'border-[#E5DFD3] shadow-none'
      }`}
    >
      {/* Interactive cursor-responsive molecular contact network */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Delicate architectural corner drafting ticks that softly appear on hover */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-3 left-3 h-2.5 w-2.5 border-t border-l border-[#1B5E57]/45 transition-all duration-500 ease-out ${
          hovered ? 'opacity-100 translate-x-0 translate-y-0' : 'opacity-0 -translate-x-1 -translate-y-1'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-3 right-3 h-2.5 w-2.5 border-t border-r border-[#1B5E57]/45 transition-all duration-500 ease-out ${
          hovered ? 'opacity-100 translate-x-0 translate-y-0' : 'opacity-0 translate-x-1 -translate-y-1'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-[#1B5E57]/45 transition-all duration-500 ease-out ${
          hovered ? 'opacity-100 translate-x-0 translate-y-0' : 'opacity-0 -translate-x-1 translate-y-1'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-3 right-3 h-2.5 w-2.5 border-b border-r border-[#1B5E57]/45 transition-all duration-500 ease-out ${
          hovered ? 'opacity-100 translate-x-0 translate-y-0' : 'opacity-0 translate-x-1 translate-y-1'
        }`}
      />

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-xs text-[#1B5E57]">04</span>
            <h2 className="font-serif text-3xl font-normal tracking-tight text-[#181A18]">
              {SECTION_COPY.connectHeading}
            </h2>
          </div>
          <p className="text-sm text-[#525750]">{SECTION_COPY.connectNote}</p>
        </div>

        <div className="flex flex-col items-start sm:items-end gap-3">
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#DCD5C7] bg-[#FAF8F4]/95 backdrop-blur-[2px] px-3 py-2 transition-colors duration-300 group-hover/connect:border-[#1B5E57]/30">
            <a
              href={`mailto:${PROFILE.email}`}
              className="font-mono text-xs sm:text-sm text-[#181A18] hover:text-[#1B5E57] transition-colors"
            >
              {PROFILE.email}
            </a>
            <button
              type="button"
              onClick={handleCopyClick}
              aria-label="Copy email address"
              className="ml-1 inline-flex items-center gap-1 rounded border border-[#E5DFD3] bg-[#F3EFE7] px-2 py-0.5 font-mono text-[11px] text-[#525750] hover:border-[#1B5E57] hover:text-[#1B5E57] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-[#1B5E57]" />
                  <span className="text-[#1B5E57]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-[#525750]">
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="group/link inline-flex items-center gap-1 hover:text-[#1B5E57] transition-colors"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
            </a>
            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noreferrer"
              className="group/link inline-flex items-center gap-1 hover:text-[#1B5E57] transition-colors"
            >
              <span>LinkedIn</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
            </a>
            <button
              type="button"
              onClick={onOpenCv}
              className="group/link inline-flex items-center gap-1 hover:text-[#1B5E57] transition-colors cursor-pointer"
            >
              <span>CV</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
