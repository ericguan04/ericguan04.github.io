import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { TimelineEntry } from '../data/profile'

interface TrajectoryListProps {
  entries: TimelineEntry[]
}

interface HighlightMetrics {
  top: number
  height: number
  nodeY: number
}

export const TrajectoryList: React.FC<TrajectoryListProps> = ({ entries }) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const rowRefs = useRef<(HTMLDivElement | null)[]>([])

  const [activeIdx, setActiveIdx] = useState<number | null>(null)
  const [metrics, setMetrics] = useState<HighlightMetrics | null>(null)
  const [spineRange, setSpineRange] = useState<{ top: number; height: number }>({
    top: 24,
    height: 0,
  })
  const [pointerX, setPointerX] = useState<number>(50)

  const measureSpine = useCallback(() => {
    const first = rowRefs.current[0]
    const last = rowRefs.current[entries.length - 1]
    if (!first || !last) return
    const startY = first.offsetTop + 25
    const endY = last.offsetTop + 25
    setSpineRange({ top: startY, height: Math.max(0, endY - startY) })
  }, [entries.length])

  const measureRow = useCallback((idx: number) => {
    const el = rowRefs.current[idx]
    if (!el) return
    setMetrics({
      top: el.offsetTop,
      height: el.offsetHeight,
      nodeY: el.offsetTop + 25,
    })
  }, [])

  useEffect(() => {
    measureSpine()
    const container = containerRef.current
    if (!container) return
    const ro = new ResizeObserver(() => {
      measureSpine()
      if (activeIdx !== null) {
        measureRow(activeIdx)
      }
    })
    ro.observe(container)
    return () => ro.disconnect()
  }, [activeIdx, measureRow, measureSpine])

  const handleRowEnter = (idx: number) => {
    setActiveIdx(idx)
    measureRow(idx)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0) return
    const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
    setPointerX(pct)
  }

  const handleLeave = () => {
    setActiveIdx(null)
  }

  const isHovering = activeIdx !== null && metrics !== null
  const activeSpineHeight =
    isHovering && metrics ? Math.max(0, metrics.nodeY - spineRange.top) : 0

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onMouseLeave={handleLeave}
      className="relative border-y border-[#E5DFD3]"
    >
      {/* Smoothly gliding row highlight pill with subtle cursor-tracking teal sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-2 -right-2 rounded-xl border border-[#1B5E57]/16 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{
          transform: `translateY(${metrics ? metrics.top + 3 : 3}px)`,
          height: metrics ? Math.max(0, metrics.height - 6) : 0,
          opacity: isHovering ? 1 : 0,
          backgroundColor: 'rgba(243, 239, 231, 0.72)',
          boxShadow: '0 8px 24px -18px rgba(27, 94, 87, 0.25)',
        }}
      >
        {/* Whisper-soft horizontal cursor spotlight inside the gliding card */}
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(280px circle at ${pointerX}% 50%, rgba(27, 94, 87, 0.085), rgba(43, 91, 132, 0.025) 55%, transparent 80%)`,
          }}
        />
        {/* Delicate corner drafting ticks on the right edge */}
        <span className="absolute top-2 right-2 h-2 w-2 border-t border-r border-[#1B5E57]/35" />
        <span className="absolute bottom-2 right-2 h-2 w-2 border-b border-r border-[#1B5E57]/35" />
      </div>

      {/* Left-margin chronological trajectory spine */}
      {spineRange.height > 0 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-6">
          {/* Base archival vertical thread */}
          <div
            className="absolute left-[9px] w-px bg-[#DFD8CA]"
            style={{ top: spineRange.top, height: spineRange.height }}
          />
          {/* Illuminated teal trajectory path tracing down to the hovered milestone */}
          <div
            className="absolute left-[9px] w-px bg-gradient-to-b from-[#1B5E57] to-[#2B5B84] transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={{
              top: spineRange.top,
              height: activeSpineHeight,
              opacity: isHovering ? 0.85 : 0,
            }}
          />
          {/* Soft gliding node beacon along the vertical spine */}
          <div
            className="absolute left-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#1B5E57]/40 bg-[#1B5E57]/12 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={{
              top: metrics ? metrics.nodeY : spineRange.top,
              width: isHovering ? 15 : 8,
              height: isHovering ? 15 : 8,
              opacity: isHovering ? 1 : 0,
            }}
          />
        </div>
      )}

      {/* Timeline rows */}
      <div className="relative z-10 divide-y divide-[#E5DFD3]/85">
        {entries.map((entry, idx) => {
          const isActive = activeIdx === idx
          const isDimmed = isHovering && !isActive
          const isCurrent = idx === 0

          return (
            <div
              key={`${entry.period}-${entry.org}`}
              ref={(el) => {
                rowRefs.current[idx] = el
              }}
              onMouseEnter={() => handleRowEnter(idx)}
              onFocus={() => handleRowEnter(idx)}
              tabIndex={0}
              className={`relative grid grid-cols-1 gap-1.5 py-4 pl-7 pr-2 sm:grid-cols-12 sm:items-baseline sm:gap-4 outline-none transition-opacity duration-300 ${
                isDimmed ? 'opacity-70' : 'opacity-100'
              }`}
            >
              {/* Milestone node on the trajectory spine */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-[9px] top-[25px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'h-2.5 w-2.5 bg-[#1B5E57] ring-2 ring-[#FAF8F4]'
                    : isCurrent
                      ? 'h-2 w-2 bg-[#1B5E57] ring-2 ring-[#FAF8F4]'
                      : 'h-[7px] w-[7px] border border-[#BEB6A6] bg-[#FAF8F4]'
                }`}
              />

              <div
                className={`sm:col-span-3 font-mono text-xs transition-colors duration-300 ${
                  isActive ? 'text-[#1B5E57]' : 'text-[#7D827A]'
                }`}
              >
                {entry.period}
              </div>

              <div
                className={`sm:col-span-5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isActive ? 'translate-x-[3px]' : 'translate-x-0'
                }`}
              >
                <div className="font-medium text-[15px] text-[#181A18]">
                  {entry.role}
                </div>
                <div
                  className={`text-sm transition-colors duration-300 ${
                    isActive ? 'text-[#134742]' : 'text-[#1B5E57]'
                  }`}
                >
                  {entry.org}
                </div>
              </div>

              <div
                className={`sm:col-span-4 text-sm leading-relaxed transition-colors duration-300 ${
                  isActive ? 'text-[#323631]' : 'text-[#525750]'
                }`}
              >
                {entry.note}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
