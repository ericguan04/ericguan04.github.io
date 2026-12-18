import React, { useState } from 'react'

interface FigureShellProps {
  figureNumber: string
  statusLabel: string
  accentColor: string
  isInteracting?: boolean
  headerRight?: React.ReactNode
  viewport: React.ReactNode
  controls: React.ReactNode
  caption: React.ReactNode
}

export const FigureShell: React.FC<FigureShellProps> = ({
  figureNumber,
  statusLabel,
  accentColor,
  isInteracting = false,
  headerRight,
  viewport,
  controls,
  caption,
}) => {
  const [hovered, setHovered] = useState(false)

  const highlighted = hovered || isInteracting

  return (
    <figure
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className="relative flex flex-col rounded-xl border bg-[#F6F3EC]/85 shadow-[0_12px_36px_-20px_rgba(24,26,24,0.14)] overflow-hidden transition-[border-color,box-shadow] duration-350 ease-out"
      style={{
        borderColor: highlighted ? `${accentColor}70` : '#E5DFD3',
        boxShadow: highlighted
          ? `0 0 0 1px ${accentColor}22, 0 12px 36px -20px rgba(24, 26, 24, 0.16)`
          : '0 12px 36px -20px rgba(24, 26, 24, 0.14)',
      }}
    >
      {/* Simple Editorial Plate Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD3] px-4 py-2.5 text-[11px] font-mono tracking-wide text-[#525750]">
        <span className="flex items-center gap-2">
          <span
            className="inline-block h-2 w-2 rounded-full transition-colors duration-300"
            style={{ backgroundColor: accentColor }}
          />
          {figureNumber} · {statusLabel}
        </span>
        {headerRight}
      </div>

      {/* Interactive Canvas Viewport */}
      {viewport}

      {/* Controls & Telemetry Tray */}
      <div className="border-t border-[#E5DFD3] bg-[#FAF8F4] px-4 py-3.5 space-y-3">
        {controls}
      </div>

      {/* Simple Caption */}
      <figcaption className="border-t border-[#E5DFD3] bg-[#F3EFE7]/60 px-4 py-2 text-[11px] leading-relaxed text-[#525750]">
        {caption}
      </figcaption>
    </figure>
  )
}
