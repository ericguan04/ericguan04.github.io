import React from 'react'
import { ArrowUpRight, Github, Maximize2, Presentation } from 'lucide-react'
import type { FigureId, PosterAsset, WorkItem } from '../data/profile'
import { ProteinEnsembleCanvas } from './ProteinEnsembleCanvas'
import { NaturalVsDesignedCanvas } from './NaturalVsDesignedCanvas'
import { LiquidHandlerCanvas } from './LiquidHandlerCanvas'
import { Reveal } from './ScrollReveal'

interface WorkRowProps {
  item: WorkItem
  index: number
  onOpenPoster?: (poster: PosterAsset) => void
}

function renderFigure(figureId: FigureId) {
  switch (figureId) {
    case 'cryo-rt':
      return <ProteinEnsembleCanvas />
    case 'natural-vs-designed':
      return <NaturalVsDesignedCanvas />
    case 'liquid-handler':
      return <LiquidHandlerCanvas />
  }
}

export const WorkShowcaseRow: React.FC<WorkRowProps> = ({
  item,
  index,
  onOpenPoster,
}) => {
  return (
    <article className="py-10 sm:py-12 first:pt-2 last:pb-2">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left column: Research narrative & methods */}
        <Reveal className="lg:col-span-6 flex flex-col justify-between space-y-4">
          <div>
            {/* Eyebrow & Period */}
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
            <h3 className="font-serif text-2xl sm:text-[28px] font-normal tracking-tight text-[#181A18] leading-[1.2]">
              {item.title}
            </h3>

            {/* Advisor / Fellowship */}
            {item.advisorOrAward && (
              <p className="mt-2 text-xs font-mono text-[#6E736B]">
                {item.advisorOrAward}
              </p>
            )}

            {/* Concise overview */}
            <p className="mt-4 text-[15.5px] leading-relaxed text-[#3F443E]">
              {item.summary}
            </p>

            {/* Technical highlights */}
            {item.details.length > 0 && (
              <ul className="mt-4 space-y-2.5 border-l border-[#E5DFD3] pl-4 text-sm leading-relaxed text-[#525750]">
                {item.details.map((detail, idx) => (
                  <li key={idx}>{detail}</li>
                ))}
              </ul>
            )}

            {/* Interactive Poster & GitHub Repo links */}
            {(item.poster || item.githubUrl) && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {item.poster && onOpenPoster && (
                  <button
                    type="button"
                    onClick={() => onOpenPoster(item.poster!)}
                    className="group inline-flex items-center gap-2 rounded-lg border border-[#DCD5C7] bg-[#F3EFE7]/90 px-3 py-1.5 text-xs font-mono text-[#181A18] hover:border-[#1B5E57] hover:bg-[#1B5E57] hover:text-[#FAF8F4] transition-all cursor-pointer"
                  >
                    <Presentation className="h-3.5 w-3.5 text-[#B85636] group-hover:text-[#FAF8F4] transition-colors shrink-0" />
                    <span>View Poster · {item.poster.label}</span>
                    <Maximize2 className="h-3 w-3 opacity-65 group-hover:opacity-100 shrink-0" />
                  </button>
                )}
                {item.githubUrl && (
                  <a
                    href={item.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-[#FAF8F4] px-3 py-1.5 text-xs font-mono text-[#181A18] hover:border-[#181A18] hover:bg-[#181A18] hover:text-[#FAF8F4] transition-all"
                  >
                    <Github className="h-3.5 w-3.5 shrink-0" />
                    <span>Repository</span>
                    <ArrowUpRight className="h-3 w-3 opacity-65 group-hover:opacity-100 shrink-0" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Methods / Toolkit tags */}
          <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[#ECE7DC]">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-[#E5DFD3] bg-[#F6F3EC] px-2 py-0.5 text-[11px] font-mono text-[#525750]"
              >
                {tag}
              </span>
            ))}
          </div>
        </Reveal>

        {/* Right column: Paired interactive scientific figure */}
        {item.figureId && (
          <Reveal className="lg:col-span-6" delayMs={100}>
            {renderFigure(item.figureId)}
          </Reveal>
        )}
      </div>
    </article>
  )
}

export const CompactWorkRow: React.FC<WorkRowProps> = ({
  item,
  index,
  onOpenPoster,
}) => {
  return (
    <Reveal className="py-7 first:pt-4 last:pb-0" delayMs={(index % 3) * 60}>
      <article className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-10">
        {/* Left header column */}
        <div className="lg:col-span-5">
          <div className="mb-1.5 flex items-center gap-2 text-[11px] font-mono text-[#7D827A]">
            <span className="text-[#A8A194]">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span>·</span>
            <span className="text-[#1B5E57]">{item.eyebrow}</span>
          </div>
          <h3 className="font-serif text-xl sm:text-[22px] font-normal tracking-tight text-[#181A18] leading-snug">
            {item.title}
          </h3>
          <div className="mt-1.5 text-xs font-mono text-[#7D827A]">
            {item.period}
            {item.advisorOrAward ? ` · ${item.advisorOrAward}` : ''}
          </div>
        </div>

        {/* Right details column */}
        <div className="lg:col-span-7 space-y-3">
          <p className="text-[15px] leading-relaxed text-[#3F443E]">
            {item.summary}
          </p>

          {(item.poster || item.githubUrl) && (
            <div className="flex flex-wrap items-center gap-2">
              {item.poster && onOpenPoster && (
                <button
                  type="button"
                  onClick={() => onOpenPoster(item.poster!)}
                  className="group inline-flex items-center gap-2 rounded-lg border border-[#DCD5C7] bg-[#F3EFE7]/90 px-3 py-1.5 text-xs font-mono text-[#181A18] hover:border-[#1B5E57] hover:bg-[#1B5E57] hover:text-[#FAF8F4] transition-all cursor-pointer"
                >
                  <Presentation className="h-3.5 w-3.5 text-[#B85636] group-hover:text-[#FAF8F4] transition-colors shrink-0" />
                  <span>View Poster · {item.poster.label}</span>
                  <Maximize2 className="h-3 w-3 opacity-65 group-hover:opacity-100 shrink-0" />
                </button>
              )}
              {item.githubUrl && (
                <a
                  href={item.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-[#FAF8F4] px-3 py-1.5 text-xs font-mono text-[#181A18] hover:border-[#181A18] hover:bg-[#181A18] hover:text-[#FAF8F4] transition-all"
                >
                  <Github className="h-3.5 w-3.5 shrink-0" />
                  <span>Repository</span>
                  <ArrowUpRight className="h-3 w-3 opacity-65 group-hover:opacity-100 shrink-0" />
                </a>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 pt-1">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-[#E5DFD3] bg-[#F6F3EC] px-2 py-0.5 text-[11px] font-mono text-[#525750]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </article>
    </Reveal>
  )
}
