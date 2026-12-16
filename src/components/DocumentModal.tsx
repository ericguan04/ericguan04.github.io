import React, { useEffect, useState } from 'react'
import { Download, ExternalLink, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react'

export interface ViewableDocument {
  title: string
  subtitle: string
  pages: string[]
  pdfUrl: string
  maxWidthClass?: string
}

interface DocumentModalProps {
  doc: ViewableDocument | null
  onClose: () => void
}

export const DocumentModal: React.FC<DocumentModalProps> = ({ doc, onClose }) => {
  const [renderedDoc, setRenderedDoc] = useState<ViewableDocument | null>(doc)
  const [isVisible, setIsVisible] = useState(false)
  const [zoom, setZoom] = useState<number>(1)

  useEffect(() => {
    if (doc) {
      setRenderedDoc(doc)
      setZoom(1)
      let raf2 = 0
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setIsVisible(true)
        })
      })
      return () => {
        cancelAnimationFrame(raf1)
        cancelAnimationFrame(raf2)
      }
    } else {
      setIsVisible(false)
      const timer = window.setTimeout(() => {
        setRenderedDoc(null)
      }, 240)
      return () => window.clearTimeout(timer)
    }
  }, [doc])

  useEffect(() => {
    if (!doc) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))
      }
      if (e.key === '-') {
        setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))
      }
      if (e.key === '0') setZoom(1)
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [doc, onClose])

  if (!renderedDoc) return null

  const isMultiPage = renderedDoc.pages.length > 1

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={renderedDoc.title}
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#181A18]/70 p-3 sm:p-6 backdrop-blur-sm transition-opacity duration-250 ease-out ${
        isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[92vh] w-full ${
          renderedDoc.maxWidthClass ?? 'max-w-6xl'
        } flex-col overflow-hidden rounded-2xl border border-[#DCD5C7] bg-[#FAF8F4] shadow-2xl`}
        style={{
          opacity: isVisible ? 1 : 0,
          transform: isVisible
            ? 'translate3d(0, 0, 0) scale(1)'
            : 'translate3d(0, 14px, 0) scale(0.975)',
          transition:
            'opacity 240ms cubic-bezier(0.22, 1, 0.36, 1), transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Modal Editorial Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] bg-[#F3EFE7]/85 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#1B5E57]">
              {renderedDoc.subtitle}
            </div>
            <h3 className="truncate font-serif text-lg sm:text-xl font-normal text-[#181A18]">
              {renderedDoc.title}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            {/* Zoom Controls */}
            <div className="inline-flex items-center rounded-lg border border-[#DCD5C7] bg-[#FAF8F4] p-0.5">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))
                }
                disabled={zoom <= 1}
                aria-label="Zoom out"
                className="rounded p-1.5 text-[#525750] hover:text-[#181A18] disabled:opacity-35 cursor-pointer disabled:cursor-default"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="w-11 text-center text-[11px] text-[#3F443E] tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))
                }
                disabled={zoom >= 2.5}
                aria-label="Zoom in"
                className="rounded p-1.5 text-[#525750] hover:text-[#181A18] disabled:opacity-35 cursor-pointer disabled:cursor-default"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              {zoom > 1 && (
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  aria-label="Reset zoom"
                  className="rounded p-1.5 text-[#525750] hover:text-[#181A18] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Open original vector PDF */}
            <a
              href={renderedDoc.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-[#FAF8F4] px-2.5 py-1.5 text-[11px] text-[#181A18] hover:border-[#1B5E57] hover:text-[#1B5E57] transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Open PDF</span>
            </a>

            {/* Download PDF */}
            <a
              href={renderedDoc.pdfUrl}
              download
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-[#FAF8F4] px-2.5 py-1.5 text-[11px] text-[#181A18] hover:border-[#1B5E57] hover:text-[#1B5E57] transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Download</span>
            </a>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document viewer"
              className="inline-flex items-center justify-center rounded-lg border border-[#DCD5C7] bg-[#181A18] p-1.5 text-[#FAF8F4] hover:bg-[#1B5E57] hover:border-[#1B5E57] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Zoomable Document Viewport */}
        <div className="relative flex-1 overflow-auto bg-[#ECE7DC]/70 p-3 sm:p-6">
          <div
            className="mx-auto space-y-5 transition-all duration-200 ease-out"
            style={{ width: `${zoom * 100}%` }}
          >
            {renderedDoc.pages.map((src, idx) => (
              <div key={src} className="space-y-1.5">
                {isMultiPage && (
                  <div className="flex justify-end font-mono text-[10px] text-[#7D827A]">
                    Page {idx + 1} of {renderedDoc.pages.length}
                  </div>
                )}
                <img
                  src={src}
                  alt={`${renderedDoc.title}${isMultiPage ? ` — Page ${idx + 1}` : ''}`}
                  onClick={() => setZoom((z) => (z === 1 ? 1.5 : 1))}
                  className={`w-full h-auto rounded-lg border border-[#D8D1C4] bg-white shadow-md ${
                    zoom === 1 ? 'cursor-zoom-in' : 'cursor-zoom-out'
                  }`}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Subtle Footer Hint */}
        <div className="flex items-center justify-between border-t border-[#E5DFD3] bg-[#FAF8F4] px-4 py-2 text-[10px] font-mono text-[#7D827A]">
          <span>Click page to toggle zoom · Scroll to read</span>
          <span className="hidden sm:inline">ESC to close</span>
        </div>
      </div>
    </div>
  )
}
