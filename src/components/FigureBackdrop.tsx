import React from 'react'

/* ============================================================================
 * FIG. 01 — Cryo 100 K ↔ RT 298 K: Thermal-Responsive Diffraction Stage
 * ============================================================================ */
interface CryoRtBackdropProps {
  temperature: number // 100..298 K
}

export const CryoRtBackdrop: React.FC<CryoRtBackdropProps> = ({ temperature }) => {
  const norm = Math.max(0, Math.min(1, (temperature - 100) / 198))
  const cryoOpacity = Math.max(0, 1 - norm * 1.15)
  const rtOpacity = Math.max(0, norm * 1.15 - 0.12)
  const midOpacity = Math.sin(norm * Math.PI)

  // Live thermometer indicator along the right-edge calibration rail (y: 238 at 100K -> 46 at 298K)
  const thermoY = 238 - norm * 192
  const thermoColor =
    temperature <= 160 ? '#2B5B84' : temperature >= 250 ? '#B85636' : '#1B5E57'

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Archival illuminated studio vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 74% 72% at 50% 46%, #FCFBF8 0%, #F5F1E9 64%, #ECE6DA 100%)',
        }}
      />

      {/* Cryo frost-cobalt atmospheric wash (strongest at 100 K) */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: cryoOpacity,
          background:
            'radial-gradient(ellipse 68% 66% at 50% 45%, rgba(43, 91, 132, 0.11) 0%, rgba(43, 91, 132, 0.04) 55%, rgba(43, 91, 132, 0.08) 100%)',
        }}
      />

      {/* Mid-transition mineral-teal glow */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: midOpacity * 0.75,
          background:
            'radial-gradient(ellipse 60% 60% at 50% 46%, rgba(27, 94, 87, 0.09) 0%, transparent 72%)',
        }}
      />

      {/* Room-temperature warm terracotta thermal aura (strongest at 298 K) */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: rtOpacity,
          background:
            'radial-gradient(ellipse 68% 66% at 50% 46%, rgba(184, 86, 54, 0.11) 0%, rgba(184, 86, 54, 0.045) 56%, rgba(184, 86, 54, 0.02) 100%)',
        }}
      />

      {/* Synchrotron diffraction detector rings, goniometer ticks & live K-ruler */}
      <svg
        viewBox="0 0 500 310"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="fig1-fade" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="75%" stopColor="white" stopOpacity="0.85" />
            <stop offset="100%" stopColor="white" stopOpacity="0.15" />
          </radialGradient>
          <mask id="fig1-mask">
            <rect width="500" height="310" fill="url(#fig1-fade)" />
          </mask>
        </defs>

        <g mask="url(#fig1-mask)">
          {/* Subtle resolution detector rings */}
          <circle
            cx="250"
            cy="141"
            r="62"
            fill="none"
            stroke={thermoColor}
            strokeOpacity="0.12"
            strokeWidth="0.8"
          />
          <circle
            cx="250"
            cy="141"
            r="104"
            fill="none"
            stroke={thermoColor}
            strokeOpacity="0.11"
            strokeWidth="0.8"
            strokeDasharray="3 5"
          />
          <circle
            cx="250"
            cy="141"
            r="146"
            fill="none"
            stroke="#7D827A"
            strokeOpacity="0.12"
            strokeWidth="0.75"
          />

          {/* Subtle goniometer angular tick marks around the outer ring */}
          {Array.from({ length: 24 }, (_, idx) => {
            const ang = (idx / 24) * Math.PI * 2
            const major = idx % 6 === 0
            const r0 = major ? 140 : 143
            const r1 = 149
            return (
              <line
                key={idx}
                x1={250 + Math.cos(ang) * r0}
                y1={141 + Math.sin(ang) * r0}
                x2={250 + Math.cos(ang) * r1}
                y2={141 + Math.sin(ang) * r1}
                stroke={major ? thermoColor : '#7D827A'}
                strokeOpacity={major ? 0.28 : 0.16}
                strokeWidth={major ? 1 : 0.7}
              />
            )
          })}

          {/* Resolution shell micro-annotations */}
          <text
            x="256"
            y="84"
            fill={thermoColor}
            fillOpacity="0.34"
            style={{ fontSize: '7.5px', fontFamily: 'JetBrains Mono, monospace' }}
          >
            1.5 Å
          </text>
          <text
            x="256"
            y="43"
            fill="#7D827A"
            fillOpacity="0.36"
            style={{ fontSize: '7.5px', fontFamily: 'JetBrains Mono, monospace' }}
          >
            2.4 Å
          </text>

          {/* Cryo frost corner crystal speckles (fade gently out as temperature rises) */}
          <g opacity={cryoOpacity * 0.42} stroke="#2B5B84" strokeWidth="0.75">
            {[
              [62, 54],
              [96, 82],
              [412, 62],
              [436, 98],
              [78, 224],
            ].map(([cx, cy], idx) => (
              <g key={idx} transform={`translate(${cx}, ${cy})`}>
                <line x1="-3.5" y1="0" x2="3.5" y2="0" />
                <line x1="0" y1="-3.5" x2="0" y2="3.5" />
                <line x1="-2.4" y1="-2.4" x2="2.4" y2="2.4" strokeOpacity="0.6" />
                <line x1="2.4" y1="-2.4" x2="-2.4" y2="2.4" strokeOpacity="0.6" />
              </g>
            ))}
          </g>

          {/* RT thermal-energy contour wave arcs (emerge softly at warmer temperatures) */}
          <g
            opacity={rtOpacity * 0.34}
            fill="none"
            stroke="#B85636"
            strokeWidth="0.8"
            strokeDasharray="2 4"
          >
            <circle cx="250" cy="141" r={82 + norm * 12} />
            <circle cx="250" cy="141" r={120 + norm * 10} strokeOpacity="0.55" />
          </g>
        </g>

        {/* Subtle right-margin live thermal calibration scale (100 K ↔ 298 K) */}
        <g transform="translate(474, 0)">
          <line
            x1="0"
            y1="46"
            x2="0"
            y2="238"
            stroke="#C9C1B2"
            strokeWidth="0.85"
            strokeOpacity="0.65"
          />
          {/* Active filled thermal column from 100 K up to current temperature */}
          <line
            x1="0"
            y1="238"
            x2="0"
            y2={thermoY}
            stroke={thermoColor}
            strokeWidth="1.4"
            strokeOpacity="0.65"
          />
          {/* Scale graduations */}
          {[0, 0.25, 0.5, 0.75, 1].map((f, idx) => {
            const y = 238 - f * 192
            return (
              <line
                key={idx}
                x1={idx % 2 === 0 ? -5 : -3}
                y1={y}
                x2="0"
                y2={y}
                stroke="#7D827A"
                strokeOpacity="0.45"
                strokeWidth="0.8"
              />
            )
          })}
          {/* Live sliding temperature pointer */}
          <circle cx="0" cy={thermoY} r="2.7" fill={thermoColor} opacity="0.85" />
          <text
            x="-6"
            y="49"
            textAnchor="end"
            fill="#B85636"
            fillOpacity="0.55"
            style={{ fontSize: '6.8px', fontFamily: 'JetBrains Mono, monospace' }}
          >
            298K
          </text>
          <text
            x="-6"
            y="241"
            textAnchor="end"
            fill="#2B5B84"
            fillOpacity="0.55"
            style={{ fontSize: '6.8px', fontFamily: 'JetBrains Mono, monospace' }}
          >
            100K
          </text>
        </g>
      </svg>
    </div>
  )
}

