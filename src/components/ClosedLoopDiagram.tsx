import React, { useEffect, useState } from 'react'
import { CLOSED_LOOP_THESIS } from '../data/profile'

type StageIndex = 0 | 1 | 2

const LOOP_STAGES = CLOSED_LOOP_THESIS.stages

// Amphipathic alpha-helix sequence (M-K-E-A-L-K-Q-V): starts aligned on a crisp horizontal row (y=0),
// then each residue folds alternately up/down into its exact helical turn under the generative sparkle wave!
const SEQ_RESIDUES: {
  aa: string
  cx: number
  cy: number
  nx: string
  ny: string
  color: string
  delay: string
}[] = [
  { aa: 'M', cx: -22, cy: -5.8, nx: '-2.5px', ny: '5.8px', color: '#2B5B84', delay: '0s' },
  { aa: 'K', cx: -15.5, cy: 5.8, nx: '-2px', ny: '-5.8px', color: '#1B5E57', delay: '0.06s' },
  { aa: 'E', cx: -9, cy: -5.8, nx: '-1.5px', ny: '5.8px', color: '#B85636', delay: '0.13s' },
  { aa: 'A', cx: -2.5, cy: 5.8, nx: '-1px', ny: '-5.8px', color: '#2B5B84', delay: '0.19s' },
  { aa: 'L', cx: 4, cy: -5.8, nx: '-0.5px', ny: '5.8px', color: '#2B5B84', delay: '0.26s' },
  { aa: 'K', cx: 10.5, cy: 5.8, nx: '0px', ny: '-5.8px', color: '#1B5E57', delay: '0.32s' },
  { aa: 'Q', cx: 17, cy: -5.8, nx: '0.5px', ny: '5.8px', color: '#1B5E57', delay: '0.39s' },
  { aa: 'V', cx: 23.5, cy: 5.8, nx: '1px', ny: '-5.8px', color: '#2B5B84', delay: '0.45s' },
]

// Subtle companion latent-noise specks orbiting the sequence before denoising inward
const NOISE_PARTICLES: { cx: number; cy: number; nx: string; ny: string; color: string; delay: string }[] = [
  { cx: -20, cy: -5, nx: '-11px', ny: '-6px', color: '#2B5B84', delay: '0.02s' },
  { cx: -6, cy: 6, nx: '-4px', ny: '5px', color: '#1B5E57', delay: '0.16s' },
  { cx: 8, cy: -6, nx: '5px', ny: '-5px', color: '#B85636', delay: '0.30s' },
  { cx: 22, cy: 5, nx: '10px', ny: '5px', color: '#1B5E57', delay: '0.44s' },
]

const GEN_SPARKLES: { cx: number; cy: number; size: number; color: string; delay: string }[] = [
  { cx: -19, cy: -2, size: 4.0, color: '#2B5B84', delay: '0.03s' },
  { cx: -6, cy: 3.5, size: 4.5, color: '#1B5E57', delay: '0.17s' },
  { cx: 7, cy: -3.5, size: 4.3, color: '#B85636', delay: '0.31s' },
  { cx: 20, cy: 2, size: 4.0, color: '#1B5E57', delay: '0.45s' },
]

