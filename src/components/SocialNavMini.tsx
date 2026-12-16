import React, { useEffect, useRef } from 'react'

interface Vec2 {
  x: number
  y: number
}

interface Obstacle {
  x: number // normalized 0..1
  y: number // normalized 0..1
  r: number // normalized radius relative to min(w,h)
  kind: 'f-formation' | 'human'
}

// Ray-circle intersection distance (returns t > 0 or Infinity)
function rayCircleHit(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  cx: number,
  cy: number,
  r: number,
): number {
  const fx = ox - cx
  const fy = oy - cy
  const b = 2 * (fx * dx + fy * dy)
  const c = fx * fx + fy * fy - r * r
  const disc = b * b - 4 * c
  if (disc < 0) return Infinity
  const s = Math.sqrt(disc)
  const t1 = (-b - s) * 0.5
  return t1 > 0 ? t1 : Infinity
}

// Ray-box bounds intersection for the room perimeter
function rayBoxHit(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): number {
  let minT = Infinity
  if (dx > 1e-5) minT = Math.min(minT, (maxX - ox) / dx)
  else if (dx < -1e-5) minT = Math.min(minT, (minX - ox) / dx)
  if (dy > 1e-5) minT = Math.min(minT, (maxY - oy) / dy)
  else if (dy < -1e-5) minT = Math.min(minT, (minY - oy) / dy)
  return minT
}

const DEFAULT_WAYPOINTS: Vec2[] = [
  { x: 0.84, y: 0.24 },
  { x: 0.78, y: 0.78 },
  { x: 0.18, y: 0.74 },
  { x: 0.2, y: 0.26 },
]

