import React, { useEffect, useRef, useState } from 'react'

type CompareMode = 'natural' | 'denovo' | 'overlay'

interface NodePos {
  id: number
  x: number // normalized -1..1
  y: number // normalized -1..1
  region: 'pocket' | 'core' | 'allosteric' | 'surface'
  label: string
  // Whether this residue is a flexible multiconformer in each class
  flexNatural: boolean
  flexDenovo: boolean
  rotamerAngle: number
}

interface Edge {
  a: number
  b: number
  strength: number // 0..1
}

// Structurally matched protein fold (same backbone & residue coordinates via Foldseek)
// Total flexible residues: Natural = 9 / 26 (35%), De Novo = 9 / 26 (35%) -> comparable overall rotamer flexibility,
// yet diverging sharply in spatial distribution and allosteric network organization (qFit + RINFAIRE).
const RESIDUE_NODES: NodePos[] = [
  // Allosteric entry lobe (top-left)
  { id: 0, x: -0.78, y: -0.44, region: 'surface', label: 'LYS 12', flexNatural: false, flexDenovo: true, rotamerAngle: -2.4 },
  { id: 1, x: -0.62, y: -0.58, region: 'allosteric', label: 'ARG 19', flexNatural: true, flexDenovo: false, rotamerAngle: -1.9 },
  { id: 2, x: -0.44, y: -0.46, region: 'allosteric', label: 'TYR 24', flexNatural: true, flexDenovo: false, rotamerAngle: -1.2 },
  { id: 3, x: -0.26, y: -0.64, region: 'surface', label: 'GLN 31', flexNatural: false, flexDenovo: true, rotamerAngle: -1.5 },
  { id: 4, x: -0.04, y: -0.54, region: 'core', label: 'LEU 38', flexNatural: false, flexDenovo: false, rotamerAngle: -0.9 },
  { id: 5, x: 0.2, y: -0.64, region: 'surface', label: 'GLU 45', flexNatural: false, flexDenovo: true, rotamerAngle: -1.1 },
  { id: 6, x: 0.44, y: -0.52, region: 'surface', label: 'SER 52', flexNatural: false, flexDenovo: true, rotamerAngle: -0.6 },
  { id: 7, x: 0.68, y: -0.36, region: 'surface', label: 'ASP 59', flexNatural: false, flexDenovo: true, rotamerAngle: -0.3 },

  // Central allosteric spine & hydrophobic core
  { id: 8, x: -0.68, y: -0.14, region: 'surface', label: 'ASN 66', flexNatural: false, flexDenovo: true, rotamerAngle: 2.9 },
  { id: 9, x: -0.42, y: -0.18, region: 'core', label: 'HIS 73', flexNatural: true, flexDenovo: false, rotamerAngle: 2.4 },
  { id: 10, x: -0.18, y: -0.24, region: 'core', label: 'PHE 81', flexNatural: true, flexDenovo: false, rotamerAngle: -2.1 },
  { id: 11, x: 0.08, y: -0.22, region: 'core', label: 'ILE 89', flexNatural: false, flexDenovo: false, rotamerAngle: -0.8 },
  { id: 12, x: 0.34, y: -0.18, region: 'core', label: 'VAL 96', flexNatural: false, flexDenovo: false, rotamerAngle: 0.2 },
  { id: 13, x: 0.62, y: -0.06, region: 'pocket', label: 'TRP 104', flexNatural: true, flexDenovo: true, rotamerAngle: 0.4 },

  // Lower core & hinge
  { id: 14, x: -0.76, y: 0.22, region: 'surface', label: 'THR 112', flexNatural: false, flexDenovo: true, rotamerAngle: 2.6 },
  { id: 15, x: -0.48, y: 0.16, region: 'core', label: 'MET 119', flexNatural: false, flexDenovo: false, rotamerAngle: 2.1 },
  { id: 16, x: -0.22, y: 0.08, region: 'core', label: 'ASP 126', flexNatural: true, flexDenovo: false, rotamerAngle: 1.8 },
  { id: 17, x: 0.04, y: 0.06, region: 'core', label: 'CYS 133', flexNatural: true, flexDenovo: false, rotamerAngle: 1.1 },
  { id: 18, x: 0.32, y: 0.12, region: 'pocket', label: 'TYR 141', flexNatural: true, flexDenovo: false, rotamerAngle: 0.7 },
  { id: 19, x: 0.66, y: 0.26, region: 'pocket', label: 'HIS 148', flexNatural: true, flexDenovo: false, rotamerAngle: 0.5 },

  // Bottom rim
  { id: 20, x: -0.58, y: 0.52, region: 'surface', label: 'PRO 155', flexNatural: false, flexDenovo: false, rotamerAngle: 2.0 },
  { id: 21, x: -0.32, y: 0.46, region: 'surface', label: 'LYS 162', flexNatural: false, flexDenovo: true, rotamerAngle: 1.7 },
  { id: 22, x: -0.04, y: 0.42, region: 'core', label: 'ALA 170', flexNatural: false, flexDenovo: false, rotamerAngle: 1.4 },
  { id: 23, x: 0.24, y: 0.48, region: 'surface', label: 'GLN 177', flexNatural: false, flexDenovo: false, rotamerAngle: 1.1 },
  { id: 24, x: 0.52, y: 0.54, region: 'surface', label: 'GLU 184', flexNatural: false, flexDenovo: false, rotamerAngle: 0.9 },
]

