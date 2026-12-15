import React, { useState } from 'react'
import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react'
import type { WorkItem } from '../data/profile'

interface WorkCardProps {
  item: WorkItem
  index: number
}

export const WorkCard: React.FC<WorkCardProps> = ({ item, index }) => {
  const [expanded, setExpanded] = useState(Boolean(item.featured))
  const hasMultipleDetails = item.details.length > 0

  return (
    <article
      className={`group relative flex flex-col justify-between rounded-xl border transition-all duration-200 ${
        item.featured
          ? 'border-[#DCD5C7] bg-[#FFFFFF]/80 p-6 sm:p-7 hover:border-[#1B5E57]/45 hover:shadow-[0_12px_32px_-20px_rgba(24,26,24,0.14)]'
          : 'border-[#E5DFD3] bg-[#FAF8F4] p-5 sm:p-6 hover:border-[#1B5E57]/40 hover:bg-[#FFFFFF]/70'
      }`}
    >
      <div>
        {/* Header metadata row */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#7D827A]">
          <span className="inline-flex items-center gap-1.5 text-[#1B5E57]">
            <span className="text-[#A8A194]">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span>·</span>
            <span>{item.eyebrow}</span>
          </span>
          <span>{item.period}</span>
        </div>

        {/* Title */}
        <h3
          className={`font-serif font-normal tracking-tight text-[#181A18] leading-snug ${
            item.featured ? 'text-2xl sm:text-[26px]' : 'text-xl'
          }`}
        >
          {item.title}
        </h3>

        {/* Advisor / award subline */}
        {item.advisorOrAward && (
          <p className="mt-1.5 text-xs font-mono text-[#6E736B]">
            {item.advisorOrAward}
          </p>
        )}

        {/* Primary summary */}
        <p className="mt-3.5 text-[15px] leading-relaxed text-[#3F443E]">
          {item.summary}
        </p>

        {/* Expandable technical notes */}
        {hasMultipleDetails && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#1B5E57] hover:text-[#134742] transition-colors cursor-pointer"
            >
              <span>{expanded ? 'Hide technical notes' : 'Read technical notes'}</span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {expanded && (
              <ul className="mt-3 space-y-2 border-l border-[#E5DFD3] pl-3.5 text-sm leading-relaxed text-[#525750]">
                {item.details.map((detail, idx) => (
                  <li key={idx}>{detail}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Poster citation if present */}
        {item.poster && (
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#F3EFE7] px-2.5 py-1 text-[11px] font-mono text-[#525750]">
            <Sparkles className="h-3 w-3 text-[#B85636] shrink-0" />
            <span>{item.poster}</span>
          </div>
        )}
      </div>

      {/* Tools / methods tags */}
      <div className="mt-5 flex flex-wrap gap-1.5 pt-4 border-t border-[#ECE7DC]">
        {item.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-md border border-[#E5DFD3] bg-[#F6F3EC] px-2 py-0.5 text-[11px] font-mono text-[#525750]"
          >
            {tag}
          </span>
        ))}
      </div>
    </article>
  )
}