export const ClosedLoopDiagram: React.FC = () => {
  const [autoStage, setAutoStage] = useState<StageIndex>(0)
  const [hoveredStage, setHoveredStage] = useState<StageIndex | null>(null)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    if (mq.matches) return

    // Calm 2.4s cadence stepping through the 3 nodes in sync with the traveling pulses
    const timer = window.setInterval(() => {
      setAutoStage((prev) => ((prev + 1) % 3) as StageIndex)
    }, 2400)
    return () => window.clearInterval(timer)
  }, [])

  const activeStage = hoveredStage ?? autoStage
  const activeMeta = LOOP_STAGES[activeStage]

  return (
    <div className="rounded-xl border border-[#E5DFD3] bg-[#F6F3EC]/80 p-5 shadow-[0_12px_36px_-22px_rgba(24,26,24,0.14)] backdrop-blur-[2px]">
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-mono tracking-wider text-[#7D827A] uppercase">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full transition-colors duration-500"
            style={{ backgroundColor: activeMeta.color }}
          />
          <span>{CLOSED_LOOP_THESIS.eyebrowLeft}</span>
        </span>
        <span>{CLOSED_LOOP_THESIS.eyebrowRight}</span>
      </div>

      <svg
        viewBox="0 0 368 250"
        className="w-full h-auto"
        role="img"
        aria-label="Animated closed-loop biomolecular design diagram connecting Generative Models, Lab Automation, and Experimental Data"
      >
        <defs>
          <marker
            id="arrow-teal"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 2 L 8 5 L 1 8 z" fill="#1B5E57" />
          </marker>
          <marker
            id="arrow-rt"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 2 L 8 5 L 1 8 z" fill="#B85636" />
          </marker>
          <marker
            id="arrow-cryo"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 2 L 8 5 L 1 8 z" fill="#2B5B84" />
          </marker>

          {/* Named paths for smooth traveling signal pulses (balanced ~90-97px arcs) */}
          <path
            id="loop-path-0"
            d="M 252 62 C 284 78, 298 110, 292 150"
          />
          <path
            id="loop-path-1"
            d="M 224 180 C 204 198, 164 198, 144 180"
          />
          <path
            id="loop-path-2"
            d="M 76 150 C 70 110, 84 78, 116 62"
          />

          {/* Coot-style crystallographic electron density chicken-wire patterns (fine high-res mesh) */}
          <pattern
            id="coot-mesh-blue"
            width="3.8"
            height="3.8"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 0 1.9 L 1.9 0 L 3.8 1.9 L 1.9 3.8 Z"
              fill="none"
              stroke="#2A6EA6"
              strokeWidth="0.58"
              strokeOpacity="0.78"
            />
          </pattern>
          <pattern
            id="coot-mesh-green"
            width="3.6"
            height="3.6"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 0 1.8 L 1.8 0 L 3.6 1.8 L 1.8 3.6 Z"
              fill="none"
              stroke="#1E8A5B"
              strokeWidth="0.62"
              strokeOpacity="0.82"
            />
          </pattern>
          <pattern
            id="coot-mesh-red"
            width="3.6"
            height="3.6"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 0 1.8 L 1.8 0 L 3.6 1.8 L 1.8 3.6 Z"
              fill="none"
              stroke="#C24432"
              strokeWidth="0.62"
              strokeOpacity="0.82"
            />
          </pattern>

          {/* Exact stick-hugging 2Fo-Fc isosurface mask (with high-res hole in center of Tyr ring!) */}
          <mask
            id="coot-2fofc-mask"
            maskUnits="userSpaceOnUse"
            maskContentUnits="userSpaceOnUse"
            x="-56"
            y="-22"
            width="112"
            height="44"
          >
            <rect x="-56" y="-22" width="112" height="44" fill="black" />
            <g
              fill="none"
              stroke="white"
              strokeWidth="6.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M -42 5 L -33 7 L -24 3 L -14 7 L -2 4 L 10 6 L 22 3 L 33 7 L 42 4" />
              <line x1="-14" y1="7" x2="-14" y2="12" />
              <line x1="-24" y1="3" x2="-26" y2="-4.5" />
              <line x1="-2" y1="4" x2="-2" y2="-1.5" />
              <polygon points="-2,-1.5 -7.5,-4.5 -7.5,-10 -2,-13 3.5,-10 3.5,-4.5" />
              <line x1="-2" y1="-13" x2="-2" y2="-15.2" />
              <path d="M 22 3 L 23 -2.5 L 20 -6.5" />
            </g>
            {/* Classic high-resolution hole right inside the aromatic ring */}
            <circle cx="-2" cy="-7.25" r="2.35" fill="black" />
          </mask>
        </defs>

        {/* Whisper-slow rotating inner calibration ring (40 exact even dashes via pathLength=360) */}
        <circle
          cx="184"
          cy="126"
          r="47"
          pathLength={360}
          fill="none"
          stroke="#DFD8CA"
          strokeWidth="1"
          strokeDasharray="3.6 5.4"
          className="animate-orbit-slow"
        />

        {/* Curved directional loop arrows */}
        <use
          href="#loop-path-0"
          fill="none"
          stroke="#1B5E57"
          strokeWidth={activeStage === 0 ? 1.8 : 1.35}
          strokeOpacity={activeStage === 0 ? 0.95 : 0.45}
          markerEnd="url(#arrow-teal)"
          style={{ transition: 'stroke-opacity 450ms ease, stroke-width 450ms ease' }}
        />
        <use
          href="#loop-path-1"
          fill="none"
          stroke="#B85636"
          strokeWidth={activeStage === 1 ? 1.8 : 1.35}
          strokeOpacity={activeStage === 1 ? 0.95 : 0.45}
          markerEnd="url(#arrow-rt)"
          style={{ transition: 'stroke-opacity 450ms ease, stroke-width 450ms ease' }}
        />
        <use
          href="#loop-path-2"
          fill="none"
          stroke="#2B5B84"
          strokeWidth={activeStage === 2 ? 1.8 : 1.35}
          strokeOpacity={activeStage === 2 ? 0.95 : 0.45}
          markerEnd="url(#arrow-cryo)"
          style={{ transition: 'stroke-opacity 450ms ease, stroke-width 450ms ease' }}
        />

        {/* Sequential traveling signal beads along the 3 loop arcs */}
        {!reducedMotion && (
          <>
            <g>
              <circle r="5.5" fill="#1B5E57" opacity="0.18">
                <animateMotion
                  dur="7.2s"
                  repeatCount="indefinite"
                  keyPoints="0;1;1;1"
                  keyTimes="0;0.33;0.34;1"
                  calcMode="spline"
                  keySplines="0.4 0 0.2 1; 0 0 1 1; 0 0 1 1"
                >
                  <mpath href="#loop-path-0" />
                </animateMotion>
                <animate
                  attributeName="opacity"
                  values="0;0.22;0.22;0;0"
                  keyTimes="0;0.05;0.29;0.33;1"
                  dur="7.2s"
                  repeatCount="indefinite"
                />
              </circle>
              <circle r="2.5" fill="#1B5E57">
                <animateMotion
                  dur="7.2s"
                  repeatCount="indefinite"
                  keyPoints="0;1;1;1"
                  keyTimes="0;0.33;0.34;1"
                  calcMode="spline"
                  keySplines="0.4 0 0.2 1; 0 0 1 1; 0 0 1 1"
                >
                  <mpath href="#loop-path-0" />
                </animateMotion>
                <animate
                  attributeName="opacity"
                  values="0;0.95;0.95;0;0"
                  keyTimes="0;0.05;0.29;0.33;1"
                  dur="7.2s"
                  repeatCount="indefinite"
                />
              </circle>
            </g>

            <g>
              <circle r="5.5" fill="#B85636" opacity="0.18">
                <animateMotion
                  dur="7.2s"
                  repeatCount="indefinite"
                  keyPoints="0;0;1;1"
                  keyTimes="0;0.33;0.66;1"
                  calcMode="spline"
                  keySplines="0 0 1 1; 0.4 0 0.2 1; 0 0 1 1"
                >
                  <mpath href="#loop-path-1" />
                </animateMotion>
                <animate
                  attributeName="opacity"
                  values="0;0;0.22;0.22;0;0"
                  keyTimes="0;0.33;0.38;0.62;0.66;1"
                  dur="7.2s"
                  repeatCount="indefinite"
                />
              </circle>
              <circle r="2.5" fill="#B85636">
                <animateMotion
                  dur="7.2s"
                  repeatCount="indefinite"
                  keyPoints="0;0;1;1"
                  keyTimes="0;0.33;0.66;1"
                  calcMode="spline"
                  keySplines="0 0 1 1; 0.4 0 0.2 1; 0 0 1 1"
                >
                  <mpath href="#loop-path-1" />
                </animateMotion>
                <animate
                  attributeName="opacity"
                  values="0;0;0.95;0.95;0;0"
                  keyTimes="0;0.33;0.38;0.62;0.66;1"
                  dur="7.2s"
                  repeatCount="indefinite"
                />
              </circle>
            </g>

            <g>
              <circle r="5.5" fill="#2B5B84" opacity="0.18">
                <animateMotion
                  dur="7.2s"
                  repeatCount="indefinite"
                  keyPoints="0;0;1"
                  keyTimes="0;0.66;1"
                  calcMode="spline"
                  keySplines="0 0 1 1; 0.4 0 0.2 1"
                >
                  <mpath href="#loop-path-2" />
                </animateMotion>
                <animate
                  attributeName="opacity"
                  values="0;0;0.22;0.22;0"
                  keyTimes="0;0.66;0.71;0.95;1"
                  dur="7.2s"
                  repeatCount="indefinite"
                />
              </circle>
              <circle r="2.5" fill="#2B5B84">
                <animateMotion
                  dur="7.2s"
                  repeatCount="indefinite"
                  keyPoints="0;0;1"
                  keyTimes="0;0.66;1"
                  calcMode="spline"
                  keySplines="0 0 1 1; 0.4 0 0.2 1"
                >
                  <mpath href="#loop-path-2" />
                </animateMotion>
                <animate
                  attributeName="opacity"
                  values="0;0;0.95;0.95;0"
                  keyTimes="0;0.66;0.71;0.95;1"
                  dur="7.2s"
                  repeatCount="indefinite"
                />
              </circle>
            </g>
          </>
        )}

        {/* Center text */}
        <text
          x="184"
          y="122"
          textAnchor="middle"
          className="fill-[#525750]"
          style={{
            fontSize: '8.5px',
            fontFamily: 'JetBrains Mono, monospace',
            letterSpacing: '0.09em',
          }}
        >
          {CLOSED_LOOP_THESIS.centerTop}
        </text>
        <text
          x="184"
          y="134.5"
          textAnchor="middle"
          className="fill-[#7D827A]"
          style={{
            fontSize: '8px',
            fontFamily: 'JetBrains Mono, monospace',
            letterSpacing: '0.09em',
          }}
        >
          {CLOSED_LOOP_THESIS.centerBottom}
        </text>

        {/* ============================================================
            CHIBI 01: Tiny Protein Being Generated / Denoised (Top)
           ============================================================ */}
        <g
          transform="translate(184, 20)"
          opacity={activeStage === 0 ? 1 : 0.72}
          style={{ transition: 'opacity 400ms ease' }}
          className="cursor-pointer"
          onMouseEnter={() => setHoveredStage(0)}
          onMouseLeave={() => setHoveredStage(null)}
        >
          {/* Subtle latent-space corner brackets */}
          <path
            d="M -38 -9 L -42 -9 L -42 9 L -38 9 M 38 -9 L 42 -9 L 42 9 L 38 9"
            fill="none"
            stroke="#2B5B84"
            strokeWidth="0.9"
            strokeOpacity="0.32"
            strokeLinecap="round"
          />

          {/* 1) Linear amino-acid sequence (M-K-E-A-L-K-Q-V) + subtle latent specks folding into the helix */}
          <line
            x1="-30"
            y1="5.2"
            x2="30"
            y2="5.2"
            stroke="#2B5B84"
            strokeWidth="0.65"
            strokeDasharray="1.8 2"
            className="chibi-seq-rail"
          />
          {SEQ_RESIDUES.map((res, idx) => (
            <text
              key={idx}
              x={res.cx}
              y={res.cy}
              textAnchor="middle"
              dominantBaseline="central"
              fill={res.color}
              className="chibi-seq-letter"
              style={
                {
                  fontSize: '6.5px',
                  fontWeight: 600,
                  fontFamily: 'JetBrains Mono, monospace',
                  '--nx': res.nx,
                  '--ny': res.ny,
                  animationDelay: res.delay,
                } as React.CSSProperties
              }
            >
              {res.aa}
            </text>
          ))}
          {NOISE_PARTICLES.map((p, idx) => (
            <circle
              key={idx}
              cx={p.cx}
              cy={p.cy}
              r="1.15"
              fill={p.color}
              className="chibi-noise-dot"
              style={
                {
                  '--nx': p.nx,
                  '--ny': p.ny,
                  animationDelay: p.delay,
                } as React.CSSProperties
              }
            />
          ))}

          {/* 2) Right-handed 3D alpha-helix crystallizing directly underneath the denoising wavefront */}
          <g className="chibi-protein-bob" strokeLinecap="round" strokeLinejoin="round">
            {/* Back-side helical turns (bottom-left -> top-right, muted depth behind axis) */}
            <path
              d="M -27 1 C -26 -4, -24.5 -7.5, -22 -7.5"
              fill="none"
              stroke="#2B5B84"
              strokeWidth="2.1"
              strokeOpacity="0.52"
              className="chibi-helix-seg"
              style={{ animationDelay: '0s' }}
            />
            <path
              d="M -15.5 7.5 C -12.5 7.5, -12 -7.5, -9 -7.5"
              fill="none"
              stroke="#245376"
              strokeWidth="2.7"
              strokeOpacity="0.44"
              className="chibi-helix-seg"
              style={{ animationDelay: '0.12s' }}
            />
            <path
              d="M -2.5 7.5 C 0.5 7.5, 1 -7.5, 4 -7.5"
              fill="none"
              stroke="#1E5863"
              strokeWidth="2.7"
              strokeOpacity="0.44"
              className="chibi-helix-seg"
              style={{ animationDelay: '0.26s' }}
            />
            <path
              d="M 10.5 7.5 C 13.5 7.5, 14 -7.5, 17 -7.5"
              fill="none"
              stroke="#1B5E57"
              strokeWidth="2.7"
              strokeOpacity="0.44"
              className="chibi-helix-seg"
              style={{ animationDelay: '0.40s' }}
            />
            <path
              d="M 23.5 7.5 C 26 7.5, 26.8 2, 28 -1"
              fill="none"
              stroke="#2F7A6F"
              strokeWidth="2.1"
              strokeOpacity="0.52"
              className="chibi-helix-seg"
              style={{ animationDelay: '0.50s' }}
            />

            {/* Delicate backbone i -> i+4 hydrogen-bond ticks along the helix core */}
            <g
              className="chibi-hbond"
              stroke="#B85636"
              strokeWidth="0.75"
              strokeDasharray="1.6 1.5"
            >
              <line x1="-18" y1="-3.5" x2="-6" y2="-3.5" />
              <line x1="-11" y1="3.5" x2="1" y2="3.5" />
              <line x1="-5" y1="-3.5" x2="7" y2="-3.5" />
              <line x1="2" y1="3.5" x2="14" y2="3.5" />
              <line x1="8" y1="-3.5" x2="20" y2="-3.5" />
            </g>

            {/* Front-side sculpted ribbon straps (top-left -> bottom-right, crossing IN FRONT) */}
            {[
              { d: 'M -22 -7.5 C -19 -7.5, -18.5 7.5, -15.5 7.5', delay: '0.05s', color: '#2B5B84' },
              { d: 'M -9 -7.5 C -6 -7.5, -5.5 7.5, -2.5 7.5', delay: '0.19s', color: '#225D73' },
              { d: 'M 4 -7.5 C 7 -7.5, 7.5 7.5, 10.5 7.5', delay: '0.33s', color: '#1B5E57' },
              { d: 'M 17 -7.5 C 20 -7.5, 20.5 7.5, 23.5 7.5', delay: '0.47s', color: '#267267' },
            ].map((turn, idx) => (
              <g key={idx}>
                {/* Subtle parchment knock-out for crisp 3D over/under ribbon separation */}
                <path
                  d={turn.d}
                  fill="none"
                  stroke="#F6F3EC"
                  strokeWidth="5.4"
                  className="chibi-helix-seg"
                  style={{ animationDelay: turn.delay }}
                />
                {/* Main sculpted front ribbon strap */}
                <path
                  d={turn.d}
                  fill="none"
                  stroke={turn.color}
                  strokeWidth="3.6"
                  className="chibi-helix-seg"
                  style={{ animationDelay: turn.delay }}
                />
                {/* Whisper-thin inner highlight sheen on the front ribbon */}
                <path
                  d={turn.d}
                  fill="none"
                  stroke="#FAF8F4"
                  strokeWidth="0.7"
                  strokeOpacity="0.45"
                  className="chibi-helix-seg"
                  style={{ animationDelay: turn.delay }}
                />
              </g>
            ))}
          </g>

          {/* 3) Generative sparkles integrated right along the denoising wavefront as noise turns into each helical turn */}
          {GEN_SPARKLES.map((s, idx) => {
            const inner = s.size * 0.28
            const d = `M ${s.cx} ${s.cy - s.size} L ${s.cx + inner} ${s.cy - inner} L ${s.cx + s.size} ${s.cy} L ${s.cx + inner} ${s.cy + inner} L ${s.cx} ${s.cy + s.size} L ${s.cx - inner} ${s.cy + inner} L ${s.cx - s.size} ${s.cy} L ${s.cx - inner} ${s.cy - inner} Z`
            return (
              <path
                key={idx}
                d={d}
                fill={s.color}
                className="chibi-sparkle"
                style={{ animationDelay: s.delay }}
              />
            )
          })}
        </g>

        {/* Top Node: Generative Models */}
        <g
          transform="translate(184, 58)"
          className="cursor-pointer"
          onMouseEnter={() => setHoveredStage(0)}
          onMouseLeave={() => setHoveredStage(null)}
        >
          <rect
            x="-65"
            y="-20"
            width="130"
            height="40"
            rx="9"
            fill="#2B5B84"
            opacity={activeStage === 0 ? 0.09 : 0}
            style={{ transition: 'opacity 400ms ease' }}
          />
          <rect
            x="-63"
            y="-18"
            width="126"
            height="36"
            rx="7"
            fill={activeStage === 0 ? '#FFFFFF' : '#FAF8F4'}
            stroke="#2B5B84"
            strokeWidth={activeStage === 0 ? 1.55 : 1.1}
            strokeOpacity={activeStage === 0 ? 1 : 0.55}
            style={{ transition: 'all 400ms ease' }}
          />
          <text
            x="0"
            y="-2"
            textAnchor="middle"
            className="fill-[#181A18]"
            style={{
              fontSize: '10.5px',
              fontWeight: 500,
              fontFamily: 'Inter, sans-serif',
            }}
          >
            {LOOP_STAGES[0].label}
          </text>
          <text
            x="0"
            y="10.5"
            textAnchor="middle"
            className="fill-[#2B5B84]"
            style={{ fontSize: '8px', fontFamily: 'JetBrains Mono, monospace' }}
          >
            {LOOP_STAGES[0].sublabel}
          </text>
        </g>

        {/* Bottom-Right Node: Lab Automation */}
        <g
          transform="translate(292, 174)"
          className="cursor-pointer"
          onMouseEnter={() => setHoveredStage(1)}
          onMouseLeave={() => setHoveredStage(null)}
        >
          <rect
            x="-65"
            y="-20"
            width="130"
            height="40"
            rx="9"
            fill="#1B5E57"
            opacity={activeStage === 1 ? 0.09 : 0}
            style={{ transition: 'opacity 400ms ease' }}
          />
          <rect
            x="-63"
            y="-18"
            width="126"
            height="36"
            rx="7"
            fill={activeStage === 1 ? '#FFFFFF' : '#FAF8F4'}
            stroke="#1B5E57"
            strokeWidth={activeStage === 1 ? 1.55 : 1.1}
            strokeOpacity={activeStage === 1 ? 1 : 0.55}
            style={{ transition: 'all 400ms ease' }}
          />
          <text
            x="0"
            y="-2"
            textAnchor="middle"
            className="fill-[#181A18]"
            style={{
              fontSize: '10.5px',
              fontWeight: 500,
              fontFamily: 'Inter, sans-serif',
            }}
          >
            {LOOP_STAGES[1].label}
          </text>
          <text
            x="0"
            y="10.5"
            textAnchor="middle"
            className="fill-[#1B5E57]"
            style={{ fontSize: '8px', fontFamily: 'JetBrains Mono, monospace' }}
          >
            {LOOP_STAGES[1].sublabel}
          </text>
        </g>

        {/* ============================================================
            CHIBI 02: Tiny Chibi Lab Robot Scooting & Pipetting (Bottom-Right)
           ============================================================ */}
        <g
          transform="translate(292, 224)"
          opacity={activeStage === 1 ? 1 : 0.74}
          style={{ transition: 'opacity 400ms ease' }}
          className="cursor-pointer"
          onMouseEnter={() => setHoveredStage(1)}
          onMouseLeave={() => setHoveredStage(null)}
        >
          {/* Delicate lab bench track */}
          <line
            x1="-56"
            y1="12.2"
            x2="54"
            y2="12.2"
            stroke="#1B5E57"
            strokeOpacity="0.32"
            strokeWidth="1"
            strokeLinecap="round"
          />

          {/* Left mini reagent tube rack */}
          <g transform="translate(-45, 2.5)">
            <rect
              x="-6"
              y="3.5"
              width="12"
              height="6"
              rx="1.2"
              fill="#FAF8F4"
              stroke="#1B5E57"
              strokeWidth="0.95"
              strokeOpacity="0.7"
            />
            {/* Two tiny reagent vials */}
            <rect x="-4" y="-3" width="3" height="8" rx="1.4" fill="#FAF8F4" stroke="#525750" strokeWidth="0.8" />
            <rect x="-3.5" y="0.5" width="2" height="4" rx="0.8" fill="#2B5B84" opacity="0.85" />
            <rect x="1" y="-3" width="3" height="8" rx="1.4" fill="#FAF8F4" stroke="#525750" strokeWidth="0.8" />
            <rect x="1.5" y="-0.2" width="2" height="4.7" rx="0.8" fill="#1B5E57" opacity="0.85" />
          </g>

          {/* Right mini 3-well assay plate (center well aligned to robot pipette tip at x = 37.5) */}
          <g transform="translate(37.5, 4.5)">
            <rect
              x="-9"
              y="1.5"
              width="18"
              height="6"
              rx="1.5"
              fill="#FAF8F4"
              stroke="#1B5E57"
              strokeWidth="0.95"
              strokeOpacity="0.75"
            />
            <rect x="-6.5" y="3" width="3.2" height="3" rx="0.8" fill="#1B5E57" opacity="0.35" />
            <rect x="-1.6" y="3" width="3.2" height="3" rx="0.8" fill="#1B5E57" className="chibi-well-fill" />
            <rect x="3.3" y="3" width="3.2" height="3" rx="0.8" fill="#B85636" opacity="0.5" />
          </g>

          {/* Tiny falling pipette droplet timed to robot pause at right plate */}
          <circle
            cx="37.5"
            cy="-1.5"
            r="1.45"
            fill="#1B5E57"
            className="chibi-drop"
          />

          {/* Adorable tiny chibi robot scooting back & forth */}
          <g className="chibi-bot-patrol">
            <g className="chibi-bot-bob">
              {/* Antenna */}
              <line
                x1="0"
                y1="-11"
                x2="0"
                y2="-15"
                stroke="#1B5E57"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
              <circle cx="0" cy="-16.2" r="1.8" fill="#1B5E57" />

              {/* Side pipette arm */}
              <path
                d="M 8 -2 L 11.5 -2 L 11.5 2.5"
                fill="none"
                stroke="#525750"
                strokeWidth="1.15"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Tiny conical pipette tip */}
              <polygon
                points="10.2,2.4 12.8,2.4 11.5,6.2"
                fill="#1B5E57"
                opacity="0.82"
              />

              {/* Rounded capsule chibi body */}
              <rect
                x="-8"
                y="-11"
                width="16"
                height="17"
                rx="5.2"
                fill="#FAF8F4"
                stroke="#1B5E57"
                strokeWidth="1.25"
              />

              {/* Dark visor face */}
              <rect
                x="-5.6"
                y="-8.4"
                width="11.2"
                height="6.2"
                rx="2.4"
                fill="#202624"
              />

              {/* Two tiny blinking eyes */}
              <circle
                cx="-2.3"
                cy="-5.3"
                r="1.15"
                fill="#A7EFE6"
                className="chibi-bot-eye"
              />
              <circle
                cx="2.3"
                cy="-5.3"
                r="1.15"
                fill="#A7EFE6"
                className="chibi-bot-eye"
              />

              {/* Tiny chest indicator */}
              <rect
                x="-3.2"
                y="0.6"
                width="6.4"
                height="2"
                rx="1"
                fill="#1B5E57"
                opacity="0.32"
              />
              <circle cx="-1.5" cy="1.6" r="0.7" fill="#1B5E57" />
              <circle cx="1.5" cy="1.6" r="0.7" fill="#B85636" opacity="0.8" />

              {/* Two little wheels */}
              <circle cx="-4.2" cy="8.4" r="2.3" fill="#2A302C" />
              <circle cx="-4.2" cy="8.4" r="0.75" fill="#FAF8F4" />
              <circle cx="4.2" cy="8.4" r="2.3" fill="#2A302C" />
              <circle cx="4.2" cy="8.4" r="0.75" fill="#FAF8F4" />
            </g>
          </g>
        </g>

        {/* Bottom-Left Node: Experimental Data */}
        <g
          transform="translate(76, 174)"
          className="cursor-pointer"
          onMouseEnter={() => setHoveredStage(2)}
          onMouseLeave={() => setHoveredStage(null)}
        >
          <rect
            x="-65"
            y="-20"
            width="130"
            height="40"
            rx="9"
            fill="#B85636"
            opacity={activeStage === 2 ? 0.09 : 0}
            style={{ transition: 'opacity 400ms ease' }}
          />
          <rect
            x="-63"
            y="-18"
            width="126"
            height="36"
            rx="7"
            fill={activeStage === 2 ? '#FFFFFF' : '#FAF8F4'}
            stroke="#B85636"
            strokeWidth={activeStage === 2 ? 1.55 : 1.1}
            strokeOpacity={activeStage === 2 ? 1 : 0.55}
            style={{ transition: 'all 400ms ease' }}
          />
          <text
            x="0"
            y="-2"
            textAnchor="middle"
            className="fill-[#181A18]"
            style={{
              fontSize: '10.5px',
              fontWeight: 500,
              fontFamily: 'Inter, sans-serif',
            }}
          >
            {LOOP_STAGES[2].label}
          </text>
          <text
            x="0"
            y="10.5"
            textAnchor="middle"
            className="fill-[#B85636]"
            style={{ fontSize: '8px', fontFamily: 'JetBrains Mono, monospace' }}
          >
            {LOOP_STAGES[2].sublabel}
          </text>
        </g>

        {/* ============================================================
            CHIBI 03: Mini Coot Electron Density & Protein Sticks (Bottom-Left)
           ============================================================ */}
        <g
          transform="translate(76, 222)"
          opacity={activeStage === 2 ? 1 : 0.78}
          style={{ transition: 'opacity 400ms ease' }}
          className="cursor-pointer"
          onMouseEnter={() => setHoveredStage(2)}
          onMouseLeave={() => setHoveredStage(null)}
        >
          {/* Compact drafting viewport brackets (matching top Generative Models width) */}
          <path
            d="M -38 -10 L -42 -10 L -42 9.5 L -38 9.5 M 38 -10 L 42 -10 L 42 9.5 L 38 9.5"
            fill="none"
            stroke="#7D827A"
            strokeWidth="0.85"
            strokeOpacity="0.34"
            strokeLinecap="round"
          />

          <g transform="scale(0.76, 0.78)">
            <g className="chibi-coot-rock">
              {/* 1) High-res Blue 2Fo-Fc chicken-wire isosurface tightly hugging every bond + open ring center */}
            <g className="chibi-ed-mesh">
              {/* Crisp outer isosurface contour rim derived directly from the stick geometry */}
              <g
                fill="none"
                stroke="#2A6EA6"
                strokeWidth="7.4"
                strokeOpacity="0.58"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M -42 5 L -33 7 L -24 3 L -14 7 L -2 4 L 10 6 L 22 3 L 33 7 L 42 4" />
                <line x1="-14" y1="7" x2="-14" y2="12" />
                <line x1="-24" y1="3" x2="-26" y2="-4.5" />
                <line x1="-2" y1="4" x2="-2" y2="-1.5" />
                <polygon points="-2,-1.5 -7.5,-4.5 -7.5,-10 -2,-13 3.5,-10 3.5,-4.5" />
                <line x1="-2" y1="-13" x2="-2" y2="-15.2" />
                <path d="M 22 3 L 23 -2.5 L 20 -6.5" />
              </g>
              {/* Clean parchment interior knockout so only the crisp outer contour rim remains */}
              <g
                fill="none"
                stroke="#F6F3EC"
                strokeWidth="5.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M -42 5 L -33 7 L -24 3 L -14 7 L -2 4 L 10 6 L 22 3 L 33 7 L 42 4" />
                <line x1="-14" y1="7" x2="-14" y2="12" />
                <line x1="-24" y1="3" x2="-26" y2="-4.5" />
                <line x1="-2" y1="4" x2="-2" y2="-1.5" />
                <polygon points="-2,-1.5 -7.5,-4.5 -7.5,-10 -2,-13 3.5,-10 3.5,-4.5" />
                <line x1="-2" y1="-13" x2="-2" y2="-15.2" />
                <path d="M 22 3 L 23 -2.5 L 20 -6.5" />
              </g>

              {/* Masked fine blue diamond chicken-wire filling the tight stick envelope */}
              <g mask="url(#coot-2fofc-mask)">
                <rect x="-52" y="-20" width="104" height="38" fill="#2A6EA6" fillOpacity="0.06" />
                <rect x="-52" y="-20" width="104" height="38" fill="url(#coot-mesh-blue)" />
              </g>

              {/* Crisp inner donut contour edge inside the aromatic ring */}
              <circle
                cx="-2"
                cy="-7.25"
                r="2.35"
                fill="#F6F3EC"
                stroke="#2A6EA6"
                strokeWidth="0.72"
                strokeOpacity="0.65"
              />
            </g>

              {/* 2) Green +Fo-Fc positive difference-density chicken-wire snugly wrapping alternate conformer B (subtle foreground parallax) */}
              <g className="chibi-coot-parallax-front">
                <g className="chibi-coot-green">
                  <path
                    d="M 29 -7.2 C 30.5 -10.5, 35.8 -10.8, 39.8 -7.8 C 43 -5.4, 42.5 -1.4, 38.2 -1.2 C 34.4 -1, 31.2 -2.6, 29.4 -4.5 C 28.5 -5.4, 28.4 -6.3, 29 -7.2 Z"
                    fill="#1E8A5B"
                    fillOpacity="0.08"
                  />
                  <path
                    d="M 29 -7.2 C 30.5 -10.5, 35.8 -10.8, 39.8 -7.8 C 43 -5.4, 42.5 -1.4, 38.2 -1.2 C 34.4 -1, 31.2 -2.6, 29.4 -4.5 C 28.5 -5.4, 28.4 -6.3, 29 -7.2 Z"
                    fill="url(#coot-mesh-green)"
                    stroke="#1E8A5B"
                    strokeWidth="0.9"
                    strokeOpacity="0.86"
                  />
                </g>
              </g>

              {/* 3) Red -Fo-Fc negative difference-density chicken-wire pockets (subtle background parallax) */}
              <g className="chibi-coot-parallax-back">
                <g className="chibi-coot-red">
                  {/* Compact negative difference lobe near shifted residue */}
                  <path
                    d="M 10.5 -9.5 C 11.4 -12.6, 16.4 -13, 18.4 -10.2 C 19.6 -8.4, 17.4 -5.4, 13.8 -5.8 C 11.4 -6.1, 9.9 -7.8, 10.5 -9.5 Z"
                    fill="#C24432"
                    fillOpacity="0.08"
                  />
                  <path
                    d="M 10.5 -9.5 C 11.4 -12.6, 16.4 -13, 18.4 -10.2 C 19.6 -8.4, 17.4 -5.4, 13.8 -5.8 C 11.4 -6.1, 9.9 -7.8, 10.5 -9.5 Z"
                    fill="url(#coot-mesh-red)"
                    stroke="#C24432"
                    strokeWidth="0.88"
                    strokeOpacity="0.86"
                  />
                  {/* Tiny companion negative difference pocket on left */}
                  <path
                    d="M -40 -7 C -39.2 -9.8, -34.5 -10, -33.2 -7.8 C -32.2 -6, -34.6 -3.8, -37.8 -4.2 C -39.8 -4.5, -40.6 -5.8, -40 -7 Z"
                    fill="url(#coot-mesh-red)"
                    stroke="#C24432"
                    strokeWidth="0.85"
                    strokeOpacity="0.78"
                  />
                </g>
              </g>

            {/* 4) Crisp Protein Stick Model nested inside the electron density */}
            <g strokeLinecap="round" strokeLinejoin="round">
              {/* Peptide backbone C-C-N-Ca zig-zag (charcoal/slate carbon sticks) */}
              <path
                d="M -42 5 L -33 7 L -24 3 L -14 7 L -2 4 L 10 6 L 22 3 L 33 7 L 42 4"
                fill="none"
                stroke="#2C302C"
                strokeWidth="1.85"
              />

              {/* Nitrogen (blue CPK) backbone half-bond highlights */}
              <path
                d="M -36 6.3 L -30 5.7 M 7 5.5 L 13 5.2"
                fill="none"
                stroke="#2A6EA6"
                strokeWidth="1.95"
              />

              {/* Carbonyl C=O pointing down with classic red CPK oxygen tip */}
              <line x1="-14" y1="7" x2="-14" y2="10" stroke="#2C302C" strokeWidth="1.65" />
              <line x1="-14" y1="9.5" x2="-14" y2="12" stroke="#C24432" strokeWidth="1.75" />

              {/* Left residue short Cβ stub */}
              <line x1="-24" y1="3" x2="-26" y2="-4.5" stroke="#2C302C" strokeWidth="1.7" />

              {/* Center hero aromatic ring (Tyr/Phe side chain) */}
              <line x1="-2" y1="4" x2="-2" y2="-1.5" stroke="#2C302C" strokeWidth="1.8" />
              <polygon
                points="-2,-1.5 -7.5,-4.5 -7.5,-10 -2,-13 3.5,-10 3.5,-4.5"
                fill="none"
                stroke="#2C302C"
                strokeWidth="1.7"
              />
              {/* Subtle aromatic resonance ring */}
              <circle
                cx="-2"
                cy="-7.25"
                r="2.6"
                fill="none"
                stroke="#525750"
                strokeWidth="0.85"
                strokeDasharray="1.8 1.2"
              />
              {/* Tiny phenolic -OH oxygen tip at top of Tyr ring */}
              <line x1="-2" y1="-13" x2="-2" y2="-15.2" stroke="#C24432" strokeWidth="1.75" />

              {/* Right residue: Primary conformer A inside blue 2Fo-Fc */}
              <path
                d="M 22 3 L 23 -2.5 L 20 -6.5"
                fill="none"
                stroke="#2C302C"
                strokeWidth="1.7"
              />

              {/* Right residue: Alternate conformer B gently appearing inside the green +Fo-Fc cage */}
              <g className="chibi-coot-parallax-front">
                <g className="chibi-rotamer-b">
                  <path
                    d="M 23 -2.5 L 33 -6.8 L 38.5 -4.5"
                    fill="none"
                    stroke="#1E8A5B"
                    strokeWidth="1.65"
                    strokeDasharray="1.8 1.3"
                  />
                  <line x1="36.5" y1="-5.3" x2="39.5" y2="-4.1" stroke="#C24432" strokeWidth="1.7" />
                </g>
              </g>
            </g>
            </g>
          </g>
        </g>
      </svg>

      {/* Subtle synchronized phase caption */}
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#E5DFD3]/80 pt-2.5 text-[11px] leading-snug text-[#525750]">
        <span className="truncate">{activeMeta.caption}</span>
        <span
          className="font-mono text-[10px] shrink-0 transition-colors duration-300"
          style={{ color: activeMeta.color }}
        >
          0{activeStage + 1} / 03
        </span>
      </div>
    </div>
  )
}