export const SocialNavMini: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const stateRef = useRef<{
    robot: Vec2
    heading: number
    trail: Vec2[]
    goal: Vec2
    waypointIdx: number
    customGoal: boolean
  }>({
    robot: { x: 0.16, y: 0.52 },
    heading: -0.2,
    trail: [],
    goal: { ...DEFAULT_WAYPOINTS[0] },
    waypointIdx: 0,
    customGoal: false,
  })

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = Math.max(0.1, Math.min(0.9, (e.clientX - rect.left) / rect.width))
    const ny = Math.max(0.16, Math.min(0.84, (e.clientY - rect.top) / rect.height))
    stateRef.current.goal = { x: nx, y: ny }
    stateRef.current.customGoal = true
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

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) * 0.001)
      lastNow = now
      const elapsed = now * 0.001

      const padX = 16
      const padY = 16
      const roomW = Math.max(40, width - padX * 2)
      const roomH = Math.max(40, height - padY * 2)
      const toPx = (v: Vec2) => ({
        x: padX + v.x * roomW,
        y: padY + v.y * roomH,
      })

      // Scene:
      // 1) Vis-a-vis F-formation (two conversing people in center-left)
      const fCenter: Vec2 = { x: 0.44, y: 0.5 }
      const p1: Vec2 = { x: fCenter.x - 0.055, y: fCenter.y }
      const p2: Vec2 = { x: fCenter.x + 0.055, y: fCenter.y }

      // 2) Gently walking human on right side with predicted future trajectory
      const walkAngle = reducedMotion ? 0.6 : elapsed * 0.45
      const walker: Vec2 = {
        x: 0.72 + Math.cos(walkAngle) * 0.06,
        y: 0.5 + Math.sin(walkAngle) * 0.22,
      }
      const walkerNext: Vec2 = {
        x: 0.72 + Math.cos(walkAngle + 0.45) * 0.06,
        y: 0.5 + Math.sin(walkAngle + 0.45) * 0.22,
      }

      const fPx = toPx(fCenter)
      const p1Px = toPx(p1)
      const p2Px = toPx(p2)
      const wPx = toPx(walker)
      const wNextPx = toPx(walkerNext)

      const s = stateRef.current
      const rPx = toPx(s.robot)
      const gPx = toPx(s.goal)

      // Socially-aware potential-field steering (avoids F-formation O-space & walker's predicted path!)
      if (!reducedMotion) {
        let fx = gPx.x - rPx.x
        let fy = gPx.y - rPx.y
        const distGoal = Math.hypot(fx, fy)

        if (distGoal < 12) {
          s.waypointIdx = (s.waypointIdx + 1) % DEFAULT_WAYPOINTS.length
          s.goal = { ...DEFAULT_WAYPOINTS[s.waypointIdx] }
          s.customGoal = false
        } else {
          fx /= distGoal
          fy /= distGoal

          // Repulsive social zones (F-formation O-space + walking human + predicted spot)
          const repulsors = [
            { x: fPx.x, y: fPx.y, r: 44, weight: 2.3 },
            { x: wPx.x, y: wPx.y, r: 28, weight: 1.8 },
            { x: wNextPx.x, y: wNextPx.y, r: 24, weight: 1.1 },
          ]

          for (const rep of repulsors) {
            const dx = rPx.x - rep.x
            const dy = rPx.y - rep.y
            const d = Math.hypot(dx, dy) || 1
            if (d < rep.r * 1.45) {
              const push = Math.pow(1 - d / (rep.r * 1.45), 1.6) * rep.weight
              // Add slight tangential bias so robot arcs gracefully around rather than stalling head-on
              fx += (dx / d) * push - (dy / d) * push * 0.35
              fy += (dy / d) * push + (dx / d) * push * 0.35
            }
          }

          const desiredHeading = Math.atan2(fy, fx)
          let diff = desiredHeading - s.heading
          while (diff > Math.PI) diff -= Math.PI * 2
          while (diff < -Math.PI) diff += Math.PI * 2
          s.heading += diff * Math.min(1, dt * 4.8)

          const speedPx = 38
          const nextX = Math.max(
            padX + 10,
            Math.min(width - padX - 10, rPx.x + Math.cos(s.heading) * speedPx * dt),
          )
          const nextY = Math.max(
            padY + 10,
            Math.min(height - padY - 10, rPx.y + Math.sin(s.heading) * speedPx * dt),
          )
          s.robot = {
            x: (nextX - padX) / roomW,
            y: (nextY - padY) / roomH,
          }

          // Record soft breadcrumb trail
          const lastTrail = s.trail[s.trail.length - 1]
          if (
            !lastTrail ||
            Math.hypot(lastTrail.x - s.robot.x, lastTrail.y - s.robot.y) > 0.014
          ) {
            s.trail.push({ ...s.robot })
            if (s.trail.length > 42) s.trail.shift()
          }
        }
      }

      const curRPx = toPx(s.robot)
      ctx.clearRect(0, 0, width, height)

      // 1) Subtle room perimeter & architectural bounds
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.1)'
      ctx.lineWidth = 1
      ctx.strokeRect(padX, padY, roomW, roomH)

      // 2) Delicate raycasted 360-deg LiDAR fan (stops cleanly at humans & room walls!)
      const obstacles: Obstacle[] = [
        { x: p1Px.x, y: p1Px.y, r: 6.5, kind: 'f-formation' },
        { x: p2Px.x, y: p2Px.y, r: 6.5, kind: 'f-formation' },
        { x: wPx.x, y: wPx.y, r: 6.5, kind: 'human' },
      ]

      const numRays = 26
      const maxRange = 92
      const hitPoints: { x: number; y: number; isHuman: boolean }[] = []

      ctx.save()
      ctx.beginPath()
      for (let i = 0; i < numRays; i++) {
        const ang = s.heading + (i / numRays) * Math.PI * 2
        const dx = Math.cos(ang)
        const dy = Math.sin(ang)

        let bestT = Math.min(
          maxRange,
          rayBoxHit(curRPx.x, curRPx.y, dx, dy, padX, width - padX, padY, height - padY),
        )
        let hitHuman = false
        for (const obs of obstacles) {
          const t = rayCircleHit(curRPx.x, curRPx.y, dx, dy, obs.x, obs.y, obs.r)
          if (t < bestT) {
            bestT = t
            hitHuman = true
          }
        }

        const hx = curRPx.x + dx * bestT
        const hy = curRPx.y + dy * bestT
        ctx.moveTo(curRPx.x, curRPx.y)
        ctx.lineTo(hx, hy)
        if (bestT < maxRange - 0.5) {
          hitPoints.push({ x: hx, y: hy, isHuman: hitHuman })
        }
      }
      ctx.strokeStyle = 'rgba(27, 94, 87, 0.16)'
      ctx.lineWidth = 0.75
      ctx.stroke()

      // Subtle laser scan endpoints
      hitPoints.forEach((hp) => {
        ctx.beginPath()
        ctx.arc(hp.x, hp.y, hp.isHuman ? 1.8 : 1.15, 0, Math.PI * 2)
        ctx.fillStyle = hp.isHuman
          ? 'rgba(184, 86, 54, 0.75)'
          : 'rgba(27, 94, 87, 0.32)'
        ctx.fill()
      })
      ctx.restore()

      // 3) F-Formation social space (O-space ellipse around conversing pair)
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(fPx.x, fPx.y, 33, 21, 0, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(184, 86, 54, 0.06)'
      ctx.fill()
      ctx.setLineDash([3, 3.5])
      ctx.strokeStyle = 'rgba(184, 86, 54, 0.45)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.setLineDash([])

      // Subtle F-formation label
      ctx.font = '500 8px "JetBrains Mono", monospace'
      ctx.textAlign = 'center'
      ctx.fillStyle = 'rgba(184, 86, 54, 0.75)'
      ctx.fillText('F-FORMATION', fPx.x, fPx.y + 30)
      ctx.restore()

      // 4) Predicted trajectory arc for the walking human
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(wPx.x, wPx.y)
      ctx.lineTo(wNextPx.x, wNextPx.y)
      ctx.setLineDash([2.5, 2.5])
      ctx.strokeStyle = 'rgba(43, 91, 132, 0.5)'
      ctx.lineWidth = 1.1
      ctx.stroke()
      ctx.setLineDash([])

      // Predicted future position ghost dot
      ctx.beginPath()
      ctx.arc(wNextPx.x, wNextPx.y, 2.6, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(43, 91, 132, 0.5)'
      ctx.lineWidth = 0.9
      ctx.stroke()
      ctx.restore()

      // 5) Draw humans (clean editorial rings)
      const drawHuman = (pt: Vec2, color: string) => {
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2)
        ctx.fillStyle = '#FAF8F4'
        ctx.fill()
        ctx.lineWidth = 1.5
        ctx.strokeStyle = color
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 1.4, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.fill()
      }
      drawHuman(p1Px, '#B85636')
      drawHuman(p2Px, '#B85636')
      drawHuman(wPx, '#2B5B84')

      // 6) Soft robot breadcrumb path
      if (s.trail.length > 1) {
        ctx.save()
        for (let i = 1; i < s.trail.length; i++) {
          const a = toPx(s.trail[i - 1])
          const b = toPx(s.trail[i])
          const alpha = (i / s.trail.length) * 0.42
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.strokeStyle = `rgba(27, 94, 87, ${alpha})`
          ctx.lineWidth = 1.4
          ctx.stroke()
        }
        ctx.restore()
      }

      // 7) Goal target crosshair
      ctx.save()
      ctx.strokeStyle = 'rgba(27, 94, 87, 0.65)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(gPx.x, gPx.y, 4.5, 0, Math.PI * 2)
      ctx.moveTo(gPx.x - 7, gPx.y)
      ctx.lineTo(gPx.x - 2.5, gPx.y)
      ctx.moveTo(gPx.x + 2.5, gPx.y)
      ctx.lineTo(gPx.x + 7, gPx.y)
      ctx.moveTo(gPx.x, gPx.y - 7)
      ctx.lineTo(gPx.x, gPx.y - 2.5)
      ctx.moveTo(gPx.x, gPx.y + 2.5)
      ctx.lineTo(gPx.x, gPx.y + 7)
      ctx.stroke()
      ctx.restore()

      // 8) Minimalist autonomous robot chassis + heading chevron
      ctx.save()
      ctx.translate(curRPx.x, curRPx.y)
      ctx.rotate(s.heading)

      ctx.beginPath()
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2)
      ctx.fillStyle = '#181A18'
      ctx.fill()
      ctx.lineWidth = 1.2
      ctx.strokeStyle = '#FAF8F4'
      ctx.stroke()

      // Forward heading pointer
      ctx.beginPath()
      ctx.moveTo(3.5, 0)
      ctx.lineTo(-1.8, -2.5)
      ctx.lineTo(-0.8, 0)
      ctx.lineTo(-1.8, 2.5)
      ctx.closePath()
      ctx.fillStyle = '#FAF8F4'
      ctx.fill()
      ctx.restore()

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
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#1B5E57]" />
          <span>SEMAFORR · LIDAR + SOCIAL</span>
        </span>
        <span className="text-[#7D827A]">Click to set goal</span>
      </div>

      {/* Delicate interactive floor-plan canvas */}
      <div
        ref={containerRef}
        onClick={handleClick}
        className="relative h-[168px] w-full paper-grid cursor-crosshair select-none"
        title="Click anywhere to set a navigation goal"
      >
        <canvas
          ref={canvasRef}
          aria-label="Mini interactive simulation of a socially-aware robot using LiDAR to navigate around conversing humans and a walking pedestrian"
          className="h-full w-full"
        />
        <span className="pointer-events-none absolute top-2 left-2 h-2 w-2 border-t border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute top-2 right-2 h-2 w-2 border-t border-r border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 border-b border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 border-b border-r border-[#C9C1B2]" />
      </div>
    </div>
  )
}