// Smooth closed backbone fold path passing through the matched fold architecture
const BACKBONE_ORDER = [
  0, 1, 2, 9, 10, 4, 3, 5, 6, 7, 13, 12, 11, 17, 18, 19, 24, 23, 22, 16, 15, 21, 20, 14, 8,
]

// Coherent, long-range RINFAIRE allosteric network in Natural proteins (Allosteric Site -> Core -> Active Pocket)
const NATURAL_EDGES: Edge[] = [
  { a: 1, b: 2, strength: 0.95 },
  { a: 2, b: 9, strength: 0.9 },
  { a: 2, b: 10, strength: 0.85 },
  { a: 9, b: 10, strength: 0.88 },
  { a: 9, b: 16, strength: 0.82 },
  { a: 10, b: 16, strength: 0.92 },
  { a: 10, b: 17, strength: 0.88 },
  { a: 16, b: 17, strength: 0.94 },
  { a: 17, b: 18, strength: 0.95 },
  { a: 18, b: 13, strength: 0.86 },
  { a: 18, b: 19, strength: 0.92 },
  { a: 13, b: 19, strength: 0.84 },
]

// Fragmented, localized surface coupling in De Novo designs (short isolated peripheral pairs, no spanning spine)
const DENOVO_EDGES: Edge[] = [
  { a: 0, b: 8, strength: 0.55 },
  { a: 8, b: 14, strength: 0.5 },
  { a: 5, b: 6, strength: 0.52 },
  { a: 6, b: 7, strength: 0.58 },
  { a: 7, b: 13, strength: 0.48 },
]

const TEAL_RGB: [number, number, number] = [27, 94, 87] // #1B5E57 Natural
const RT_RGB: [number, number, number] = [184, 86, 54] // #B85636 Allosteric coupling highlight
const CRYO_RGB: [number, number, number] = [43, 91, 132] // #2B5B84 De Novo