/* ============================================================================
 * FIG. 02 — Natural vs. De Novo: Structural Alignment & Contact-Map Blueprint
 * ============================================================================ */
interface NaturalVsDesignedBackdropProps {
  mode: 'natural' | 'denovo' | 'overlay'
}

export const NaturalVsDesignedBackdrop: React.FC<NaturalVsDesignedBackdropProps> = ({
  mode,
}) => {
  const accent =
    mode === 'natural'
      ? { hex: '#1B5E57', rgb: '27, 94, 87' }
      : mode === 'denovo'
        ? { hex: '#2B5B84', rgb: '43, 91, 132' }
        : { hex: '#B85636', rgb: '184, 86, 54' }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Illuminated archival plate background */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 76% 74% at 50% 48%, #FCFBF8 0%, #F5F1E9 65%, #ECE6DA 100%)',
        }}
      />

      {/* Mode-reactive soft ambient spotlight */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{
          background: `radial-gradient(ellipse 64% 62% at 50% 48%, rgba(${accent.rgb}, 0.085) 0%, rgba(${accent.rgb}, 0.025) 58%, transparent 100%)`,
        }}
      />

      {/* Precision structural-alignment graph paper, contact diagonal & index rulers */}
      <svg
        viewBox="0 0 500 310"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <pattern
            id="fig2-minor-grid"
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 16 0 L 0 0 0 16"
              fill="none"
              stroke="#7D827A"
              strokeOpacity="0.08"
              strokeWidth="0.6"
            />
          </pattern>
          <pattern
            id="fig2-major-grid"
            width="64"
            height="64"
            patternUnits="userSpaceOnUse"
          >
            <rect width="64" height="64" fill="url(#fig2-minor-grid)" />
            <path
              d="M 64 0 L 0 0 0 64"
              fill="none"
              stroke={accent.hex}
              strokeOpacity="0.12"
              strokeWidth="0.8"
            />
          </pattern>
          <radialGradient id="fig2-mask-grad" cx="50%" cy="48%" r="54%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="72%" stopColor="white" stopOpacity="0.72" />
            <stop offset="100%" stopColor="white" stopOpacity="0.08" />
          </radialGradient>
          <mask id="fig2-grid-mask">
            <rect width="500" height="310" fill="url(#fig2-mask-grad)" />
          </mask>
        </defs>

        {/* Masked fine Swiss scientific graph grid */}
        <rect
          width="500"
          height="310"
          fill="url(#fig2-major-grid)"
          mask="url(#fig2-grid-mask)"
        />

        {/* Delicate contact-map diagonal (i = j) & RMSD alignment crosshairs */}
        <g mask="url(#fig2-grid-mask)">
          <line
            x1="78"
            y1="42"
            x2="422"
            y2="256"
            stroke={accent.hex}
            strokeOpacity="0.16"
            strokeWidth="0.9"
            strokeDasharray="3 5"
          />
          {/* Subtle quadrant alignment "+" fiducials */}
          {[
            [128, 64],
            [384, 64],
            [128, 256],
            [384, 256],
          ].map(([x, y], idx) => (
            <g
              key={idx}
              transform={`translate(${x}, ${y})`}
              stroke={accent.hex}
              strokeOpacity="0.32"
              strokeWidth="0.85"
            >
              <line x1="-4" y1="0" x2="4" y2="0" />
              <line x1="0" y1="-4" x2="0" y2="4" />
            </g>
          ))}
        </g>

        {/* Top residue-index ruler strip */}
        <g opacity="0.48">
          <line
            x1="44"
            y1="14"
            x2="456"
            y2="14"
            stroke="#C9C1B2"
            strokeWidth="0.7"
          />
          {Array.from({ length: 21 }, (_, idx) => {
            const x = 50 + idx * 20
            const major = idx % 5 === 0
            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1="14"
                  x2={x}
                  y2={major ? 20 : 17}
                  stroke={major ? accent.hex : '#7D827A'}
                  strokeWidth={major ? 0.85 : 0.6}
                />
                {major && idx > 0 && idx < 20 && (
                  <text
                    x={x}
                    y="28"
                    textAnchor="middle"
                    fill="#7D827A"
                    style={{ fontSize: '6.8px', fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    {idx * 2}
                  </text>
                )}
              </g>
            )
          })}
        </g>

        {/* Subtle corner fold-alignment tag */}
        <text
          x="466"
          y="290"
          textAnchor="end"
          fill={accent.hex}
          fillOpacity="0.42"
          style={{ fontSize: '7.5px', fontFamily: 'JetBrains Mono, monospace' }}
        >
          TM-ALIGN · ΔRMSD &lt; 1.2 Å
        </text>
      </svg>
    </div>
  )
}

