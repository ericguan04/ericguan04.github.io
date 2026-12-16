import React, { useEffect, useState } from 'react'

type StageIndex = 0 | 1 | 2

const LOOP_STAGES = [
  {
    id: 'models',
    label: 'Generative Models',
    color: '#2B5B84',
    caption: 'Propose candidate folds & sequences to test',
  },
  {
    id: 'automation',
    label: 'Lab Automation',
    color: '#1B5E57',
    caption: 'Purify & validate candidates at 96-well scale',
  },
  {
    id: 'dynamics',
    label: 'Protein Dynamics',
    color: '#B85636',
    caption: 'Capture RT ensembles & calibrate next-gen models',
  },
] as const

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
      <div className="mb-2 flex items-center justify-between text-[10px] font-mono tracking-wider text-[#7D827A] uppercase">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full transition-colors duration-500"
            style={{ backgroundColor: activeMeta.color }}
          />
          <span>Research Thesis</span>
        </span>
        <span>Closed-Loop Design</span>
      </div>

      <svg
        viewBox="0 0 340 208"
        className="w-full h-auto"
        role="img"
        aria-label="Animated closed-loop biomolecular design diagram connecting Generative Models, Lab Automation, and Protein Dynamics"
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

          {/* Named paths for smooth traveling signal pulses */}
          <path
            id="loop-path-0"
            d="M 232 42 C 266 58, 280 90, 274 128"
          />
          <path
            id="loop-path-1"
            d="M 214 176 C 186 190, 154 190, 126 176"
          />
          <path
            id="loop-path-2"
            d="M 66 128 C 60 90, 74 58, 108 42"
          />
        </defs>

        {/* Whisper-slow rotating inner calibration ring */}
        <circle
          cx="170"
          cy="112"
          r="56"
          fill="none"
          stroke="#DFD8CA"
          strokeWidth="1"
          strokeDasharray="3 4.5"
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
              <circle r="2.6" fill="#1B5E57">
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
              <circle r="2.6" fill="#B85636">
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
              <circle r="2.6" fill="#2B5B84">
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
          x="170"
          y="108"
          textAnchor="middle"
          className="fill-[#525750]"
          style={{
            fontSize: '8.5px',
            fontFamily: 'JetBrains Mono, monospace',
            letterSpacing: '0.09em',
          }}
        >
          ITERATIVE
        </text>
        <text
          x="170"
          y="121"
          textAnchor="middle"
          className="fill-[#7D827A]"
          style={{
            fontSize: '8px',
            fontFamily: 'JetBrains Mono, monospace',
            letterSpacing: '0.09em',
          }}
        >
          CALIBRATION
        </text>

        {/* Top Node: Generative Modeling */}
        <g
          transform="translate(170, 32)"
          className="cursor-pointer"
          onMouseEnter={() => setHoveredStage(0)}
          onMouseLeave={() => setHoveredStage(null)}
        >
          <rect
            x="-66"
            y="-20"
            width="132"
            height="40"
            rx="9"
            fill="#2B5B84"
            opacity={activeStage === 0 ? 0.09 : 0}
            style={{ transition: 'opacity 400ms ease' }}
          />
          <rect
            x="-64"
            y="-18"
            width="128"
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
            Generative Models
          </text>
          <text
            x="0"
            y="10.5"
            textAnchor="middle"
            className="fill-[#2B5B84]"
            style={{ fontSize: '8px', fontFamily: 'JetBrains Mono, monospace' }}
          >
            Design &amp; Predict
          </text>
        </g>

        {/* Bottom-Right Node: Robotic Automation */}
        <g
          transform="translate(262, 156)"
          className="cursor-pointer"
          onMouseEnter={() => setHoveredStage(1)}
          onMouseLeave={() => setHoveredStage(null)}
        >
          <rect
            x="-66"
            y="-20"
            width="132"
            height="40"
            rx="9"
            fill="#1B5E57"
            opacity={activeStage === 1 ? 0.09 : 0}
            style={{ transition: 'opacity 400ms ease' }}
          />
          <rect
            x="-64"
            y="-18"
            width="128"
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
            Lab Automation
          </text>
          <text
            x="0"
            y="10.5"
            textAnchor="middle"
            className="fill-[#1B5E57]"
            style={{ fontSize: '8px', fontFamily: 'JetBrains Mono, monospace' }}
          >
            High-Throughput Test
          </text>
        </g>

        {/* Bottom-Left Node: Structural Dynamics */}
        <g
          transform="translate(78, 156)"
          className="cursor-pointer"
          onMouseEnter={() => setHoveredStage(2)}
          onMouseLeave={() => setHoveredStage(null)}
        >
          <rect
            x="-66"
            y="-20"
            width="132"
            height="40"
            rx="9"
            fill="#B85636"
            opacity={activeStage === 2 ? 0.09 : 0}
            style={{ transition: 'opacity 400ms ease' }}
          />
          <rect
            x="-64"
            y="-18"
            width="128"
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
            Protein Dynamics
          </text>
          <text
            x="0"
            y="10.5"
            textAnchor="middle"
            className="fill-[#B85636]"
            style={{ fontSize: '8px', fontFamily: 'JetBrains Mono, monospace' }}
          >
            RT Ensembles &amp; Signal
          </text>
        </g>
      </svg>

      {/* Subtle synchronized phase caption */}
      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#E5DFD3]/80 pt-2.5 text-[11px] leading-snug text-[#525750]">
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
