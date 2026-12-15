import React from 'react'

export const ClosedLoopDiagram: React.FC = () => {
  return (
    <div className="rounded-xl border border-[#E5DFD3] bg-[#F6F3EC]/70 p-5">
      <div className="mb-2 flex items-center justify-between text-[10px] font-mono tracking-wider text-[#7D827A] uppercase">
        <span>Research Thesis</span>
        <span>Closed-Loop Design</span>
      </div>

      <svg
        viewBox="0 0 340 208"
        className="w-full h-auto"
        role="img"
        aria-label="Closed-loop biomolecular design diagram connecting Generative Models, Robotic Wet-Lab, and Dynamic Ensembles"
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
        </defs>

        {/* Subtle inner reference ring */}
        <circle
          cx="170"
          cy="112"
          r="56"
          fill="none"
          stroke="#E5DFD3"
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {/* Curved directional loop arrows cleanly connecting nodes */}
        <path
          d="M 232 42 C 266 58, 280 90, 274 128"
          fill="none"
          stroke="#1B5E57"
          strokeWidth="1.5"
          markerEnd="url(#arrow-teal)"
        />
        <path
          d="M 214 176 C 186 190, 154 190, 126 176"
          fill="none"
          stroke="#B85636"
          strokeWidth="1.5"
          markerEnd="url(#arrow-rt)"
        />
        <path
          d="M 66 128 C 60 90, 74 58, 108 42"
          fill="none"
          stroke="#2B5B84"
          strokeWidth="1.5"
          markerEnd="url(#arrow-cryo)"
        />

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
        <g transform="translate(170, 32)">
          <rect
            x="-64"
            y="-18"
            width="128"
            height="36"
            rx="7"
            fill="#FAF8F4"
            stroke="#2B5B84"
            strokeWidth="1.2"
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
        <g transform="translate(262, 156)">
          <rect
            x="-64"
            y="-18"
            width="128"
            height="36"
            rx="7"
            fill="#FAF8F4"
            stroke="#1B5E57"
            strokeWidth="1.2"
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
        <g transform="translate(78, 156)">
          <rect
            x="-64"
            y="-18"
            width="128"
            height="36"
            rx="7"
            fill="#FAF8F4"
            stroke="#B85636"
            strokeWidth="1.2"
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
    </div>
  )
}