/* ============================================================================
 * FIG. 03 — Hamilton STARlet · Ni-MAG: Isometric Optical Bench Blueprint
 * ============================================================================ */
interface LiquidHandlerBackdropProps {
  stageHex: string
  flowWarning: boolean
  headMode: '8ch' | '96ch'
}

export const LiquidHandlerBackdrop: React.FC<LiquidHandlerBackdropProps> = ({
  stageHex,
  flowWarning,
  headMode,
}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Illuminated archival laboratory tabletop */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 78% 72% at 52% 52%, #FCFBF8 0%, #F5F1E9 64%, #EBE5D9 100%)',
        }}
      />

      {/* Subtle ambient glow keyed to active purification buffer stage */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{
          background: `radial-gradient(ellipse 62% 56% at 54% 52%, ${stageHex}16 0%, ${stageHex}06 54%, transparent 100%)`,
        }}
      />

      {/* Whisper-subtle terracotta edge warning vignette when flow rate triggers bead pickup */}
      <div
        className="absolute inset-0 transition-opacity duration-400"
        style={{
          opacity: flowWarning ? 1 : 0,
          background:
            'radial-gradient(ellipse 76% 74% at 50% 50%, transparent 56%, rgba(184, 86, 54, 0.12) 100%)',
        }}
      />

      {/* Isometric engineering deck grid (matched to STARlet iso slopes) & X-gantry mm ruler */}
      <svg
        viewBox="0 0 500 310"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="fig3-mask-grad" cx="52%" cy="54%" r="54%">
            <stop offset="0%" stopColor="white" stopOpacity="0.95" />
            <stop offset="68%" stopColor="white" stopOpacity="0.65" />
            <stop offset="100%" stopColor="white" stopOpacity="0.06" />
          </radialGradient>
          <mask id="fig3-iso-mask">
            <rect width="500" height="310" fill="url(#fig3-mask-grad)" />
          </mask>
        </defs>

        {/* Isometric deck bench grid matching Hamilton STARlet projection angles */}
        <g mask="url(#fig3-iso-mask)">
          {/* X-axis rail lines (slope +0.14 / 0.96 ≈ +0.1458) */}
          {Array.from({ length: 13 }, (_, idx) => {
            const y0 = 18 + idx * 24
            const dy = 500 * 0.1458
            return (
              <line
                key={`x-${idx}`}
                x1="0"
                y1={y0}
                x2="500"
                y2={y0 + dy}
                stroke={idx % 3 === 0 ? stageHex : '#7D827A'}
                strokeOpacity={idx % 3 === 0 ? 0.12 : 0.07}
                strokeWidth={idx % 3 === 0 ? 0.8 : 0.55}
              />
            )
          })}

          {/* Y-axis column lines (slope -0.44 / 0.36 ≈ -1.222) */}
          {Array.from({ length: 20 }, (_, idx) => {
            const x0 = -40 + idx * 32
            const dx = 310 / 1.222
            return (
              <line
                key={`y-${idx}`}
                x1={x0}
                y1="310"
                x2={x0 + dx}
                y2="0"
                stroke={idx % 4 === 0 ? stageHex : '#7D827A'}
                strokeOpacity={idx % 4 === 0 ? 0.1 : 0.06}
                strokeWidth={idx % 4 === 0 ? 0.75 : 0.55}
              />
            )
          })}
        </g>

        {/* Top X-gantry millimeter calibration rail */}
        <g opacity="0.52">
          <line
            x1="40"
            y1="14"
            x2="460"
            y2="14"
            stroke="#C9C1B2"
            strokeWidth="0.75"
          />
          {Array.from({ length: 22 }, (_, idx) => {
            const x = 44 + idx * 19.6
            const major = idx % 5 === 0
            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1="14"
                  x2={x}
                  y2={major ? 20 : 17}
                  stroke={major ? stageHex : '#7D827A'}
                  strokeWidth={major ? 0.85 : 0.6}
                />
                {major && (
                  <text
                    x={x}
                    y="28"
                    textAnchor="middle"
                    fill="#7D827A"
                    style={{ fontSize: '6.6px', fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    {idx * 15}mm
                  </text>
                )}
              </g>
            )
          })}
        </g>

        {/* Subtle hardware deck coordinate tag in top-right */}
        <text
          x="472"
          y="46"
          textAnchor="end"
          fill={flowWarning ? '#B85636' : stageHex}
          fillOpacity="0.45"
          style={{ fontSize: '7.2px', fontFamily: 'JetBrains Mono, monospace' }}
        >
          {headMode === '96ch' ? 'CO-RE 96 · DECK' : '8-CH · DECK'}
        </text>
      </svg>
    </div>
  )
}
