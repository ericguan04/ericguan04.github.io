import React, { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'

type ProtocolStage = 'lysate' | 'bind' | 'wash' | 'elute'

interface StageMeta {
  id: ProtocolStage
  label: string
  shortLabel: string
  bayIndex: number
  volumeUl: number
  colorRgb: [number, number, number]
  hex: string
  plrMethod: string
}

const STAGES: StageMeta[] = [
  {
    id: 'lysate',
    label: '1. Lysate',
    shortLabel: 'Lysate',
    bayIndex: 0,
    volumeUl: 200,
    colorRgb: [196, 141, 68], // warm ochre amber
    hex: '#C48D44',
    plrMethod: 'load_lysate',
  },
  {
    id: 'bind',
    label: '2. IMAC Bind',
    shortLabel: 'Bind',
    bayIndex: 1,
    volumeUl: 150,
    colorRgb: [184, 86, 54], // terracotta resin suspension
    hex: '#B85636',
    plrMethod: 'mix_ni_nta',
  },
  {
    id: 'wash',
    label: '3. Wash',
    shortLabel: 'Wash',
    bayIndex: 2,
    volumeUl: 180,
    colorRgb: [43, 91, 132], // slate-cobalt wash buffer
    hex: '#2B5B84',
    plrMethod: 'wash_buffer',
  },
  {
    id: 'elute',
    label: '4. Elute',
    shortLabel: 'Elute',
    bayIndex: 3,
    volumeUl: 100,
    colorRgb: [27, 94, 87], // luminous botanical lab-teal pure protein
    hex: '#1B5E57',
    plrMethod: 'elute_protein',
  },
]

const STAGE_MAP: Record<ProtocolStage, StageMeta> = {
  lysate: STAGES[0],
  bind: STAGES[1],
  wash: STAGES[2],
  elute: STAGES[3],
}

type RobotPhase =
  | 'MOVE_SOURCE'
  | 'DESCEND_SOURCE'
  | 'ASPIRATE'
  | 'ASCEND_SOURCE'
  | 'MOVE_COL'
  | 'DESCEND_COL'
  | 'DISPENSE'
  | 'ASCEND_COL'

interface ColumnState {
  stage: ProtocolStage | null
  fill: number // 0..1
  ripple: number // 0..1 decaying ripple
  quality: number // 0..1 (affected by flow rate regime)
}

interface Pt2D {
  x: number
  y: number
}

const NUM_COLS = 12
const NUM_ROWS = 8
const ROW_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function rgbStr(rgb: [number, number, number], alpha = 1): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}

// Compute realistic A280 yield & flow regime from aspiration flow rate (uL/s)
function evaluateFlowRegime(flowRate: number): {
  regime: 'SLOW DRAW' | 'LAMINAR OPTIMAL' | 'BEAD SHEAR'
  yieldPct: number
  color: string
  shearIntensity: number
} {
  if (flowRate < 65) {
    // Incomplete aspiration / sluggish dead-volume lag
    const t = Math.max(0, (flowRate - 20) / 45)
    return {
      regime: 'SLOW DRAW',
      yieldPct: Math.round(74 + t * 14),
      color: '#2B5B84',
      shearIntensity: 0,
    }
  }
  if (flowRate <= 150) {
    // Sweet spot: matches manual IMAC yield & SDS-PAGE purity
    const distFromPeak = Math.abs(flowRate - 110) / 45
    return {
      regime: 'LAMINAR OPTIMAL',
      yieldPct: Math.round(97 - distFromPeak * 4),
      color: '#1B5E57',
      shearIntensity: 0,
    }
  }
  // Too fast: bead shearing & turbulent air entrainment
  const over = Math.min(1, (flowRate - 150) / 90)
  return {
    regime: 'BEAD SHEAR',
    yieldPct: Math.round(88 - over * 29),
    color: '#B85636',
    shearIntensity: over,
  }
}

function createInitialColumns(): ColumnState[] {
  // Pre-seed first 4 columns with progressive purification stages so the deck feels alive immediately
  return Array.from({ length: NUM_COLS }, (_, idx) => {
    if (idx < 2) {
      return { stage: 'elute', fill: 0.88, ripple: 0, quality: 0.96 }
    }
    if (idx < 4) {
      return { stage: 'wash', fill: 0.82, ripple: 0, quality: 0.94 }
    }
    if (idx < 6) {
      return { stage: 'bind', fill: 0.78, ripple: 0, quality: 0.92 }
    }
    return { stage: 'lysate', fill: 0.65, ripple: 0, quality: 0.9 }
  })
}