function rgbStr(rgb: [number, number, number], a: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`
}

function getConnectedComponent(startId: number, edges: Edge[]): Set<number> {
  const visited = new Set<number>([startId])
  const queue = [startId]
  while (queue.length > 0) {
    const cur = queue.shift()!
    for (const e of edges) {
      if (e.a === cur && !visited.has(e.b)) {
        visited.add(e.b)
        queue.push(e.b)
      } else if (e.b === cur && !visited.has(e.a)) {
        visited.add(e.a)
        queue.push(e.a)
      }
    }
  }
  return visited
}

export const NaturalVsDesignedCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const [mode, setMode] = useState<CompareMode>('natural')
  const [hoveredNodeId, setHoveredNodeId] = useState<number | null>(null)

  const modeRef = useRef<CompareMode>(mode)
  const hoveredRef = useRef<number | null>(null)
  // Smooth blend weights for Natural (natAlpha) & De Novo (denAlpha)
  const blendRef = useRef({ nat: 1, den: 0 })
  const projectedNodesRef = useRef<{ id: number; x: number; y: number }[]>([])

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  useEffect(() => {
    hoveredRef.current = hoveredNodeId
  }, [hoveredNodeId])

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
      const curMode = modeRef.current

      const targetNat = curMode === 'natural' ? 1 : curMode === 'overlay' ? 0.92 : 0
      const targetDen = curMode === 'denovo' ? 1 : curMode === 'overlay' ? 0.92 : 0
      blendRef.current.nat += (targetNat - blendRef.current.nat) * 0.1
      blendRef.current.den += (targetDen - blendRef.current.den) * 0.1

      const natW = blendRef.current.nat
      const denW = blendRef.current.den

      ctx.clearRect(0, 0, width, height)

      const cx = width * 0.5
      const cy = height * 0.48
      const rx = Math.min(width * 0.41, 210)
      const ry = Math.min(height * 0.37, 118)

      const toScreen = (n: NodePos) => ({
        x: cx + n.x * rx,
        y: cy + n.y * ry,
      })

      const pts = RESIDUE_NODES.map((n) => ({
        id: n.id,
        ...toScreen(n),
      }))
      projectedNodesRef.current = pts

      // 1) Subtle matched fold silhouette & functional zone annotations
      ctx.save()
      // Soft outer protein envelope (matched Foldseek fold)
      ctx.beginPath()
      ctx.ellipse(cx, cy, rx * 1.06, ry * 1.08, -0.06, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(250, 248, 244, 0.55)'
      ctx.fill()
      ctx.setLineDash([3, 5])
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.11)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.setLineDash([])

      // Subtle hydrophobic core ellipse
      ctx.beginPath()
      ctx.ellipse(cx - rx * 0.06, cy - ry * 0.04, rx * 0.56, ry * 0.54, 0.08, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(24, 26, 24, 0.025)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.06)'
      ctx.lineWidth = 0.85
      ctx.stroke()

      // Functional site soft markers (Allosteric Site top-left, Active Pocket right)
      const alloPos = toScreen(RESIDUE_NODES[1])
      const pocketPos = toScreen(RESIDUE_NODES[18])

      ctx.font = '500 8.5px "JetBrains Mono", monospace'
      ctx.fillStyle = 'rgba(125, 130, 122, 0.85)'
      ctx.textAlign = 'left'
      ctx.fillText('ALLOSTERIC SITE', alloPos.x - 18, alloPos.y - 20)
      ctx.textAlign = 'right'
      ctx.fillText('FUNCTIONAL POCKET', pocketPos.x + 56, pocketPos.y + 54)
      ctx.restore()

      // 2) Matched C-alpha backbone trace (identical in Natural & De Novo)
      ctx.save()
      ctx.beginPath()
      BACKBONE_ORDER.forEach((nodeId, idx) => {
        const p = pts[nodeId]
        if (idx === 0) ctx.moveTo(p.x, p.y)
        else {
          const prev = pts[BACKBONE_ORDER[idx - 1]]
          const mx = (prev.x + p.x) * 0.5
          const my = (prev.y + p.y) * 0.5
          ctx.quadraticCurveTo(prev.x, prev.y, mx, my)
        }
      })
      ctx.strokeStyle = 'rgba(24, 26, 24, 0.11)'
      ctx.lineWidth = 1.6
      ctx.lineCap = 'round'
      ctx.stroke()
      ctx.restore()

      // Determine active connected component if user hovers a residue
      const hovId = hoveredRef.current
      const natComp =
        hovId !== null && RESIDUE_NODES[hovId].flexNatural
          ? getConnectedComponent(hovId, NATURAL_EDGES)
          : null
      const denComp =
        hovId !== null && RESIDUE_NODES[hovId].flexDenovo
          ? getConnectedComponent(hovId, DENOVO_EDGES)
          : null

      // 3) Draw Natural RINFAIRE Allosteric Coupling Network (coherent long-range spine)
      if (natW > 0.02) {
        ctx.save()
        NATURAL_EDGES.forEach((edge, idx) => {
          const p1 = pts[edge.a]
          const p2 = pts[edge.b]
          const inHover = natComp ? natComp.has(edge.a) && natComp.has(edge.b) : false
          const dimmed = natComp !== null && !inHover

          const alpha = natW * (dimmed ? 0.14 : inHover ? 0.92 : 0.62)
          ctx.beginPath()
          ctx.moveTo(p1.x, p1.y)
          ctx.lineTo(p2.x, p2.y)
          ctx.lineWidth = inHover ? 2.4 : 1.75
          ctx.strokeStyle = rgbStr(inHover ? RT_RGB : TEAL_RGB, alpha)
          ctx.stroke()

          // Traveling allosteric coupling pulse along coherent natural pathway
          if (!reducedMotion && !dimmed && natW > 0.4) {
            const t = (elapsed * 0.42 + idx * 0.19) % 1
            const px = p1.x + (p2.x - p1.x) * t
            const py = p1.y + (p2.y - p1.y) * t
            ctx.beginPath()
            ctx.arc(px, py, inHover ? 2.6 : 2.0, 0, Math.PI * 2)
            ctx.fillStyle = rgbStr(inHover ? RT_RGB : TEAL_RGB, natW * 0.85)
            ctx.fill()
          }
        })
        ctx.restore()
      }

      // 4) Draw De Novo Fragmented Surface Couplings (disconnected peripheral stubs)
      if (denW > 0.02) {
        ctx.save()
        DENOVO_EDGES.forEach((edge) => {
          const p1 = pts[edge.a]
          const p2 = pts[edge.b]
          const inHover = denComp ? denComp.has(edge.a) && denComp.has(edge.b) : false
          const dimmed = denComp !== null && !inHover

          ctx.beginPath()
          ctx.moveTo(p1.x, p1.y)
          ctx.lineTo(p2.x, p2.y)
          ctx.setLineDash([3, 3.5])
          ctx.lineWidth = inHover ? 2.1 : 1.4
          ctx.strokeStyle = rgbStr(CRYO_RGB, denW * (dimmed ? 0.14 : inHover ? 0.88 : 0.56))
          ctx.stroke()
        })
        ctx.setLineDash([])
        ctx.restore()
      }

      // 5) Draw residue nodes & multiconformer rotamer fans (qFit)
      RESIDUE_NODES.forEach((node) => {
        const p = pts[node.id]
        const isHov = hovId === node.id

        const natActive = node.flexNatural ? natW : 0
        const denActive = node.flexDenovo ? denW : 0
        const anyFlex = Math.max(natActive, denActive)

        // Draw rotamer fan arms for flexible residues
        const drawRotamerFan = (weight: number, color: [number, number, number], phaseOffset: number) => {
          if (weight < 0.03) return
          const motion = reducedMotion
            ? 0
            : Math.sin(elapsed * 2.1 + node.id * 0.7 + phaseOffset) * 0.12
          const len = 13.5 * weight
          const angles = [-0.46, 0, 0.46]
          ctx.save()
          angles.forEach((da, aIdx) => {
            const ang = node.rotamerAngle + da + motion * (aIdx === 1 ? 0.5 : 1)
            const tx = p.x + Math.cos(ang) * len
            const ty = p.y + Math.sin(ang) * len
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(tx, ty)
            ctx.lineWidth = aIdx === 1 ? 1.3 : 1.0
            if (aIdx !== 1) ctx.setLineDash([2, 2])
            ctx.strokeStyle = rgbStr(color, weight * (aIdx === 1 ? 0.72 : 0.48))
            ctx.stroke()
            ctx.setLineDash([])

            ctx.beginPath()
            ctx.arc(tx, ty, aIdx === 1 ? 2.1 : 1.7, 0, Math.PI * 2)
            ctx.fillStyle = '#FAF8F4'
            ctx.fill()
            ctx.lineWidth = 1.1
            ctx.strokeStyle = rgbStr(color, weight * 0.8)
            ctx.stroke()
          })
          ctx.restore()
        }

        if (natActive > 0.03) drawRotamerFan(natActive, TEAL_RGB, 0)
        if (denActive > 0.03) drawRotamerFan(denActive, CRYO_RGB, 1.4)

        // Base residue dot
        if (anyFlex > 0.05) {
          const isNatDominant = natActive >= denActive
          const inNatChain = natComp?.has(node.id)
          const nodeColor =
            inNatChain && natActive > 0.2
              ? RT_RGB
              : isNatDominant
                ? TEAL_RGB
                : CRYO_RGB

          // Soft flexibility halo
          ctx.beginPath()
          ctx.arc(p.x, p.y, isHov ? 11 : 8.5, 0, Math.PI * 2)
          ctx.fillStyle = rgbStr(nodeColor, anyFlex * (isHov ? 0.22 : 0.12))
          ctx.fill()

          // Core residue circle
          ctx.beginPath()
          ctx.arc(p.x, p.y, isHov ? 5.2 : 4.2, 0, Math.PI * 2)
          ctx.fillStyle = '#FAF8F4'
          ctx.fill()
          ctx.lineWidth = isHov ? 2.2 : 1.8
          ctx.strokeStyle = rgbStr(nodeColor, Math.max(0.4, anyFlex))
          ctx.stroke()
        } else {
          // Rigid single-conformer residue
          ctx.beginPath()
          ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(125, 130, 122, 0.35)'
          ctx.fill()
        }

        // Hover label
        if (isHov) {
          ctx.save()
          ctx.font = '500 9.5px "JetBrains Mono", monospace'
          ctx.textAlign = 'center'
          const tag = `${node.label} · ${node.region.toUpperCase()}`
          const tw = ctx.measureText(tag).width + 12
          const tx = Math.max(tw * 0.5 + 8, Math.min(width - tw * 0.5 - 8, p.x))
          const ty = p.y - 18
          ctx.fillStyle = '#181A18'
          ctx.beginPath()
          ctx.roundRect(tx - tw * 0.5, ty - 10, tw, 17, 4)
          ctx.fill()
          ctx.fillStyle = '#FAF8F4'
          ctx.fillText(tag, tx, ty + 2)
          ctx.restore()
        }
      })

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animId)
      observer.disconnect()
    }
  }, [])

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top

    let closestId: number | null = null
    let closestDist = 20
    for (const p of projectedNodesRef.current) {
      const node = RESIDUE_NODES[p.id]
      const activeInMode =
        mode === 'natural'
          ? node.flexNatural
          : mode === 'denovo'
            ? node.flexDenovo
            : node.flexNatural || node.flexDenovo
      if (!activeInMode) continue
      const d = Math.hypot(mx - p.x, my - p.y)
      if (d < closestDist) {
        closestDist = d
        closestId = p.id
      }
    }
    if (closestId !== hoveredRef.current) {
      setHoveredNodeId(closestId)
    }
  }

  const handlePointerLeave = () => {
    setHoveredNodeId(null)
  }

  const telemetry =
    mode === 'natural'
      ? {
          rotamerFlex: '36% of res.',
          spatial: 'CORE-COUPLED',
          network: 'COHERENT SPINE',
          color: '#1B5E57',
          status: 'NATURAL MATCH (FOLDSEEK)',
        }
      : mode === 'denovo'
        ? {
            rotamerFlex: '36% of res.',
            spatial: 'SURFACE-SCATTERED',
            network: 'FRAGMENTED',
            color: '#2B5B84',
            status: 'DE NOVO DESIGN (2002–2025)',
          }
        : {
            rotamerFlex: '≈ MATCHED',
            spatial: 'DIVERGENT',
            network: 'Δ NETWORK GAP',
            color: '#B85636',
            status: 'MATCHED PAIR OVERLAY',
          }

  return (
    <figure className="relative flex flex-col rounded-xl border border-[#E5DFD3] bg-[#F6F3EC]/85 shadow-[0_12px_36px_-20px_rgba(24,26,24,0.14)] overflow-hidden">
      {/* Editorial Plate Header */}
      <div className="flex items-center justify-between border-b border-[#E5DFD3] px-4 py-2.5 text-[11px] font-mono tracking-wide text-[#525750]">
        <span className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 rounded-full transition-colors duration-300"
            style={{ backgroundColor: telemetry.color }}
          />
          FIG. 02 · {telemetry.status}
        </span>
        <span className="text-[#7D827A] select-none hidden sm:inline">
          HOVER RESIDUES
        </span>
      </div>

      {/* Interactive Network & Multiconformer Viewport */}
      <div
        ref={containerRef}
        className="relative h-[285px] sm:h-[310px] w-full paper-grid select-none"
      >
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          aria-label="Interactive comparison of rotamer flexibility and allosteric coupling networks in structurally matched natural versus de novo designed proteins"
          className={`h-full w-full ${
            hoveredNodeId !== null ? 'cursor-pointer' : 'cursor-default'
          }`}
        />

        {/* Corner registration marks */}
        <span className="pointer-events-none absolute top-3 left-3 h-2.5 w-2.5 border-t border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute top-3 right-3 h-2.5 w-2.5 border-t border-r border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-[#C9C1B2]" />
        <span className="pointer-events-none absolute bottom-3 right-3 h-2.5 w-2.5 border-b border-r border-[#C9C1B2]" />

        {/* Subtle legend */}
        <div className="pointer-events-none absolute bottom-2.5 left-4 flex flex-wrap items-center gap-3 text-[10px] font-mono text-[#7D827A]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full border-[1.5px] border-[#1B5E57] bg-[#FAF8F4]" />
            Natural coupled
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full border-[1.5px] border-[#2B5B84] bg-[#FAF8F4]" />
            De novo scattered
          </span>
        </div>
      </div>

      {/* Controls & Telemetry Tray */}
      <div className="border-t border-[#E5DFD3] bg-[#FAF8F4] px-4 py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-md border border-[#E5DFD3] bg-[#F3EFE7] p-0.5 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setMode('natural')}
              className={`rounded px-2.5 py-1 transition-all cursor-pointer ${
                mode === 'natural'
                  ? 'bg-[#1B5E57] text-[#FAF8F4] shadow-xs'
                  : 'text-[#525750] hover:text-[#181A18]'
              }`}
            >
              Natural
            </button>
            <button
              type="button"
              onClick={() => setMode('denovo')}
              className={`rounded px-2.5 py-1 transition-all cursor-pointer ${
                mode === 'denovo'
                  ? 'bg-[#2B5B84] text-[#FAF8F4] shadow-xs'
                  : 'text-[#525750] hover:text-[#181A18]'
              }`}
            >
              De Novo
            </button>
            <button
              type="button"
              onClick={() => setMode('overlay')}
              className={`rounded px-2.5 py-1 transition-all cursor-pointer ${
                mode === 'overlay'
                  ? 'bg-[#B85636] text-[#FAF8F4] shadow-xs'
                  : 'text-[#525750] hover:text-[#181A18]'
              }`}
            >
              Overlay
            </button>
          </div>

          <span className="font-mono text-[10px] text-[#7D827A]">
            qFit + RINFAIRE · 2002–2025
          </span>
        </div>

        {/* Telemetry Readout */}
        <div className="grid grid-cols-3 gap-2 border-t border-[#ECE7DC] pt-2.5 text-[10px] font-mono">
          <div>
            <div className="text-[#7D827A]">ROTAMER FLEX.</div>
            <div className="text-[#181A18] font-medium">
              {telemetry.rotamerFlex}
            </div>
          </div>
          <div>
            <div className="text-[#7D827A]">DISTRIBUTION</div>
            <div className="text-[#181A18] font-medium">{telemetry.spatial}</div>
          </div>
          <div>
            <div className="text-[#7D827A]">ALLOSTERY</div>
            <div
              className="font-medium transition-colors duration-300"
              style={{ color: telemetry.color }}
            >
              {telemetry.network}
            </div>
          </div>
        </div>
      </div>

      {/* Caption */}
      <figcaption className="border-t border-[#E5DFD3] bg-[#F3EFE7]/60 px-4 py-2 text-[11px] leading-relaxed text-[#525750]">
        Across structurally matched pairs, de novo designs show total rotamer flexibility
        comparable to natural proteins—but their flexible residues scatter rather than
        forming coherent allosteric pathways.
      </figcaption>
    </figure>
  )
}
