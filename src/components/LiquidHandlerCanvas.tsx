import React, { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { FIGURE_CAPTIONS } from '../data/profile'
import { renderInlineText } from '../utils/richText'

type ProtocolStage = 'equilibrate' | 'bind' | 'wash' | 'elute'
type HeadMode = '8ch' | '96ch'
type LeftPlateKind = ProtocolStage | 'output_sample' | 'output_elute'

interface StageMeta {
  id: ProtocolStage
  shortLabel: string
  plateLabel: string
  bayIndex: number
  volumeUl: number
  colorRgb: [number, number, number]
  hex: string
  resourceName: string
  outputResourceName: string
}

// Exact 4-step magnetic-bead Ni-NTA purification workflow from protein_purification.py & MSRP-Bio poster
const STAGES: StageMeta[] = [
  {
    id: 'equilibrate',
    shortLabel: 'Equilibrate',
    plateLabel: 'EQUILIBRATION · 96-WELL',
    bayIndex: 0,
    volumeUl: 200,
    colorRgb: [94, 134, 126],
    hex: '#4E7D74',
    resourceName: 'equilibration_buffer',
    outputResourceName: 'equilibration_sample_plate',
  },
  {
    id: 'bind',
    shortLabel: 'Bind',
    plateLabel: 'INITIAL LYSATE · 96-WELL',
    bayIndex: 1,
    volumeUl: 200,
    colorRgb: [196, 138, 66],
    hex: '#B87E38',
    resourceName: 'initial_lysate',
    outputResourceName: 'lysate_sample_plate',
  },
  {
    id: 'wash',
    shortLabel: 'Wash',
    plateLabel: 'WASH BUFFER · 96-WELL',
    bayIndex: 2,
    volumeUl: 200,
    colorRgb: [43, 91, 132],
    hex: '#2B5B84',
    resourceName: 'wash_buffer',
    outputResourceName: 'wash_sample_plate',
  },
  {
    id: 'elute',
    shortLabel: 'Elute',
    plateLabel: 'ELUTION BUFFER · 96-WELL',
    bayIndex: 3,
    volumeUl: 200,
    colorRgb: [164, 58, 94],
    hex: '#A43A5E',
    resourceName: 'elution_buffer',
    outputResourceName: 'final_deep_well',
  },
]

const STAGE_MAP: Record<ProtocolStage, StageMeta> = {
  equilibrate: STAGES[0],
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
  | 'SUPERNATANT_PULL'
  | 'ASCEND_COL'
  | 'MOVE_OUT'
  | 'DESCEND_OUT'
  | 'DISPENSE_OUT'
  | 'ASCEND_OUT'

interface ColumnState {
  stage: ProtocolStage | null
  fill: number // 0..1 smooth liquid volume in wells
  ripple: number // 0..1 decaying meniscus ripple
  beadAmount: number // 0.18..1.0 remaining Ni-MAG magnetic bead pellet mass in wells
}

interface Pt2D {
  x: number
  y: number
}

const NUM_COLS = 12
const NUM_ROWS = 8
const ROW_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

// 8-ch reagent bays + dedicated OUT (waste/elute collection) trough on left carrier
const OUT_TROUGH_X = -5.22
const getTroughX = (bayIndex: number) => -4.1 + bayIndex * 0.86

// 96-well dual-plate coordinates:
// Left plate slot: cols at [-14.0 .. -3.0] -> center = -8.5
// Right magnetic-rack PCR plate: cols at [0 .. 11] -> center = 5.5
const PLATE96_LEFT_START_X = -14.0
const PLATE96_SOURCE_CENTER_X = -8.5
const PLATE96_DEST_CENTER_X = 5.5

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function rgbStr(rgb: [number, number, number], alpha = 1): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}

function evaluateFlowRegime(flowRate: number): {
  regime: 'OPTIMAL' | 'MODERATE' | 'BEAD PICKUP'
  mixSpeed: number
  fluorLabel: string
  color: string
  beadPickupIntensity: number
} {
  const mixSpeed = Math.round(25 + flowRate)
  if (flowRate <= 35) {
    const peak = 1.48 - Math.abs(flowRate - 25) * 0.015
    return {
      regime: 'OPTIMAL',
      mixSpeed,
      fluorLabel: `${peak.toFixed(1)} × 10⁵ a.u.`,
      color: '#1B5E57',
      beadPickupIntensity: 0,
    }
  }
  if (flowRate <= 52) {
    const t = (flowRate - 35) / 17
    const val = 1.15 - t * 0.42
    return {
      regime: 'MODERATE',
      mixSpeed,
      fluorLabel: `${val.toFixed(1)} × 10⁵ a.u.`,
      color: '#2B5B84',
      beadPickupIntensity: 0.12 + t * 0.3,
    }
  }
  const over = Math.min(1, (flowRate - 52) / 28)
  const val = Math.max(2.2, 6.2 - over * 3.6)
  return {
    regime: 'BEAD PICKUP',
    mixSpeed,
    fluorLabel: `${val.toFixed(1)} × 10⁴ a.u.`,
    color: '#B85636',
    beadPickupIntensity: 0.42 + over * 0.58,
  }
}

function createInitialColumns(): ColumnState[] {
  return Array.from({ length: NUM_COLS }, (_, idx) => {
    if (idx < 3) return { stage: 'elute', fill: 0.44, ripple: 0, beadAmount: 1.0 }
    if (idx < 6) return { stage: 'wash', fill: 0.4, ripple: 0, beadAmount: 1.0 }
    if (idx < 9) return { stage: 'bind', fill: 0.38, ripple: 0, beadAmount: 1.0 }
    return { stage: 'equilibrate', fill: 0.34, ripple: 0, beadAmount: 1.0 }
  })
}

export const LiquidHandlerCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const [stage, setStage] = useState<ProtocolStage>('elute')
  const [headMode, setHeadMode] = useState<HeadMode>('8ch')
  const [flowRate, setFlowRate] = useState<number>(25)
  const [isPlaying, setIsPlaying] = useState<boolean>(true)
  const [activeColDisplay, setActiveColDisplay] = useState<number>(3)
  const [phaseDisplay, setPhaseDisplay] = useState<
    'aspirate_buf' | 'dispense_beads' | 'aspirate_beads' | 'dispense_out' | 'move'
  >('move')
  const [hoveredCol, setHoveredCol] = useState<number | null>(null)

  const stageRef = useRef<ProtocolStage>(stage)
  const headModeRef = useRef<HeadMode>(headMode)
  const flowRateRef = useRef<number>(flowRate)
  const isPlayingRef = useRef<boolean>(isPlaying)
  const hoveredColRef = useRef<number | null>(null)
  const columnsRef = useRef<ColumnState[]>(createInitialColumns())

  // Continuous fluid levels in source labware & collection labware
  const troughLevelsRef = useRef<number[]>([0.88, 0.88, 0.88, 0.88])
  const outTroughRef = useRef<{ fill: number; stage: ProtocolStage }>({
    fill: 0.2,
    stage: 'elute',
  })

  // Left 96-well carrier plate state (switches smoothly between buffer plate & output collection plate!)
  const leftPlateRef = useRef<{
    kind: LeftPlateKind
    liquidStage: ProtocolStage
    fill: number
  }>({
    kind: 'elute',
    liquidStage: 'elute',
    fill: 0.9,
  })

  // Smooth carrier-rail sliding transition when swapping plates on the left 96-well slot
  const plateSwapRef = useRef<{
    active: boolean
    t: number
    fromKind: LeftPlateKind
    fromLiquidStage: ProtocolStage
    fromFill: number
    toKind: LeftPlateKind
    toLiquidStage: ProtocolStage
    dir: number
  }>({
    active: false,
    t: 1,
    fromKind: 'elute',
    fromLiquidStage: 'elute',
    fromFill: 0.9,
    toKind: 'elute',
    toLiquidStage: 'elute',
    dir: 1,
  })

  const triggerLeftPlateSlide = (
    toKind: LeftPlateKind,
    toLiquidStage: ProtocolStage,
    initialFill: number,
    dir = 1,
  ) => {
    const cur = leftPlateRef.current
    if (cur.kind === toKind && cur.liquidStage === toLiquidStage) return
    plateSwapRef.current = {
      active: true,
      t: 0,
      fromKind: cur.kind,
      fromLiquidStage: cur.liquidStage,
      fromFill: cur.fill,
      toKind,
      toLiquidStage,
      dir,
    }
    leftPlateRef.current = {
      kind: toKind,
      liquidStage: toLiquidStage,
      fill: initialFill,
    }
  }

  const projParamsRef = useRef<{
    unit: number
    originX: number
    originY: number
    plateH: number
  }>({ unit: 1, originX: 0, originY: 0, plateH: 0.34 })

  const robotRef = useRef<{
    phase: RobotPhase
    t: number
    x: number
    z: number
    startX: number
    targetCol: number
    queuedCol: number | null
    tipFill: number
    tipStage: ProtocolStage
    sourceStartFill: number
    destStartFill: number
    outStartFill: number
    beadStartAmounts: number[]
    beadsInTips: number // 0..1 intensity of beads currently carried inside tips (stays carried until dispensed into OUT!)
  }>({
    phase: 'MOVE_SOURCE',
    t: 0,
    x: 2.5,
    z: 1.0,
    startX: 2.5,
    targetCol: 3,
    queuedCol: null,
    tipFill: 0,
    tipStage: 'elute',
    sourceStartFill: 0.88,
    destStartFill: 0.34,
    outStartFill: 0.2,
    beadStartAmounts: Array(NUM_COLS).fill(1.0),
    beadsInTips: 0,
  })

  useEffect(() => {
    const prevStage = stageRef.current
    if (headModeRef.current === '96ch' && prevStage !== stage) {
      const prevIdx = STAGE_MAP[prevStage].bayIndex
      const nextIdx = STAGE_MAP[stage].bayIndex
      const dir =
        prevIdx === 3 && nextIdx === 0
          ? 1
          : prevIdx === 0 && nextIdx === 3
            ? -1
            : nextIdx > prevIdx
              ? 1
              : -1
      // Only slide immediately if we aren't actively mid-output dispense
      const p = robotRef.current.phase
      if (p !== 'MOVE_OUT' && p !== 'DESCEND_OUT' && p !== 'DISPENSE_OUT') {
        triggerLeftPlateSlide(stage, stage, 0.9, dir)
      }
    }
    stageRef.current = stage
  }, [stage])

  useEffect(() => {
    headModeRef.current = headMode
    const r = robotRef.current
    plateSwapRef.current.active = false
    if (headMode === '96ch') {
      leftPlateRef.current = {
        kind: stageRef.current,
        liquidStage: stageRef.current,
        fill: 0.9,
      }
      columnsRef.current.forEach((c) => {
        c.fill = 0.26
        c.ripple = 0
        c.beadAmount = 1.0
      })
      r.x = PLATE96_SOURCE_CENTER_X
      r.startX = PLATE96_SOURCE_CENTER_X
      r.phase = 'DESCEND_SOURCE'
      r.t = 0
      r.z = 1.0
      r.tipFill = 0
      r.beadsInTips = 0
      r.tipStage = stageRef.current
      setHoveredCol(null)
    } else {
      troughLevelsRef.current = [0.88, 0.88, 0.88, 0.88]
      outTroughRef.current = { fill: 0.2, stage: stageRef.current }
      r.x = 2.5
      r.startX = 2.5
      r.phase = 'MOVE_SOURCE'
      r.t = 0
      r.z = 1.0
      r.tipFill = 0
      r.beadsInTips = 0
      r.tipStage = stageRef.current
    }
  }, [headMode])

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
      beadAmount: 1.0,
    }))
    troughLevelsRef.current = [0.9, 0.9, 0.9, 0.9]
    outTroughRef.current = { fill: 0.14, stage: stageRef.current }
    leftPlateRef.current = {
      kind: stageRef.current,
      liquidStage: stageRef.current,
      fill: 0.9,
    }
    plateSwapRef.current.active = false
    const startX = headModeRef.current === '96ch' ? PLATE96_SOURCE_CENTER_X : -2.0
    robotRef.current = {
      phase: 'MOVE_SOURCE',
      t: 0,
      x: startX,
      z: 1.0,
      startX,
      targetCol: 0,
      queuedCol: null,
      tipFill: 0,
      tipStage: stageRef.current,
      sourceStartFill: 0.9,
      destStartFill: 0,
      outStartFill: 0.14,
      beadStartAmounts: Array(NUM_COLS).fill(1.0),
      beadsInTips: 0,
    }
    setActiveColDisplay(0)
    setIsPlaying(true)
  }

  const handleSelectColumn = (colIdx: number) => {
    if (headModeRef.current === '96ch') return
    const r = robotRef.current
    r.queuedCol = colIdx
    setActiveColDisplay(colIdx)
    if (!isPlayingRef.current) {
      setIsPlaying(true)
    }
    if (r.phase === 'MOVE_COL') {
      r.startX = r.x
      r.targetCol = colIdx
      r.queuedCol = null
      r.t = 0
    } else if (
      r.phase === 'MOVE_SOURCE' ||
      r.phase === 'ASCEND_OUT' ||
      r.phase === 'MOVE_OUT'
    ) {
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
    let lastReportedPhase:
      | 'aspirate_buf'
      | 'dispense_beads'
      | 'aspirate_beads'
      | 'dispense_out'
      | 'move' = 'move'

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) * 0.001)
      lastNow = now
      const elapsed = now * 0.001

      const curStage = stageRef.current
      const curMode = headModeRef.current
      const curFlow = flowRateRef.current
      const { beadPickupIntensity } = evaluateFlowRegime(curFlow)
      const r = robotRef.current

      // 1) Continuous conservation-of-liquid state machine:
      //    Aspirate clean buffer -> Dispense onto beads -> Pull supernatant off beads ->
      //    Glide to OUT/Collection station -> Smoothly dispense supernatant into OUT/Collection!
      //    Liquid NEVER vanishes in mid-air.
      if (isPlayingRef.current && !reducedMotion) {
        const pipettingDuration = Math.max(0.36, 1.32 - ((curFlow - 15) / 65) * 0.86)
        const moveDuration = curMode === '96ch' ? 0.64 : 0.44
        const zDuration = 0.21

        const bayIdx = STAGE_MAP[curStage].bayIndex
        const sourceX =
          curMode === '96ch' ? PLATE96_SOURCE_CENTER_X : getTroughX(bayIdx)
        const destX = curMode === '96ch' ? PLATE96_DEST_CENTER_X : r.targetCol
        const outX = curMode === '96ch' ? PLATE96_SOURCE_CENTER_X : OUT_TROUGH_X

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
            r.tipStage = curStage
            r.beadsInTips = 0
            if (curMode === '96ch') {
              if (leftPlateRef.current.fill < 0.35) {
                leftPlateRef.current.fill = 0.92
              }
              r.sourceStartFill = leftPlateRef.current.fill
            } else {
              if (troughLevelsRef.current[bayIdx] < 0.32) {
                troughLevelsRef.current[bayIdx] = 0.92
              }
              r.sourceStartFill = troughLevelsRef.current[bayIdx]
            }
          }
        } else if (r.phase === 'ASPIRATE') {
          // Clean buffer aspiration (zero beads)
          r.t += dt / pipettingDuration
          const p = Math.min(1, r.t)
          const eased = easeInOutCubic(p)
          r.tipFill = eased * 0.9
          if (curMode === '96ch') {
            leftPlateRef.current.fill = Math.max(0.24, r.sourceStartFill - eased * 0.56)
          } else {
            const bIdx = STAGE_MAP[r.tipStage].bayIndex
            troughLevelsRef.current[bIdx] = Math.max(0.26, r.sourceStartFill - eased * 0.14)
          }
          if (p >= 1) {
            r.phase = 'ASCEND_SOURCE'
            r.t = 0
          }
        } else if (r.phase === 'ASCEND_SOURCE') {
          r.t += dt / zDuration
          const p = Math.min(1, r.t)
          r.z = lerp(0.0, 1.0, easeInOutCubic(p))
          if (p >= 1) {
            if (curMode === '8ch' && r.queuedCol !== null) {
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
          r.x = lerp(r.startX, destX, easeInOutCubic(p))
          r.z = 1.0
          if (p >= 1) {
            r.phase = 'DESCEND_COL'
            r.t = 0
          }
        } else if (r.phase === 'DESCEND_COL') {
          r.t += dt / zDuration
          const p = Math.min(1, r.t)
          r.x = destX
          r.z = lerp(1.0, 0.0, easeInOutCubic(p))
          if (p >= 1) {
            r.phase = 'DISPENSE'
            r.t = 0
            r.destStartFill =
              curMode === '96ch'
                ? columnsRef.current[0].fill
                : columnsRef.current[r.targetCol].fill
            if (r.tipStage === 'equilibrate') {
              if (curMode === '96ch') {
                columnsRef.current.forEach((c) => {
                  c.beadAmount = 1.0
                })
              } else {
                columnsRef.current[r.targetCol].beadAmount = 1.0
              }
            }
          }
        } else if (r.phase === 'DISPENSE') {
          // Dispense clean buffer onto beads
          r.t += dt / pipettingDuration
          const p = Math.min(1, r.t)
          const eased = easeInOutCubic(p)
          r.tipFill = (1 - eased) * 0.9
          const newFill = lerp(Math.min(0.38, r.destStartFill), 0.92, eased)

          if (curMode === '96ch') {
            columnsRef.current.forEach((colState) => {
              colState.stage = r.tipStage
              colState.fill = newFill
              colState.ripple = Math.max(colState.ripple, (1 - p) * 0.72)
            })
          } else {
            const colState = columnsRef.current[r.targetCol]
            colState.stage = r.tipStage
            colState.fill = newFill
            colState.ripple = Math.max(colState.ripple, (1 - p) * 0.72)
          }

          if (p >= 1) {
            r.tipFill = 0
            r.phase = 'SUPERNATANT_PULL'
            r.t = 0
            r.beadStartAmounts = columnsRef.current.map((c) => c.beadAmount)
          }
        } else if (r.phase === 'SUPERNATANT_PULL') {
          // Magnetic pull-down pause (0..0.28), then pull supernatant UP out of wells (0.28..1.0)
          const pullDuration =
            (curMode === '96ch' ? 0.38 : 0.25) + pipettingDuration * 1.0
          r.t += dt / pullDuration
          const p = Math.min(1, r.t)

          if (p > 0.28) {
            const dp = easeInOutCubic((p - 0.28) / 0.72)
            r.tipFill = dp * 0.78
            r.beadsInTips = beadPickupIntensity
            const drainedFill = lerp(0.92, 0.34, dp)
            const lossFraction = beadPickupIntensity * 0.62

            if (curMode === '96ch') {
              columnsRef.current.forEach((colState, idx) => {
                colState.fill = drainedFill
                const startB = r.beadStartAmounts[idx]
                const targetB = Math.max(0.18, startB - lossFraction)
                colState.beadAmount = lerp(startB, targetB, dp)
              })
            } else {
              const colState = columnsRef.current[r.targetCol]
              colState.fill = drainedFill
              const startB = r.beadStartAmounts[r.targetCol]
              const targetB = Math.max(0.18, startB - lossFraction)
              colState.beadAmount = lerp(startB, targetB, dp)
            }
          }

          if (p >= 1) {
            r.phase = 'ASCEND_COL'
            r.t = 0
          }
        } else if (r.phase === 'ASCEND_COL') {
          // Lift while VISIBLY carrying the aspirated supernatant (and any picked-up beads!)
          r.t += dt / zDuration
          const p = Math.min(1, r.t)
          r.z = lerp(0.0, 1.0, easeInOutCubic(p))
          if (p >= 1) {
            r.startX = r.x
            r.phase = 'MOVE_OUT'
            r.t = 0
            // In 96-well mode, smoothly slide the Collection / Final Elute plate into the left slot!
            if (curMode === '96ch') {
              const outKind: LeftPlateKind =
                r.tipStage === 'elute' ? 'output_elute' : 'output_sample'
              triggerLeftPlateSlide(outKind, r.tipStage, 0.14, 1)
            }
          }
        } else if (r.phase === 'MOVE_OUT') {
          // Glide smoothly to the OUT collection station with liquid still in tips
          r.t += dt / moveDuration
          const p = Math.min(1, r.t)
          r.x = lerp(r.startX, outX, easeInOutCubic(p))
          r.z = 1.0
          if (p >= 1) {
            r.phase = 'DESCEND_OUT'
            r.t = 0
          }
        } else if (r.phase === 'DESCEND_OUT') {
          r.t += dt / zDuration
          const p = Math.min(1, r.t)
          r.x = outX
          r.z = lerp(1.0, 0.0, easeInOutCubic(p))
          if (p >= 1) {
            r.phase = 'DISPENSE_OUT'
            r.t = 0
            if (curMode === '96ch') {
              r.outStartFill = leftPlateRef.current.fill
            } else {
              if (outTroughRef.current.fill > 0.82) {
                outTroughRef.current.fill = 0.18
              }
              outTroughRef.current.stage = r.tipStage
              r.outStartFill = outTroughRef.current.fill
            }
          }
        } else if (r.phase === 'DISPENSE_OUT') {
          // Smoothly empty the aspirated supernatant into OUT trough / 96-well collection plate!
          const outDispDur = Math.max(0.32, pipettingDuration * 0.78)
          r.t += dt / outDispDur
          const p = Math.min(1, r.t)
          const eased = easeInOutCubic(p)
          r.tipFill = (1 - eased) * 0.78

          if (curMode === '96ch') {
            leftPlateRef.current.fill = lerp(r.outStartFill, 0.8, eased)
          } else {
            outTroughRef.current.fill = Math.min(0.88, r.outStartFill + eased * 0.14)
          }

          if (p >= 1) {
            r.tipFill = 0
            r.beadsInTips = 0
            r.phase = 'ASCEND_OUT'
            r.t = 0
          }
        } else if (r.phase === 'ASCEND_OUT') {
          // Lift completely empty tips, then advance seamlessly to next column / next stage!
          r.t += dt / zDuration
          const p = Math.min(1, r.t)
          r.z = lerp(0.0, 1.0, easeInOutCubic(p))
          if (p >= 1) {
            if (curMode === '96ch') {
              const curIdx = STAGES.findIndex((s) => s.id === stageRef.current)
              const nextStage = STAGES[(curIdx + 1) % STAGES.length].id
              triggerLeftPlateSlide(nextStage, nextStage, 0.92, 1)
              stageRef.current = nextStage
              setStage(nextStage)
              // Pause briefly above the left carrier while the fresh buffer plate slides into place
              r.x = PLATE96_SOURCE_CENTER_X
              r.startX = PLATE96_SOURCE_CENTER_X
              r.phase = 'MOVE_SOURCE'
              r.t = 0
            } else {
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
      }

      columnsRef.current.forEach((c) => {
        if (c.ripple > 0) c.ripple = Math.max(0, c.ripple - dt * 1.45)
      })

      // Advance 96-well carrier slide animation (~0.48s smooth ease)
      const swap = plateSwapRef.current
      if (swap.active) {
        swap.t = reducedMotion ? 1 : Math.min(1, swap.t + dt / 0.48)
        if (swap.t >= 1) {
          swap.active = false
        }
      }

      const reportedPhase:
        | 'aspirate_buf'
        | 'dispense_beads'
        | 'aspirate_beads'
        | 'dispense_out'
        | 'move' =
        r.phase === 'ASPIRATE'
          ? 'aspirate_buf'
          : r.phase === 'DISPENSE'
            ? 'dispense_beads'
            : r.phase === 'SUPERNATANT_PULL' && r.t > 0.28
              ? 'aspirate_beads'
              : r.phase === 'DISPENSE_OUT'
                ? 'dispense_out'
                : 'move'

      if (r.targetCol !== lastReportedCol) {
        lastReportedCol = r.targetCol
        setActiveColDisplay(r.targetCol)
      }
      if (reportedPhase !== lastReportedPhase) {
        lastReportedPhase = reportedPhase
        setPhaseDisplay(reportedPhase)
      }

      // 2) Responsive isometric deck projection
      ctx.clearRect(0, 0, width, height)

      const plateH = 0.34
      const unit =
        curMode === '96ch'
          ? Math.min(width / 32.4, height / 11.8)
          : Math.min(width / 24.4, height / 10.4)
      const originX = curMode === '96ch' ? width * 0.545 : width * 0.375
      const originY = height * 0.525
      projParamsRef.current = { unit, originX, originY, plateH }

      const iso = (wx: number, wy: number, wz = 0): Pt2D => ({
        x: originX + (wx * 0.96 - (wy - 3.5) * 0.36) * unit,
        y: originY + (wx * 0.14 + (wy - 3.5) * 0.44 - wz * 0.98) * unit,
      })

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

      // 3) Hamilton STARlet Deck Base Plate
      const deckMinX = curMode === '96ch' ? -15.1 : -6.05
      const deckMaxX = curMode === '96ch' ? 12.1 : 12.75
      drawQuad(
        [
          iso(deckMinX, -0.95, 0),
          iso(deckMaxX, -0.95, 0),
          iso(deckMaxX, 7.95, 0),
          iso(deckMinX, 7.95, 0),
        ],
        'rgba(250, 248, 244, 0.72)',
        'rgba(209, 201, 187, 0.85)',
        1,
      )

      const divX = curMode === '96ch' ? -1.5 : -0.92
      const divA = iso(divX, -0.8, 0)
      const divB = iso(divX, 7.8, 0)
      ctx.beginPath()
      ctx.moveTo(divA.x, divA.y)
      ctx.lineTo(divB.x, divB.y)
      ctx.setLineDash([3, 4])
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.12)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.setLineDash([])

      // 4) Left Station:
      //    - 8-ch mode: OUT collection trough + 4 clean buffer troughs (EQ, LY, W, EL)
      //    - 96-well mode: Sliding carrier holding active Buffer Plate OR Output Sample/Elute Plate
      if (curMode === '8ch') {
        const drawSlimTrough = (
          bx: number,
          lvl: number,
          rgb: [number, number, number],
          borderHex: string,
          isActive: boolean,
          label: string,
        ) => {
          const halfW = 0.32
          const y0 = -0.35
          const y1 = 7.35
          const wallH = 0.36
          const liqH = lerp(0.04, wallH * 0.86, lvl)

          drawQuad(
            [
              iso(bx - halfW, y0, 0),
              iso(bx + halfW, y0, 0),
              iso(bx + halfW, y1, 0),
              iso(bx - halfW, y1, 0),
            ],
            'rgba(24, 26, 24, 0.04)',
          )

          drawQuad(
            [
              iso(bx - halfW + 0.03, y1, 0.02),
              iso(bx + halfW - 0.03, y1, 0.02),
              iso(bx + halfW - 0.03, y1, liqH),
              iso(bx - halfW + 0.03, y1, liqH),
            ],
            rgbStr(rgb, isActive ? 0.34 : 0.16),
          )

          drawQuad(
            [
              iso(bx - halfW + 0.04, y0 + 0.08, liqH),
              iso(bx + halfW - 0.04, y0 + 0.08, liqH),
              iso(bx + halfW - 0.04, y1 - 0.08, liqH),
              iso(bx - halfW + 0.04, y1 - 0.08, liqH),
            ],
            rgbStr(rgb, isActive ? 0.44 : 0.2),
            rgbStr(rgb, isActive ? 0.72 : 0.3),
            0.9,
          )

          drawQuad(
            [
              iso(bx - halfW, y1, 0),
              iso(bx + halfW, y1, 0),
              iso(bx + halfW, y1, wallH),
              iso(bx - halfW, y1, wallH),
            ],
            'rgba(243, 239, 231, 0.38)',
            isActive ? rgbStr(rgb, 0.78) : 'rgba(195, 188, 175, 0.8)',
            isActive ? 1.2 : 0.9,
          )

          drawQuad(
            [
              iso(bx - halfW, y0, wallH),
              iso(bx + halfW, y0, wallH),
              iso(bx + halfW, y1, wallH),
              iso(bx - halfW, y1, wallH),
            ],
            undefined,
            isActive ? rgbStr(rgb, 0.85) : 'rgba(175, 168, 155, 0.75)',
            isActive ? 1.3 : 0.9,
          )

          const lbl = iso(bx, 8.08, 0)
          ctx.save()
          ctx.font = '600 8px "JetBrains Mono", monospace'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'top'
          ctx.fillStyle = isActive ? borderHex : 'rgba(125, 130, 122, 0.85)'
          ctx.fillText(label, lbl.x, lbl.y + 4)
          ctx.restore()
        }

        // Dedicated OUT (Collection / Waste) trough on far left
        const outActive =
          r.phase === 'MOVE_OUT' || r.phase === 'DESCEND_OUT' || r.phase === 'DISPENSE_OUT'
        const outMeta = STAGE_MAP[outTroughRef.current.stage]
        drawSlimTrough(
          OUT_TROUGH_X,
          outTroughRef.current.fill,
          outMeta.colorRgb,
          '#525750',
          outActive,
          'OUT',
        )

        // Subtle separator between OUT and fresh reagent bays
        const sepA = iso(-4.66, -0.4, 0)
        const sepB = iso(-4.66, 7.45, 0)
        ctx.beginPath()
        ctx.moveTo(sepA.x, sepA.y)
        ctx.lineTo(sepB.x, sepB.y)
        ctx.setLineDash([2, 3])
        ctx.strokeStyle = 'rgba(24, 26, 24, 0.14)'
        ctx.lineWidth = 0.8
        ctx.stroke()
        ctx.setLineDash([])

        // 4 clean buffer troughs (EQ, LY, W, EL)
        STAGES.forEach((st) => {
          const isActiveBay = st.id === curStage && !outActive
          const shortCode = ['EQ', 'LY', 'W', 'EL'][st.bayIndex]
          drawSlimTrough(
            getTroughX(st.bayIndex),
            troughLevelsRef.current[st.bayIndex],
            st.colorRgb,
            st.hex,
            isActiveBay,
            shortCode,
          )
        })
      } else {
        // 96-well mode: Left carrier holds either Source Buffer Plate OR Output Sample/Elute Plate
        const deepH = 0.44
        const lx0 = PLATE96_LEFT_START_X - 0.58
        const lx1 = PLATE96_LEFT_START_X + 11.58
        const ly0 = -0.55
        const ly1 = 7.55
        const srcWellRx = unit * 0.34
        const srcWellRy = unit * 0.21

        const getPlateStyle = (kind: LeftPlateKind, liquidStage: ProtocolStage) => {
          if (kind === 'output_elute') {
            return {
              label: 'FINAL ELUTE · 96-WELL',
              rgb: STAGE_MAP.elute.colorRgb,
              hex: STAGE_MAP.elute.hex,
              rimTint: '#1B5E57',
            }
          }
          if (kind === 'output_sample') {
            return {
              label: 'SAMPLE / WASTE · 96-WELL',
              rgb: STAGE_MAP[liquidStage].colorRgb,
              hex: '#525750',
              rimTint: '#6E736B',
            }
          }
          const m = STAGE_MAP[kind]
          return {
            label: m.plateLabel,
            rgb: m.colorRgb,
            hex: m.hex,
            rimTint: m.hex,
          }
        }

        const drawLeftPlate96 = (
          kind: LeftPlateKind,
          liquidStage: ProtocolStage,
          fill: number,
          yShift: number,
          opacity: number,
        ) => {
          if (opacity <= 0.01) return
          const st = getPlateStyle(kind, liquidStage)
          const liqZ = lerp(0.06, deepH - 0.03, fill)
          const dropY = (deepH - liqZ) * 0.98 * unit
          const fillScale = 0.44 + fill * 0.46
          const y0 = ly0 + yShift
          const y1 = ly1 + yShift

          ctx.save()
          ctx.globalAlpha = opacity

          drawQuad(
            [
              iso(lx0 + 0.1, y0 + 0.14, 0),
              iso(lx1 + 0.14, y0 + 0.14, 0),
              iso(lx1 + 0.14, y1 + 0.18, 0),
              iso(lx0 + 0.1, y1 + 0.18, 0),
            ],
            'rgba(24, 26, 24, 0.06)',
          )

          drawQuad(
            [iso(lx0, y1, 0), iso(lx1, y1, 0), iso(lx1, y1, deepH), iso(lx0, y1, deepH)],
            kind.startsWith('output') ? '#E9E5DC' : '#EDE8DE',
            rgbStr(st.rgb, 0.55),
            1,
          )
          drawQuad(
            [
              iso(lx0 + 0.1, y1, 0.03),
              iso(lx1 - 0.1, y1, 0.03),
              iso(lx1 - 0.1, y1, liqZ),
              iso(lx0 + 0.1, y1, liqZ),
            ],
            rgbStr(st.rgb, 0.2),
          )
          drawQuad(
            [iso(lx0, y0, 0), iso(lx0, y1, 0), iso(lx0, y1, deepH), iso(lx0, y0, deepH)],
            '#E5DFD3',
            rgbStr(st.rgb, 0.45),
            1,
          )
          drawQuad(
            [iso(lx0, y0, deepH), iso(lx1, y0, deepH), iso(lx1, y1, deepH), iso(lx0, y1, deepH)],
            '#FAF8F4',
            st.rimTint,
            1.15,
          )

          // Batched Pass 1: all 96 well cavities
          ctx.beginPath()
          for (let row = 0; row < NUM_ROWS; row++) {
            for (let col = 0; col < NUM_COLS; col++) {
              const c = iso(PLATE96_LEFT_START_X + col, row + yShift, deepH)
              ctx.moveTo(c.x + srcWellRx, c.y)
              ctx.ellipse(c.x, c.y, srcWellRx, srcWellRy, 0, 0, Math.PI * 2)
            }
          }
          ctx.fillStyle = '#F2EDE4'
          ctx.fill()
          ctx.strokeStyle = 'rgba(182, 174, 160, 0.72)'
          ctx.lineWidth = 0.65
          ctx.stroke()

          // Batched Pass 2: all 96 smooth dynamic liquid menisci
          if (fill > 0.05) {
            ctx.beginPath()
            for (let row = 0; row < NUM_ROWS; row++) {
              for (let col = 0; col < NUM_COLS; col++) {
                const c = iso(PLATE96_LEFT_START_X + col, row + yShift, deepH)
                const ly = c.y + dropY * 0.45
                ctx.moveTo(c.x + srcWellRx * fillScale, ly)
                ctx.ellipse(c.x, ly, srcWellRx * fillScale, srcWellRy * fillScale, 0, 0, Math.PI * 2)
              }
            }
            ctx.fillStyle = rgbStr(st.rgb, 0.22 + fill * 0.48)
            ctx.fill()
          }

          ctx.restore()
        }

        const curLeft = leftPlateRef.current
        if (swap.active) {
          const eased = easeInOutCubic(swap.t)
          const slideDist = 4.6
          const outShift = -swap.dir * slideDist * eased
          const inShift = swap.dir * slideDist * (1 - eased)
          const outAlpha = Math.max(0, 1 - eased * 1.15)
          const inAlpha = Math.min(1, eased * 1.15)

          if (outShift < inShift) {
            drawLeftPlate96(swap.fromKind, swap.fromLiquidStage, swap.fromFill, outShift, outAlpha)
            drawLeftPlate96(curLeft.kind, curLeft.liquidStage, curLeft.fill, inShift, inAlpha)
          } else {
            drawLeftPlate96(curLeft.kind, curLeft.liquidStage, curLeft.fill, inShift, inAlpha)
            drawLeftPlate96(swap.fromKind, swap.fromLiquidStage, swap.fromFill, outShift, outAlpha)
          }
        } else {
          drawLeftPlate96(curLeft.kind, curLeft.liquidStage, curLeft.fill, 0, 1)
        }

        const curStyle = getPlateStyle(curLeft.kind, curLeft.liquidStage)
        const srcLbl = iso(PLATE96_SOURCE_CENTER_X, 8.15, 0)
        ctx.save()
        ctx.font = '600 8px "JetBrains Mono", monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        ctx.globalAlpha = swap.active ? easeInOutCubic(swap.t) : 1
        ctx.fillStyle = curStyle.hex
        ctx.fillText(curStyle.label, srcLbl.x, srcLbl.y + 6)
        ctx.restore()
      }

      // 5) Right Station: SergiLabSupplies 96-Well Magnetic Rack + Custom PCR Plate (Ni-MAG beads)
      const magBaseH = 0.14
      const px0 = -0.58
      const px1 = 11.58
      const py0 = -0.55
      const py1 = 7.55

      drawQuad(
        [
          iso(px0 + 0.08, py0 + 0.12, 0),
          iso(px1 + 0.12, py0 + 0.12, 0),
          iso(px1 + 0.12, py1 + 0.16, 0),
          iso(px0 + 0.08, py1 + 0.16, 0),
        ],
        'rgba(24, 26, 24, 0.06)',
      )

      drawQuad(
        [iso(px0, py1, 0), iso(px1, py1, 0), iso(px1, py1, magBaseH), iso(px0, py1, magBaseH)],
        '#3E4442',
        '#2B302E',
        0.9,
      )
      drawQuad(
        [iso(px0, py0, 0), iso(px0, py1, 0), iso(px0, py1, magBaseH), iso(px0, py0, magBaseH)],
        '#323735',
        '#2B302E',
        0.9,
      )

      drawQuad(
        [iso(px0, py1, magBaseH), iso(px1, py1, magBaseH), iso(px1, py1, plateH), iso(px0, py1, plateH)],
        '#EFEAE0',
        '#CFC7B8',
        1,
      )
      drawQuad(
        [iso(px0, py0, magBaseH), iso(px0, py1, magBaseH), iso(px0, py1, plateH), iso(px0, py0, plateH)],
        '#E8E2D6',
        '#CFC7B8',
        1,
      )
      drawQuad(
        [iso(px0, py0, plateH), iso(px1, py0, plateH), iso(px1, py1, plateH), iso(px0, py1, plateH)],
        '#FAF8F4',
        '#C9C1B2',
        1.15,
      )

      if (curMode === '96ch') {
        drawQuad(
          [
            iso(-0.46, -0.42, plateH),
            iso(11.46, -0.42, plateH),
            iso(11.46, 7.42, plateH),
            iso(-0.46, 7.42, plateH),
          ],
          'rgba(27, 94, 87, 0.03)',
          'rgba(27, 94, 87, 0.35)',
          1,
        )
      } else {
        for (let c = 0; c < NUM_COLS; c++) {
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
              isHovered ? 'rgba(27, 94, 87, 0.09)' : 'rgba(27, 94, 87, 0.045)',
              isHovered ? 'rgba(27, 94, 87, 0.55)' : 'rgba(27, 94, 87, 0.28)',
              isHovered ? 1.15 : 0.9,
            )
          }
        }
      }

      const wellRx = unit * 0.34
      const wellRy = unit * 0.21

      ctx.beginPath()
      for (let row = 0; row < NUM_ROWS; row++) {
        for (let col = 0; col < NUM_COLS; col++) {
          const center = iso(col, row, plateH)
          ctx.moveTo(center.x + wellRx, center.y)
          ctx.ellipse(center.x, center.y, wellRx, wellRy, 0, 0, Math.PI * 2)
        }
      }
      ctx.fillStyle = '#F3EFE7'
      ctx.fill()
      ctx.strokeStyle = 'rgba(182, 174, 160, 0.78)'
      ctx.lineWidth = curMode === '96ch' ? 0.65 : 0.85
      ctx.stroke()

      if (curMode === '8ch') {
        ctx.save()
        ctx.font = '400 8.5px "JetBrains Mono", monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = 'rgba(125, 130, 122, 0.8)'
        for (let row = 0; row < NUM_ROWS; row++) {
          const rowLbl = iso(12.06, row, plateH * 0.5)
          ctx.fillText(ROW_LABELS[row], rowLbl.x, rowLbl.y)
        }
        ctx.restore()
      }

      for (let col = 0; col < NUM_COLS; col++) {
        const colState = columnsRef.current[col]

        if (colState.stage && colState.fill > 0.02) {
          const stMeta = STAGE_MAP[colState.stage]
          const fill = colState.fill
          const fillScale = 0.36 + fill * 0.54
          const depthOffsetY = (1 - fill) * wellRy * 0.62
          const alpha = 0.22 + fill * 0.56

          ctx.beginPath()
          for (let row = 0; row < NUM_ROWS; row++) {
            const center = iso(col, row, plateH)
            const ly = center.y + depthOffsetY
            ctx.moveTo(center.x + wellRx * fillScale, ly)
            ctx.ellipse(
              center.x,
              ly,
              wellRx * fillScale,
              wellRy * fillScale,
              0,
              0,
              Math.PI * 2,
            )
          }
          ctx.fillStyle = rgbStr(stMeta.colorRgb, alpha)
          ctx.fill()

          ctx.beginPath()
          for (let row = 0; row < NUM_ROWS; row++) {
            const center = iso(col, row, plateH)
            const ly = center.y + depthOffsetY - 0.2
            ctx.moveTo(
              center.x + Math.cos(Math.PI * 1.1) * wellRx * fillScale * 0.76,
              ly + Math.sin(Math.PI * 1.1) * wellRy * fillScale * 0.7,
            )
            ctx.ellipse(
              center.x,
              ly,
              wellRx * fillScale * 0.76,
              wellRy * fillScale * 0.7,
              0,
              Math.PI * 1.1,
              Math.PI * 1.85,
            )
          }
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)'
          ctx.lineWidth = 0.75
          ctx.stroke()

          if (colState.ripple > 0.02) {
            const ripScale = 0.52 + (1 - colState.ripple) * 0.76
            ctx.beginPath()
            for (let row = 0; row < NUM_ROWS; row++) {
              const center = iso(col, row, plateH)
              ctx.moveTo(center.x + wellRx * ripScale, center.y)
              ctx.ellipse(
                center.x,
                center.y,
                wellRx * ripScale,
                wellRy * ripScale,
                0,
                0,
                Math.PI * 2,
              )
            }
            ctx.strokeStyle = rgbStr(stMeta.colorRgb, colState.ripple * 0.58)
            ctx.lineWidth = 0.9
            ctx.stroke()
          }
        }

        // Ni-MAG magnetic bead pellet pinned to left magnet wall (scales smoothly with sqrt(beadAmount))
        const pelletScale = Math.sqrt(Math.max(0.08, colState.beadAmount))
        const beadRx = Math.max(0.75, wellRx * 0.34 * pelletScale)
        const beadRy = Math.max(0.65, wellRy * 0.44 * pelletScale)
        ctx.beginPath()
        for (let row = 0; row < NUM_ROWS; row++) {
          const center = iso(col, row, plateH)
          const bx = center.x - wellRx * 0.4
          const by = center.y + 0.45
          ctx.moveTo(bx + beadRx, by)
          ctx.ellipse(bx, by, beadRx, beadRy, -0.2, 0, Math.PI * 2)
        }
        ctx.fillStyle = `rgba(48, 39, 36, ${0.42 + colState.beadAmount * 0.34})`
        ctx.fill()
      }

      if (curMode === '8ch') {
        for (let col = 0; col < NUM_COLS; col++) {
          const lbl = iso(col, 8.08, 0)
          const isActive = col === r.targetCol || col === hoveredColRef.current
          ctx.save()
          ctx.font = isActive
            ? '600 9.5px "JetBrains Mono", monospace'
            : '400 8.5px "JetBrains Mono", monospace'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'top'
          ctx.fillStyle = isActive ? '#1B5E57' : 'rgba(125, 130, 122, 0.82)'
          ctx.fillText(String(col + 1), lbl.x, lbl.y + 4)
          ctx.restore()
        }
      } else {
        const dstLbl = iso(PLATE96_DEST_CENTER_X, 8.15, 0)
        ctx.save()
        ctx.font = '600 8px "JetBrains Mono", monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        ctx.fillStyle = '#3E4442'
        ctx.fillText('Ni-MAG MAGNETIC RACK', dstLbl.x, dstLbl.y + 6)
        ctx.restore()
      }

      // 6) Overhead X-Axis Gantry Rail
      const gantryZ = curMode === '96ch' ? 2.85 : 2.38
      const railBackL = iso(deckMinX + 0.2, -0.5, gantryZ)
      const railBackR = iso(deckMaxX - 0.2, -0.5, gantryZ)
      const railFrontL = iso(deckMinX + 0.2, 7.5, gantryZ)
      const railFrontR = iso(deckMaxX - 0.2, 7.5, gantryZ)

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

      // 7) Robotic Pipette Head
      const tipBaseZ =
        curMode === '96ch' ? lerp(0.42, 1.52, r.z) : lerp(0.36, 1.22, r.z)
      const tipTopZ = tipBaseZ + (curMode === '96ch' ? 0.88 : 0.82)
      const manifoldZ = tipTopZ + 0.32
      const activeFluidRgb = STAGE_MAP[r.tipStage].colorRgb

      // Beads are visibly carried inside tips from SUPERNATANT_PULL all the way through DISPENSE_OUT!
      const beadsVisibleInTips = r.beadsInTips > 0.08 && r.tipFill > 0.05
      const beadsFlowDir = r.phase === 'DISPENSE_OUT' ? -1 : 1

      const headX =
        curMode === '8ch' && (r.phase === 'DISPENSE' || r.phase === 'SUPERNATANT_PULL')
          ? r.x + 0.1
          : r.x

      const tipHeightPx = (tipTopZ - tipBaseZ) * 0.98 * unit
      const barrelHeightPx = (manifoldZ - tipTopZ) * 0.98 * unit

      if (curMode === '8ch') {
        const shadowA = iso(headX, -0.2, 0.05)
        const shadowB = iso(headX, 7.2, 0.05)
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(shadowA.x, shadowA.y)
        ctx.lineTo(shadowB.x, shadowB.y)
        ctx.strokeStyle = 'rgba(24, 26, 24, 0.07)'
        ctx.lineWidth = 6
        ctx.lineCap = 'round'
        ctx.stroke()

        const gantryBackAnchor = iso(headX, -0.5, gantryZ)
        const gantryFrontAnchor = iso(headX, 7.5, gantryZ)
        const manifoldBack = iso(headX, -0.25, manifoldZ)
        const manifoldFront = iso(headX, 7.25, manifoldZ)

        ctx.strokeStyle = 'rgba(24, 26, 24, 0.22)'
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(gantryBackAnchor.x, gantryBackAnchor.y)
        ctx.lineTo(manifoldBack.x, manifoldBack.y)
        ctx.moveTo(gantryFrontAnchor.x, gantryFrontAnchor.y)
        ctx.lineTo(manifoldFront.x, manifoldFront.y)
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(gantryBackAnchor.x, gantryBackAnchor.y)
        ctx.lineTo(gantryFrontAnchor.x, gantryFrontAnchor.y)
        ctx.strokeStyle = 'rgba(24, 26, 24, 0.28)'
        ctx.lineWidth = 2.5
        ctx.lineCap = 'round'
        ctx.stroke()
        ctx.restore()

        const halfTopW = 2.5
        const halfBotW = 0.85
        for (let row = 0; row < NUM_ROWS; row++) {
          const bot = iso(headX, row, tipBaseZ)
          const topY = bot.y - tipHeightPx
          const barY = topY - barrelHeightPx

          ctx.beginPath()
          ctx.moveTo(bot.x, barY)
          ctx.lineTo(bot.x, topY)
          ctx.strokeStyle = '#363A35'
          ctx.lineWidth = 3.0
          ctx.lineCap = 'round'
          ctx.stroke()

          ctx.beginPath()
          ctx.moveTo(bot.x - halfTopW, topY)
          ctx.lineTo(bot.x + halfTopW, topY)
          ctx.lineTo(bot.x + halfBotW, bot.y)
          ctx.lineTo(bot.x - halfBotW, bot.y)
          ctx.closePath()
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
          ctx.fill()
          ctx.strokeStyle = 'rgba(92, 97, 90, 0.5)'
          ctx.lineWidth = 0.8
          ctx.stroke()

          if (r.tipFill > 0.02) {
            const jitter =
              beadsVisibleInTips && r.phase === 'SUPERNATANT_PULL'
                ? Math.sin(elapsed * 24 + row * 1.3) * 0.04 * r.beadsInTips
                : 0
            const f = Math.max(0.03, Math.min(0.94, r.tipFill + jitter))
            const liqY = bot.y - f * (tipHeightPx * 0.9)
            const halfLiqW = lerp(halfBotW, halfTopW * 0.86, f)

            ctx.beginPath()
            ctx.moveTo(bot.x - halfLiqW, liqY)
            ctx.lineTo(bot.x + halfLiqW, liqY)
            ctx.lineTo(bot.x + halfBotW, bot.y)
            ctx.lineTo(bot.x - halfBotW, bot.y)
            ctx.closePath()
            ctx.fillStyle = rgbStr(activeFluidRgb, 0.88)
            ctx.fill()

            if (beadsVisibleInTips) {
              const count = r.beadsInTips > 0.55 ? 3 : 2
              const moving =
                r.phase === 'SUPERNATANT_PULL' || r.phase === 'DISPENSE_OUT'
              for (let b = 0; b < count; b++) {
                const baseProg = (row * 0.19 + b * 0.33) % 1
                const prog = moving
                  ? ((baseProg + elapsed * 2.3 * beadsFlowDir) % 1 + 1) % 1
                  : baseProg
                const bY = lerp(bot.y - 1.5, liqY + 1.5, prog)
                const bX = bot.x + Math.sin(prog * 9 + row + b) * 0.65
                ctx.beginPath()
                ctx.arc(bX, bY, 1.3, 0, Math.PI * 2)
                ctx.fillStyle = `rgba(38, 29, 26, ${0.88 * Math.min(1, r.beadsInTips * 1.15)})`
                ctx.fill()
              }
            }
          }
        }

        ctx.save()
        ctx.beginPath()
        ctx.moveTo(manifoldBack.x, manifoldBack.y)
        ctx.lineTo(manifoldFront.x, manifoldFront.y)
        ctx.strokeStyle = '#181A18'
        ctx.lineWidth = 6.5
        ctx.lineCap = 'round'
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(manifoldBack.x, manifoldBack.y - 1.5)
        ctx.lineTo(manifoldFront.x, manifoldFront.y - 1.5)
        ctx.strokeStyle = beadsVisibleInTips
          ? '#B85636'
          : r.tipFill > 0.05
            ? STAGE_MAP[r.tipStage].hex
            : 'rgba(250, 248, 244, 0.45)'
        ctx.lineWidth = 1.6
        ctx.stroke()
        ctx.restore()
      } else {
        // Rigid CO-RE 96-Channel Head with ALL 96 WELL-ALIGNED TIPS (4 batched Canvas passes)
        const halfSpanX = 5.58
        const hx0 = headX - halfSpanX
        const hx1 = headX + halfSpanX
        const headThickness = 0.28

        ctx.save()
        const gBL = iso(hx0 + 0.6, -0.5, gantryZ)
        const gBR = iso(hx1 - 0.6, -0.5, gantryZ)
        const mBL = iso(hx0 + 0.6, -0.35, manifoldZ + headThickness)
        const mBR = iso(hx1 - 0.6, -0.35, manifoldZ + headThickness)
        ctx.strokeStyle = 'rgba(24, 26, 24, 0.22)'
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(gBL.x, gBL.y)
        ctx.lineTo(mBL.x, mBL.y)
        ctx.moveTo(gBR.x, gBR.y)
        ctx.lineTo(mBR.x, mBR.y)
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(gBL.x, gBL.y)
        ctx.lineTo(gBR.x, gBR.y)
        ctx.strokeStyle = 'rgba(24, 26, 24, 0.34)'
        ctx.lineWidth = 2.6
        ctx.lineCap = 'round'
        ctx.stroke()
        ctx.restore()

        const halfTopW = Math.max(1.1, unit * 0.13)
        const halfBotW = Math.max(0.4, unit * 0.05)

        const tipPtsX = new Float32Array(96)
        const tipPtsY = new Float32Array(96)
        let k = 0
        for (let row = 0; row < NUM_ROWS; row++) {
          const rowShiftX = -(row - 3.5) * 0.36 * unit
          const rowShiftY = (row - 3.5) * 0.44 * unit - tipBaseZ * 0.98 * unit
          for (let col = 0; col < NUM_COLS; col++) {
            const wx = headX + (col - 5.5)
            tipPtsX[k] = originX + wx * 0.96 * unit + rowShiftX
            tipPtsY[k] = originY + wx * 0.14 * unit + rowShiftY
            k++
          }
        }

        // Pass 1: All 96 metallic channel barrels
        ctx.beginPath()
        for (let i = 0; i < 96; i++) {
          const x = tipPtsX[i]
          const topY = tipPtsY[i] - tipHeightPx
          ctx.moveTo(x, topY - barrelHeightPx)
          ctx.lineTo(x, topY)
        }
        ctx.strokeStyle = 'rgba(54, 58, 53, 0.72)'
        ctx.lineWidth = Math.max(0.95, unit * 0.085)
        ctx.lineCap = 'round'
        ctx.stroke()

        // Pass 2: All 96 translucent pipette tips
        ctx.beginPath()
        for (let i = 0; i < 96; i++) {
          const x = tipPtsX[i]
          const y = tipPtsY[i]
          const topY = y - tipHeightPx
          ctx.moveTo(x - halfTopW, topY)
          ctx.lineTo(x + halfTopW, topY)
          ctx.lineTo(x + halfBotW, y)
          ctx.lineTo(x - halfBotW, y)
          ctx.closePath()
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.76)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(92, 97, 90, 0.42)'
        ctx.lineWidth = 0.55
        ctx.stroke()

        // Pass 3: All 96 smooth rising/falling liquid columns
        if (r.tipFill > 0.02) {
          const f = Math.max(0.03, Math.min(0.94, r.tipFill))
          const liqH = f * (tipHeightPx * 0.88)
          const halfLiqW = lerp(halfBotW, halfTopW * 0.88, f)

          ctx.beginPath()
          for (let i = 0; i < 96; i++) {
            const x = tipPtsX[i]
            const y = tipPtsY[i]
            const liqY = y - liqH
            ctx.moveTo(x - halfLiqW, liqY)
            ctx.lineTo(x + halfLiqW, liqY)
            ctx.lineTo(x + halfBotW, y)
            ctx.lineTo(x - halfBotW, y)
            ctx.closePath()
          }
          ctx.fillStyle = rgbStr(activeFluidRgb, 0.86)
          ctx.fill()

          // Pass 4: Dark magnetic beads carried inside tips until dispensed into collection plate!
          if (beadsVisibleInTips) {
            ctx.beginPath()
            const stride = r.beadsInTips > 0.5 ? 1 : 2
            const moving =
              r.phase === 'SUPERNATANT_PULL' || r.phase === 'DISPENSE_OUT'
            for (let i = 0; i < 96; i += stride) {
              const x = tipPtsX[i]
              const y = tipPtsY[i]
              const baseProg = (i * 0.13) % 1
              const prog = moving
                ? ((baseProg + elapsed * 2.4 * beadsFlowDir) % 1 + 1) % 1
                : baseProg
              const bY = lerp(y - 1.2, y - liqH + 1.0, prog)
              ctx.moveTo(x + 1.0, bY)
              ctx.arc(x, bY, 1.0, 0, Math.PI * 2)
            }
            ctx.fillStyle = `rgba(38, 29, 26, ${0.86 * Math.min(1, r.beadsInTips * 1.15)})`
            ctx.fill()
          }
        }

        const accentHex = beadsVisibleInTips
          ? '#B85636'
          : STAGE_MAP[r.tipStage].hex

        drawQuad(
          [
            iso(hx0, 7.35, manifoldZ),
            iso(hx1, 7.35, manifoldZ),
            iso(hx1, 7.35, manifoldZ + headThickness),
            iso(hx0, 7.35, manifoldZ + headThickness),
          ],
          '#232623',
          accentHex,
          1.0,
        )
        drawQuad(
          [
            iso(hx0, -0.35, manifoldZ),
            iso(hx0, 7.35, manifoldZ),
            iso(hx0, 7.35, manifoldZ + headThickness),
            iso(hx0, -0.35, manifoldZ + headThickness),
          ],
          '#181A18',
          '#383C38',
          0.9,
        )
        drawQuad(
          [
            iso(hx0, -0.35, manifoldZ + headThickness),
            iso(hx1, -0.35, manifoldZ + headThickness),
            iso(hx1, 7.35, manifoldZ + headThickness),
            iso(hx0, 7.35, manifoldZ + headThickness),
          ],
          'rgba(28, 31, 28, 0.92)',
          accentHex,
          1.35,
        )

        const headCenter = iso(headX, 3.5, manifoldZ + headThickness)
        ctx.save()
        ctx.font = '600 8.5px "JetBrains Mono", monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = '#FAF8F4'
        ctx.fillText('CO-RE 96 HEAD', headCenter.x, headCenter.y)
        ctx.restore()
      }

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animId)
      observer.disconnect()
    }
  }, [])

  const getHoveredColumn = (e: React.PointerEvent<HTMLCanvasElement>): number | null => {
    if (headModeRef.current === '96ch') return null
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const { unit, originX, originY, plateH } = projParamsRef.current
    if (unit <= 0) return null

    const dx = (x - originX) / unit
    const dy = (y - originY) / unit + plateH * 0.98
    const det = 0.96 * 0.44 - -0.36 * 0.14
    const wx = (0.44 * dx + 0.36 * dy) / det
    const wy = 3.5 + (-0.14 * dx + 0.96 * dy) / det

    if (wy < -0.55 || wy > 7.75 || wx < -0.48 || wx > NUM_COLS - 0.52) {
      return null
    }
    const col = Math.round(wx)
    return col >= 0 && col < NUM_COLS ? col : null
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

  const { regime, mixSpeed, fluorLabel, color: regimeColor } = evaluateFlowRegime(flowRate)
  const activeStageMeta = STAGE_MAP[stage]
  const colNum = activeColDisplay + 1

  const plrSnippet =
    headMode === '96ch'
      ? phaseDisplay === 'aspirate_buf'
        ? `await lh.aspirate96(${activeStageMeta.resourceName}, volume=200)`
        : phaseDisplay === 'aspirate_beads'
          ? `await lh.aspirate96(init_beads, volume=200, flow_rate=${flowRate})`
          : phaseDisplay === 'dispense_out'
            ? `await lh.dispense96(${activeStageMeta.outputResourceName}, volume=200)`
            : `await lh.dispense96(init_beads, volume=200, speed_of_mixing=${mixSpeed})`
      : phaseDisplay === 'aspirate_buf'
        ? `await lh.aspirate(${activeStageMeta.resourceName}["A${colNum}:H${colNum}"], vols=200)`
        : phaseDisplay === 'aspirate_beads'
          ? `await lh.aspirate(init_beads["A${colNum}:H${colNum}"], vols=200, flow_rates=${flowRate})`
          : phaseDisplay === 'dispense_out'
            ? `await lh.dispense(${activeStageMeta.outputResourceName}["A${colNum}:H${colNum}"], vols=200)`
            : `await lh.dispense(init_beads["A${colNum}:H${colNum}"], vols=200, flow_rates=${flowRate})`

  return (
    <figure className="relative flex flex-col rounded-xl border border-[#E5DFD3] bg-[#F6F3EC]/85 shadow-[0_12px_36px_-20px_rgba(24,26,24,0.14)] overflow-hidden">
      {/* Editorial Plate Header with 8-ch / 96-well mode toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD3] px-4 py-2 text-[11px] font-mono tracking-wide text-[#525750]">
        <span className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 rounded-full transition-colors duration-300"
            style={{ backgroundColor: regimeColor }}
          />
          FIG. 03 · STARLET · Ni-MAG
        </span>

        <div className="inline-flex rounded border border-[#E5DFD3] bg-[#FAF8F4] p-0.5 text-[10px]">
          <button
            type="button"
            onClick={() => setHeadMode('8ch')}
            className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
              headMode === '8ch'
                ? 'bg-[#181A18] text-[#FAF8F4]'
                : 'text-[#525750] hover:text-[#181A18]'
            }`}
          >
            8-ch
          </button>
          <button
            type="button"
            onClick={() => setHeadMode('96ch')}
            className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
              headMode === '96ch'
                ? 'bg-[#181A18] text-[#FAF8F4]'
                : 'text-[#525750] hover:text-[#181A18]'
            }`}
          >
            96-well
          </button>
        </div>
      </div>

      {/* Isometric 2.5D Deck Canvas Viewport */}
      <div
        ref={containerRef}
        className="relative h-[285px] sm:h-[310px] w-full paper-grid select-none"
      >
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onClick={handleClick}
          aria-label="Interactive isometric visualization of a Hamilton Microlab STARlet liquid-handling robot executing 8-channel and 96-well Ni-MAG magnetic bead purification of mKate protein using PyLabRobot"
          className={`h-full w-full ${
            hoveredCol !== null ? 'cursor-pointer' : 'cursor-default'
          }`}
        />

        {/* Corner registration marks */}
        <span className="pointer-events-none absolute top-3 left-3 h-2.5 w-2.5 border-t border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute top-3 right-3 h-2.5 w-2.5 border-t border-r border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-3 right-3 h-2.5 w-2.5 border-b border-r border-[#C9C1B2]" />

        {/* Subtle live PyLabRobot callout: equal 6px offset right of & above the bottom-left L-corner */}
        <div className="pointer-events-none absolute bottom-[19px] left-[19px] right-[19px] flex items-center justify-between gap-2 text-[10px] font-mono text-[#7D827A]">
          <code className="truncate rounded border border-[#E5DFD3] bg-[#FAF8F4]/92 px-2 py-0.5 text-[#3F443E]">
            {plrSnippet}
          </code>
          {hoveredCol !== null && headMode === '8ch' && (
            <span className="hidden sm:inline shrink-0 rounded bg-[#1B5E57] px-2 py-0.5 text-[#FAF8F4]">
              COL {hoveredCol + 1} · A–H
            </span>
          )}
        </div>
      </div>

      {/* Controls & Telemetry Tray */}
      <div className="border-t border-[#E5DFD3] bg-[#FAF8F4] px-4 py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Exact 4 Protocol Stage Pills */}
          <div className="inline-flex flex-wrap rounded-md border border-[#E5DFD3] bg-[#F3EFE7] p-0.5 text-[11px] font-mono">
            {STAGES.map((st) => {
              const active = stage === st.id
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStage(st.id)}
                  className={`rounded px-2 py-1 transition-all cursor-pointer ${
                    active
                      ? 'text-[#FAF8F4] shadow-xs'
                      : 'text-[#525750] hover:text-[#181A18]'
                  }`}
                  style={active ? { backgroundColor: st.hex } : undefined}
                >
                  {st.shortLabel}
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
              className="inline-flex items-center gap-1 rounded-md border border-[#E5DFD3] bg-[#F3EFE7] px-2 py-1 font-mono text-[11px] text-[#3F443E] hover:border-[#1B5E57] hover:text-[#1B5E57] transition-colors cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3 w-3" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>Run</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleResetDeck}
              aria-label="Reset 96-well plate and beads"
              title="Reset plate & beads"
              className="inline-flex items-center justify-center rounded-md border border-[#E5DFD3] bg-[#F3EFE7] p-1.5 text-[#525750] hover:border-[#181A18] hover:text-[#181A18] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Calibrated Flow Rate Sweep Slider */}
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#7D827A] shrink-0">
            Flow Rate
          </span>
          <input
            type="range"
            min={15}
            max={80}
            step={5}
            value={flowRate}
            onChange={(e) => setFlowRate(Number(e.target.value))}
            aria-label="Pipette aspiration flow rate in microliters per second"
            className="temp-slider w-full"
            style={{
              background:
                'linear-gradient(90deg, #1B5E57 0%, #1B5E57 30%, #2B5B84 58%, #B85636 100%)',
            }}
          />
          <span className="font-mono text-xs font-medium text-[#181A18] w-[58px] text-right tabular-nums shrink-0">
            {flowRate} µL/s
          </span>
        </div>

        {/* Live Telemetry Strip */}
        <div className="grid grid-cols-3 gap-2 border-t border-[#ECE7DC] pt-2.5 text-[10px] font-mono">
          <div>
            <div className="text-[#7D827A]">MIX SPEED</div>
            <div className="text-[#181A18] font-medium tabular-nums">
              {mixSpeed} · {headMode === '96ch' ? '96-WELL' : `COL ${String(colNum).padStart(2, '0')}`}
            </div>
          </div>
          <div>
            <div className="text-[#7D827A]">mKate FLUOR.</div>
            <div className="text-[#181A18] font-medium tabular-nums">
              {fluorLabel}
            </div>
          </div>
          <div>
            <div className="text-[#7D827A]">BEAD RETENTION</div>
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
        {renderInlineText(FIGURE_CAPTIONS.liquidHandler)}
      </figcaption>
    </figure>
  )
}