export const LiquidHandlerCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const [stage, setStage] = useState<ProtocolStage>('elute')
  const [flowRate, setFlowRate] = useState<number>(115)
  const [isPlaying, setIsPlaying] = useState<boolean>(true)
  const [activeColDisplay, setActiveColDisplay] = useState<number>(4)
  const [phaseDisplay, setPhaseDisplay] = useState<'aspirate' | 'dispense' | 'move'>('move')
  const [hoveredCol, setHoveredCol] = useState<number | null>(null)

  // Mutable animation refs for silky 60fps without React re-render overhead
  const stageRef = useRef<ProtocolStage>(stage)
  const flowRateRef = useRef<number>(flowRate)
  const isPlayingRef = useRef<boolean>(isPlaying)
  const hoveredColRef = useRef<number | null>(null)
  const columnsRef = useRef<ColumnState[]>(createInitialColumns())

  // Store projected column hit boxes for interactive click-to-pipette
  const colHitBoxesRef = useRef<
    { col: number; minX: number; maxX: number; minY: number; maxY: number }[]
  >([])

  const robotRef = useRef<{
    phase: RobotPhase
    t: number
    x: number // deck X coordinate (troughs = -3.8..-1.7, plate cols 0..11 = 0..11)
    z: number // height above deck (0 = inside well/trough, 1 = travel clearance)
    startX: number
    targetCol: number
    queuedCol: number | null
    tipFill: number // 0..1 liquid inside the 8 tips
    tipStage: ProtocolStage
  }>({
    phase: 'MOVE_SOURCE',
    t: 0,
    x: 3.0,
    z: 1.0,
    startX: 3.0,
    targetCol: 4,
    queuedCol: null,
    tipFill: 0,
    tipStage: 'elute',
  })

  useEffect(() => {
    stageRef.current = stage
  }, [stage])

  useEffect(() => {
    flowRateRef.current = flowRate
  }, [flowRate])

  useEffect(() => {
    isPlayingRef.current = isPlaying
  }, [isPlaying])

  useEffect(() => {
    hoveredColRef.current = hoveredCol
  }, [hoveredCol])

  const handleResetDeck = () => {
    columnsRef.current = Array.from({ length: NUM_COLS }, () => ({
      stage: null,
      fill: 0,
      ripple: 0,
      quality: 1,
    }))
    robotRef.current = {
      phase: 'MOVE_SOURCE',
      t: 0,
      x: -2.0,
      z: 1.0,
      startX: -2.0,
      targetCol: 0,
      queuedCol: null,
      tipFill: 0,
      tipStage: stageRef.current,
    }
    setActiveColDisplay(0)
    setIsPlaying(true)
  }

  const handleSelectColumn = (colIdx: number) => {
    const r = robotRef.current
    r.queuedCol = colIdx
    setActiveColDisplay(colIdx)
    if (!isPlayingRef.current) {
      setIsPlaying(true)
    }
    // If currently moving toward a different column, redirect immediately
    if (r.phase === 'MOVE_COL') {
      r.startX = r.x
      r.targetCol = colIdx
      r.queuedCol = null
      r.t = 0
    } else if (r.phase === 'MOVE_SOURCE' || r.phase === 'ASCEND_COL') {
      r.targetCol = colIdx
      r.queuedCol = null
    }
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
    let lastReportedCol = -1
    let lastReportedPhase: 'aspirate' | 'dispense' | 'move' = 'move'

    // Helper to get reagent trough X position on deck
    const getTroughX = (bayIndex: number) => -4.15 + bayIndex * 0.88

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) * 0.001)
      lastNow = now
      const elapsed = now * 0.001

      const curStage = stageRef.current
      const curFlow = flowRateRef.current
      const { shearIntensity, yieldPct } = evaluateFlowRegime(curFlow)
      const r = robotRef.current

      // 1) Advance robot state machine
      if (isPlayingRef.current && !reducedMotion) {
        // Flow rate governs aspirate/dispense speed directly
        const pipettingDuration = Math.max(0.28, 1.35 - ((curFlow - 20) / 220) * 1.02)
        const moveDuration = 0.52
        const zDuration = 0.24

        const sourceX = getTroughX(STAGE_MAP[curStage].bayIndex)

        if (r.phase === 'MOVE_SOURCE') {
          r.t += dt / moveDuration
          const p = Math.min(1, r.t)
          r.x = lerp(r.startX, sourceX, easeInOutCubic(p))
          r.z = 1.0
          if (p >= 1) {
            r.phase = 'DESCEND_SOURCE'
            r.t = 0
            r.tipStage = curStage
          }
        } else if (r.phase === 'DESCEND_SOURCE') {
          r.t += dt / zDuration
          const p = Math.min(1, r.t)
          r.x = sourceX
          r.z = lerp(1.0, 0.0, easeInOutCubic(p))
          if (p >= 1) {
            r.phase = 'ASPIRATE'
            r.t = 0
          }
        } else if (r.phase === 'ASPIRATE') {
          r.t += dt / pipettingDuration
          const p = Math.min(1, r.t)
          // Slightly lower fill when under-aspirating very slowly
          const maxFill = curFlow < 55 ? 0.72 : 0.94
          r.tipFill = easeInOutCubic(p) * maxFill
          if (p >= 1) {
            r.phase = 'ASCEND_SOURCE'
            r.t = 0
          }
        } else if (r.phase === 'ASCEND_SOURCE') {
          r.t += dt / zDuration
          const p = Math.min(1, r.t)
          r.z = lerp(0.0, 1.0, easeInOutCubic(p))
          if (p >= 1) {
            if (r.queuedCol !== null) {
              r.targetCol = r.queuedCol
              r.queuedCol = null
            }
            r.startX = r.x
            r.phase = 'MOVE_COL'
            r.t = 0
          }
        } else if (r.phase === 'MOVE_COL') {
          r.t += dt / moveDuration
          const p = Math.min(1, r.t)
          r.x = lerp(r.startX, r.targetCol, easeInOutCubic(p))
          r.z = 1.0
          if (p >= 1) {
            r.phase = 'DESCEND_COL'
            r.t = 0
          }
        } else if (r.phase === 'DESCEND_COL') {
          r.t += dt / zDuration
          const p = Math.min(1, r.t)
          r.x = r.targetCol
          r.z = lerp(1.0, 0.0, easeInOutCubic(p))
          if (p >= 1) {
            r.phase = 'DISPENSE'
            r.t = 0
          }
        } else if (r.phase === 'DISPENSE') {
          r.t += dt / pipettingDuration
          const p = Math.min(1, r.t)
          const eased = easeInOutCubic(p)
          r.tipFill = (1 - eased) * (curFlow < 55 ? 0.72 : 0.94)
          const colState = columnsRef.current[r.targetCol]
          colState.stage = r.tipStage
          colState.fill = lerp(colState.fill, 0.88, eased * 0.45 + 0.1)
          colState.ripple = Math.max(colState.ripple, 1.0 - p * 0.35)
          colState.quality = yieldPct / 100
          if (p >= 1) {
            colState.fill = 0.88
            colState.ripple = 1.0
            r.tipFill = 0
            r.phase = 'ASCEND_COL'
            r.t = 0
          }
        } else if (r.phase === 'ASCEND_COL') {
          r.t += dt / zDuration
          const p = Math.min(1, r.t)
          r.z = lerp(0.0, 1.0, easeInOutCubic(p))
          if (p >= 1) {
            const nextCol =
              r.queuedCol !== null ? r.queuedCol : (r.targetCol + 1) % NUM_COLS
            r.queuedCol = null
            r.targetCol = nextCol
            r.startX = r.x
            r.phase = 'MOVE_SOURCE'
            r.t = 0
          }
        }
      }

      // Decay well ripples smoothly
      columnsRef.current.forEach((c) => {
        if (c.ripple > 0) {
          c.ripple = Math.max(0, c.ripple - dt * 1.45)
        }
      })

      // Sync minimal React readouts only when values actually change
      const reportedPhase: 'aspirate' | 'dispense' | 'move' =
        r.phase === 'ASPIRATE'
          ? 'aspirate'
          : r.phase === 'DISPENSE'
            ? 'dispense'
            : 'move'
      if (r.targetCol !== lastReportedCol) {
        lastReportedCol = r.targetCol
        setActiveColDisplay(r.targetCol)
      }
      if (reportedPhase !== lastReportedPhase) {
        lastReportedPhase = reportedPhase
        setPhaseDisplay(reportedPhase)
      }

      // 2) Setup responsive isometric deck projection
      // World coordinates:
      // wx in [-4.8 .. 11.8] (troughs at -4.15..-1.51, 96-well cols at 0..11)
      // wy in [0 .. 7] (rows A..H)
      // wz in [0 .. 2.7] (deck=0, gantry=2.55)
      ctx.clearRect(0, 0, width, height)

      const unit = Math.min(width / 22.0, height / 9.7)
      const originX = width * 0.355
      const originY = height * 0.585

      // Refined shallow architectural axonometric basis
      const iso = (wx: number, wy: number, wz = 0): Pt2D => {
        const x = originX + (wx * 0.96 - (wy - 3.5) * 0.36) * unit
        const y = originY + (wx * 0.14 + (wy - 3.5) * 0.44 - wz * 0.98) * unit
        return { x, y }
      }

      const drawQuad = (pts: Pt2D[], fill?: string, stroke?: string, lineWidth = 1) => {
        ctx.beginPath()
        ctx.moveTo(pts[0].x, pts[0].y)
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y)
        ctx.closePath()
        if (fill) {
          ctx.fillStyle = fill
          ctx.fill()
        }
        if (stroke) {
          ctx.strokeStyle = stroke
          ctx.lineWidth = lineWidth
          ctx.stroke()
        }
      }

      // 3) Deck Base Plate (subtle architectural deck outline)
      const deckCorners = [
        iso(-5.05, -0.9, 0),
        iso(12.05, -0.9, 0),
        iso(12.05, 7.95, 0),
        iso(-5.05, 7.95, 0),
      ]
      drawQuad(deckCorners, 'rgba(250, 248, 244, 0.72)', 'rgba(209, 201, 187, 0.85)', 1)

      // Subtle deck carrier divider line between Reagent Station & 96-Well Station
      const divA = iso(-0.92, -0.75, 0)
      const divB = iso(-0.92, 7.8, 0)
      ctx.beginPath()
      ctx.moveTo(divA.x, divA.y)
      ctx.lineTo(divB.x, divB.y)
      ctx.setLineDash([3, 4])
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.11)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.setLineDash([])

      // 4) Station A: 4-Bay Reagent Troughs (left side)
      STAGES.forEach((st) => {
        const bx = getTroughX(st.bayIndex)
        const halfW = 0.33
        const y0 = -0.35
        const y1 = 7.35
        const wallH = 0.32
        const isActiveBay = st.id === curStage

        // Subtle base shadow
        drawQuad(
          [
            iso(bx - halfW, y0, 0),
            iso(bx + halfW, y0, 0),
            iso(bx + halfW, y1, 0),
            iso(bx - halfW, y1, 0),
          ],
          'rgba(24, 26, 24, 0.04)',
        )

        // Front & side trough walls
        drawQuad(
          [
            iso(bx - halfW, y1, 0),
            iso(bx + halfW, y1, 0),
            iso(bx + halfW, y1, wallH),
            iso(bx - halfW, y1, wallH),
          ],
          'rgba(243, 239, 231, 0.9)',
          isActiveBay ? rgbStr(st.colorRgb, 0.7) : 'rgba(195, 188, 175, 0.8)',
          isActiveBay ? 1.2 : 0.9,
        )

        // Reagent liquid surface inside trough
        const liqH = wallH * 0.72
        drawQuad(
          [
            iso(bx - halfW + 0.04, y0 + 0.08, liqH),
            iso(bx + halfW - 0.04, y0 + 0.08, liqH),
            iso(bx + halfW - 0.04, y1 - 0.08, liqH),
            iso(bx - halfW + 0.04, y1 - 0.08, liqH),
          ],
          rgbStr(st.colorRgb, isActiveBay ? 0.36 : 0.16),
          rgbStr(st.colorRgb, isActiveBay ? 0.65 : 0.25),
          0.9,
        )

        // Top trough rim
        drawQuad(
          [
            iso(bx - halfW, y0, wallH),
            iso(bx + halfW, y0, wallH),
            iso(bx + halfW, y1, wallH),
            iso(bx - halfW, y1, wallH),
          ],
          undefined,
          isActiveBay ? rgbStr(st.colorRgb, 0.85) : 'rgba(175, 168, 155, 0.75)',
          isActiveBay ? 1.3 : 0.9,
        )

        // Minimal bay label in front of each trough (compact index on narrow screens to avoid overlap)
        const lbl = iso(bx, y1 + 0.68, 0)
        ctx.save()
        const compactLabels = width < 560
        ctx.font = compactLabels
          ? '600 9px "JetBrains Mono", monospace'
          : '500 9px "JetBrains Mono", monospace'
        ctx.textAlign = 'center'
        ctx.fillStyle = isActiveBay ? st.hex : 'rgba(125, 130, 122, 0.8)'
        ctx.fillText(
          compactLabels ? String(st.bayIndex + 1) : st.shortLabel.toUpperCase(),
          lbl.x,
          lbl.y,
        )
        ctx.restore()
      })

      // 5) Station B: 96-Well IMAC Purification Plate (12 cols x 8 rows)
      const plateH = 0.28
      const px0 = -0.58
      const px1 = 11.58
      const py0 = -0.55
      const py1 = 7.55

      // Plate soft drop shadow
      drawQuad(
        [iso(px0 + 0.08, py0 + 0.12, 0), iso(px1 + 0.12, py0 + 0.12, 0), iso(px1 + 0.12, py1 + 0.16, 0), iso(px0 + 0.08, py1 + 0.16, 0)],
        'rgba(24, 26, 24, 0.055)',
      )

      // Plate front skirt
      drawQuad(
        [iso(px0, py1, 0), iso(px1, py1, 0), iso(px1, py1, plateH), iso(px0, py1, plateH)],
        '#EFEAE0',
        '#CFC7B8',
        1,
      )
      // Plate left skirt
      drawQuad(
        [iso(px0, py0, 0), iso(px0, py1, 0), iso(px0, py1, plateH), iso(px0, py0, plateH)],
        '#E8E2D6',
        '#CFC7B8',
        1,
      )
      // Plate top deck surface
      drawQuad(
        [iso(px0, py0, plateH), iso(px1, py0, plateH), iso(px1, py1, plateH), iso(px0, py1, plateH)],
        '#FAF8F4',
        '#C9C1B2',
        1.15,
      )

      // Compute hit boxes & draw active/hovered column highlight rails
      const hitBoxes: {
        col: number
        minX: number
        maxX: number
        minY: number
        maxY: number
      }[] = []

      for (let c = 0; c < NUM_COLS; c++) {
        const cTop = iso(c, -0.35, plateH)
        const cBot = iso(c, 7.35, plateH)
        hitBoxes.push({
          col: c,
          minX: Math.min(cTop.x, cBot.x) - unit * 0.44,
          maxX: Math.max(cTop.x, cBot.x) + unit * 0.44,
          minY: Math.min(cTop.y, cBot.y) - unit * 0.25,
          maxY: Math.max(cTop.y, cBot.y) + unit * 0.45,
        })

        const isTargetCol = c === r.targetCol
        const isHovered = c === hoveredColRef.current

        if (isTargetCol || isHovered) {
          drawQuad(
            [
              iso(c - 0.44, -0.4, plateH),
              iso(c + 0.44, -0.4, plateH),
              iso(c + 0.44, 7.4, plateH),
              iso(c - 0.44, 7.4, plateH),
            ],
            isHovered
              ? 'rgba(27, 94, 87, 0.08)'
              : 'rgba(27, 94, 87, 0.045)',
            isHovered
              ? 'rgba(27, 94, 87, 0.55)'
              : 'rgba(27, 94, 87, 0.28)',
            isHovered ? 1.15 : 0.9,
          )
        }
      }
      colHitBoxesRef.current = hitBoxes

      // Draw all 96 wells (back-to-front by row, left-to-right by column)
      const wellRx = unit * 0.34
      const wellRy = unit * 0.21

      for (let row = 0; row < NUM_ROWS; row++) {
        // Subtle row label (A..H) on right edge of plate
        const rowLbl = iso(11.98, row, plateH)
        ctx.save()
        ctx.font = '400 8.5px "JetBrains Mono", monospace'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = 'rgba(125, 130, 122, 0.72)'
        ctx.fillText(ROW_LABELS[row], rowLbl.x, rowLbl.y)
        ctx.restore()

        for (let col = 0; col < NUM_COLS; col++) {
          const center = iso(col, row, plateH)
          const colState = columnsRef.current[col]

          // Well outer rim
          ctx.beginPath()
          ctx.ellipse(center.x, center.y, wellRx, wellRy, 0, 0, Math.PI * 2)
          ctx.fillStyle = '#F3EFE7'
          ctx.fill()
          ctx.strokeStyle = 'rgba(182, 174, 160, 0.78)'
          ctx.lineWidth = 0.85
          ctx.stroke()

          // Liquid meniscus inside well if filled
          if (colState.stage && colState.fill > 0.02) {
            const stMeta = STAGE_MAP[colState.stage]
            const fillScale = 0.45 + colState.fill * 0.43
            const alpha = 0.28 + colState.fill * 0.46 * Math.max(0.55, colState.quality)

            ctx.beginPath()
            ctx.ellipse(
              center.x,
              center.y + 0.5,
              wellRx * fillScale,
              wellRy * fillScale,
              0,
              0,
              Math.PI * 2,
            )
            ctx.fillStyle = rgbStr(stMeta.colorRgb, alpha)
            ctx.fill()

            // Specular meniscus rim highlight
            ctx.beginPath()
            ctx.ellipse(
              center.x,
              center.y + 0.4,
              wellRx * fillScale * 0.78,
              wellRy * fillScale * 0.72,
              0,
              Math.PI * 1.1,
              Math.PI * 1.85,
            )
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)'
            ctx.lineWidth = 0.85
            ctx.stroke()

            // Expanding meniscus ripple when actively dispensed
            if (colState.ripple > 0.02) {
              const ripScale = 0.55 + (1 - colState.ripple) * 0.78
              ctx.beginPath()
              ctx.ellipse(
                center.x,
                center.y,
                wellRx * ripScale,
                wellRy * ripScale,
                0,
                0,
                Math.PI * 2,
              )
              ctx.strokeStyle = rgbStr(stMeta.colorRgb, colState.ripple * 0.65)
              ctx.lineWidth = 1.1
              ctx.stroke()
            }
          }
        }
      }

      // Column numbers (1..12) along front edge of 96-well plate
      for (let col = 0; col < NUM_COLS; col++) {
        const lbl = iso(col, 8.05, 0)
        const isActive = col === r.targetCol || col === hoveredColRef.current
        ctx.save()
        ctx.font = isActive
          ? '600 9.5px "JetBrains Mono", monospace'
          : '400 8.5px "JetBrains Mono", monospace'
        ctx.textAlign = 'center'
        ctx.fillStyle = isActive ? '#1B5E57' : 'rgba(125, 130, 122, 0.78)'
        ctx.fillText(String(col + 1), lbl.x, lbl.y)
        ctx.restore()
      }

      // 6) Overhead X-Axis Gantry Rail (clean architectural framing)
      const gantryZ = 2.34
      const railBackL = iso(-4.9, -0.5, gantryZ)
      const railBackR = iso(11.9, -0.5, gantryZ)
      const railFrontL = iso(-4.9, 7.5, gantryZ)
      const railFrontR = iso(11.9, 7.5, gantryZ)

      // Subtle guide rails along back & front of gantry
      ctx.save()
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.14)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(railBackL.x, railBackL.y)
      ctx.lineTo(railBackR.x, railBackR.y)
      ctx.stroke()

      ctx.strokeStyle = 'rgba(24, 26, 24, 0.08)'
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(railFrontL.x, railFrontL.y)
      ctx.lineTo(railFrontR.x, railFrontR.y)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()

      // 7) 8-Channel Robotic Pipette Head (gliding in X, descending in Z)
      const tipBaseZ = lerp(0.32, 1.18, r.z) // bottom of pipette tips
      const tipTopZ = tipBaseZ + 0.84 // top of pipette tips (attached to barrels)
      const manifoldZ = tipTopZ + 0.32
      const activeFluidRgb = STAGE_MAP[r.tipStage].colorRgb

      // Vertical carriage drop shadow on deck
      const shadowA = iso(r.x, -0.2, 0.05)
      const shadowB = iso(r.x, 7.2, 0.05)
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(shadowA.x, shadowA.y)
      ctx.lineTo(shadowB.x, shadowB.y)
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.07)'
      ctx.lineWidth = 6
      ctx.lineCap = 'round'
      ctx.stroke()
      ctx.restore()

      // Draw vertical Z-guide column connecting gantry to 8-channel manifold
      const gantryBackAnchor = iso(r.x, -0.5, gantryZ)
      const gantryFrontAnchor = iso(r.x, 7.5, gantryZ)
      const manifoldBack = iso(r.x, -0.25, manifoldZ)
      const manifoldFront = iso(r.x, 7.25, manifoldZ)

      ctx.save()
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.22)'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(gantryBackAnchor.x, gantryBackAnchor.y)
      ctx.lineTo(manifoldBack.x, manifoldBack.y)
      ctx.moveTo(gantryFrontAnchor.x, gantryFrontAnchor.y)
      ctx.lineTo(manifoldFront.x, manifoldFront.y)
      ctx.stroke()

      // Overhead gantry bridge bar following X
      ctx.beginPath()
      ctx.moveTo(gantryBackAnchor.x, gantryBackAnchor.y)
      ctx.lineTo(gantryFrontAnchor.x, gantryFrontAnchor.y)
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.28)'
      ctx.lineWidth = 2.5
      ctx.lineCap = 'round'
      ctx.stroke()
      ctx.restore()

      // Draw all 8 parallel pipette channels (back row A -> front row H)
      for (let row = 0; row < NUM_ROWS; row++) {
        const tipBottom = iso(r.x, row, tipBaseZ)
        const tipTop = iso(r.x, row, tipTopZ)
        const barrelTop = iso(r.x, row, manifoldZ)

        // Precision metallic channel barrel
        ctx.beginPath()
        ctx.moveTo(barrelTop.x, barrelTop.y)
        ctx.lineTo(tipTop.x, tipTop.y)
        ctx.strokeStyle = '#363A35'
        ctx.lineWidth = 3.2
        ctx.lineCap = 'round'
        ctx.stroke()

        // Translucent tapered polypropylene pipette tip
        const halfTopW = 2.6
        const halfBotW = 0.85
        ctx.beginPath()
        ctx.moveTo(tipTop.x - halfTopW, tipTop.y)
        ctx.lineTo(tipTop.x + halfTopW, tipTop.y)
        ctx.lineTo(tipBottom.x + halfBotW, tipBottom.y)
        ctx.lineTo(tipBottom.x - halfBotW, tipBottom.y)
        ctx.closePath()
        ctx.fillStyle = 'rgba(255, 255, 255, 0.68)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(92, 97, 90, 0.55)'
        ctx.lineWidth = 0.9
        ctx.stroke()

        // Liquid column inside each of the 8 tips
        if (r.tipFill > 0.02) {
          const shearJitter =
            shearIntensity > 0 && (r.phase === 'ASPIRATE' || r.phase === 'DISPENSE')
              ? Math.sin(elapsed * 26 + row * 1.3) * 0.06 * shearIntensity
              : 0
          const f = Math.max(0.03, Math.min(0.95, r.tipFill + shearJitter))
          const liqTopZ = lerp(tipBaseZ, tipTopZ - 0.1, f)
          const liqTop = iso(r.x, row, liqTopZ)
          const halfLiqW = lerp(halfBotW, halfTopW * 0.86, f)

          ctx.beginPath()
          ctx.moveTo(liqTop.x - halfLiqW, liqTop.y)
          ctx.lineTo(liqTop.x + halfLiqW, liqTop.y)
          ctx.lineTo(tipBottom.x + halfBotW, tipBottom.y)
          ctx.lineTo(tipBottom.x - halfBotW, tipBottom.y)
          ctx.closePath()
          ctx.fillStyle = rgbStr(activeFluidRgb, 0.88)
          ctx.fill()

          // Micro-bubble / bead-shear indicator when flow rate is too high
          if (
            shearIntensity > 0.15 &&
            (r.phase === 'ASPIRATE' || r.phase === 'DISPENSE')
          ) {
            const bZ = lerp(tipBaseZ + 0.08, liqTopZ, (elapsed * 3.2 + row * 0.17) % 1)
            const bPt = iso(r.x, row, bZ)
            ctx.beginPath()
            ctx.arc(bPt.x, bPt.y, 1.35, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(255, 245, 238, ${0.85 * shearIntensity})`
            ctx.fill()
          }
        }
      }

      // 8-Channel Machined Manifold Head Bar across all 8 barrels
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(manifoldBack.x, manifoldBack.y)
      ctx.lineTo(manifoldFront.x, manifoldFront.y)
      ctx.strokeStyle = '#181A18'
      ctx.lineWidth = 6.5
      ctx.lineCap = 'round'
      ctx.stroke()

      // Subtle teal/terracotta LED status strip along manifold
      ctx.beginPath()
      ctx.moveTo(manifoldBack.x, manifoldBack.y - 1.5)
      ctx.lineTo(manifoldFront.x, manifoldFront.y - 1.5)
      ctx.strokeStyle =
        shearIntensity > 0.15
          ? '#B85636'
          : r.phase === 'ASPIRATE' || r.phase === 'DISPENSE'
            ? STAGE_MAP[r.tipStage].hex
            : 'rgba(250, 248, 244, 0.45)'
      ctx.lineWidth = 1.6
      ctx.stroke()
      ctx.restore()

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animId)
      observer.disconnect()
    }
  }, [])

  // Pointer hit-testing for clicking/hovering any column 1..12 on the 96-well plate
  const getHoveredColumn = (e: React.PointerEvent<HTMLCanvasElement>): number | null => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    for (const box of colHitBoxesRef.current) {
      if (x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY) {
        return box.col
      }
    }
    return null
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const col = getHoveredColumn(e)
    if (col !== hoveredColRef.current) {
      setHoveredCol(col)
    }
  }

  const handlePointerLeave = () => {
    setHoveredCol(null)
  }

  const handleClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const col = getHoveredColumn(e)
    if (col !== null) {
      handleSelectColumn(col)
    }
  }

  const { regime, yieldPct, color: regimeColor } = evaluateFlowRegime(flowRate)
  const activeStageMeta = STAGE_MAP[stage]
  const colNum = activeColDisplay + 1
  const plrAction = phaseDisplay === 'aspirate' ? 'aspirate' : 'dispense'
  const plrTarget =
    phaseDisplay === 'aspirate'
      ? `trough["${stage}"]`
      : `plate["A${colNum}:H${colNum}"]`

  return (
    <figure className="relative flex flex-col rounded-xl border border-[#E5DFD3] bg-[#F6F3EC]/85 shadow-[0_12px_36px_-20px_rgba(24,26,24,0.14)] overflow-hidden">
      {/* Editorial Plate Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD3] px-4 py-2.5 text-[11px] font-mono tracking-wide text-[#525750]">
        <span className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 rounded-full transition-colors duration-300"
            style={{ backgroundColor: regimeColor }}
          />
          FIG. 02 · 8-CHANNEL LIQUID HANDLER · IMAC PURIFICATION
        </span>
        <span className="text-[#7D827A] select-none hidden sm:inline">
          CLICK ANY COLUMN (1–12) TO PIPETTE
        </span>
      </div>

      {/* Isometric 2.5D Deck Canvas Viewport */}
      <div
        ref={containerRef}
        className="relative h-[290px] sm:h-[340px] w-full paper-grid select-none"
      >
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onClick={handleClick}
          aria-label="Interactive isometric visualization of an 8-channel Hamilton STARlet liquid-handling robot sweeping across a 96-well IMAC protein purification plate"
          className={`h-full w-full ${
            hoveredCol !== null ? 'cursor-pointer' : 'cursor-default'
          }`}
        />

        {/* Corner registration marks */}
        <span className="pointer-events-none absolute top-3 left-3 h-2.5 w-2.5 border-t border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute top-3 right-3 h-2.5 w-2.5 border-t border-r border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-3 right-3 h-2.5 w-2.5 border-b border-r border-[#C9C1B2]" />

        {/* Subtle live PyLabRobot callout pill */}
        <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-[10px] font-mono text-[#7D827A]">
          <code className="truncate rounded border border-[#E5DFD3] bg-[#FAF8F4]/90 px-2 py-0.5 text-[#3F443E]">
            await lh.{plrAction}({plrTarget}, vols={activeStageMeta.volumeUl}, flow_rates={flowRate})
          </code>
          {hoveredCol !== null && (
            <span className="hidden sm:inline shrink-0 rounded bg-[#1B5E57] px-2 py-0.5 text-[#FAF8F4]">
              COL {hoveredCol + 1} · A–H
            </span>
          )}
        </div>
      </div>

      {/* Controls & Telemetry Tray */}
      <div className="border-t border-[#E5DFD3] bg-[#FAF8F4] px-4 py-3.5 space-y-3.5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Protocol Stage Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap rounded-md border border-[#E5DFD3] bg-[#F3EFE7] p-0.5 text-[11px] font-mono">
              {STAGES.map((st) => {
                const active = stage === st.id
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStage(st.id)}
                    className={`rounded px-2.5 py-1 transition-all cursor-pointer ${
                      active
                        ? 'text-[#FAF8F4] shadow-xs'
                        : 'text-[#525750] hover:text-[#181A18]'
                    }`}
                    style={active ? { backgroundColor: st.hex } : undefined}
                  >
                    {st.label}
                  </button>
                )
              })}
            </div>

            {/* Play / Pause & Reset */}
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pause automated sweep' : 'Resume automated sweep'}
                className="inline-flex items-center gap-1 rounded-md border border-[#E5DFD3] bg-[#F3EFE7] px-2.5 py-1.5 font-mono text-[11px] text-[#3F443E] hover:border-[#1B5E57] hover:text-[#1B5E57] transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3 w-3" />
                    <span className="hidden sm:inline">Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" />
                    <span className="hidden sm:inline">Sweep</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleResetDeck}
                aria-label="Clear 96-well plate"
                title="Clear plate"
                className="inline-flex items-center justify-center rounded-md border border-[#E5DFD3] bg-[#F3EFE7] p-1.5 text-[#525750] hover:border-[#181A18] hover:text-[#181A18] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Aspiration Flow Rate Sweep Slider */}
          <div className="flex items-center gap-2.5 md:min-w-[260px]">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#7D827A] shrink-0">
              Flow Rate
            </span>
            <input
              type="range"
              min={20}
              max={240}
              step={5}
              value={flowRate}
              onChange={(e) => setFlowRate(Number(e.target.value))}
              aria-label="Pipette aspiration flow rate in microliters per second"
              className="temp-slider w-full"
              style={{
                background:
                  'linear-gradient(90deg, #2B5B84 0%, #1B5E57 42%, #1B5E57 60%, #B85636 100%)',
              }}
            />
            <span className="font-mono text-xs font-medium text-[#181A18] w-[62px] text-right tabular-nums shrink-0">
              {flowRate} µL/s
            </span>
          </div>
        </div>

        {/* Live Telemetry Strip (mirrors Fig. 01) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-[#ECE7DC] pt-2.5 text-[10px] font-mono">
          <div>
            <div className="text-[#7D827A]">ACTIVE COLUMN</div>
            <div className="text-[#181A18] font-medium tabular-nums">
              COL {String(colNum).padStart(2, '0')} / 12 (A–H)
            </div>
          </div>
          <div>
            <div className="text-[#7D827A]">THROUGHPUT</div>
            <div className="text-[#181A18] font-medium">8-CH · 96-WELL</div>
          </div>
          <div>
            <div className="text-[#7D827A]">A280 YIELD</div>
            <div className="text-[#181A18] font-medium tabular-nums">
              {yieldPct}% vs manual
            </div>
          </div>
          <div>
            <div className="text-[#7D827A]">FLUIDIC REGIME</div>
            <div
              className="font-medium transition-colors duration-200"
              style={{ color: regimeColor }}
            >
              {regime}
            </div>
          </div>
        </div>
      </div>

      {/* Caption */}
      <figcaption className="border-t border-[#E5DFD3] bg-[#F3EFE7]/60 px-4 py-2 text-[11px] leading-relaxed text-[#525750]">
        Built with open-source <span className="font-mono text-[#181A18]">PyLabRobot</span> on a Hamilton Microlab STARlet at MIT.
        Tune aspiration flow rate to balance throughput against resin bead shearing, or click any column to dispatch the 8-channel head.
      </figcaption>
    </figure>
  )
}
