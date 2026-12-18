import { useState, type CSSProperties } from 'react'
import {
  ArrowUpRight,
  FileText,
  Github,
  Linkedin,
  Mail,
  MapPin,
} from 'lucide-react'
import {
  ABOUT,
  HONORS,
  PROFILE,
  RESEARCH_AND_PROJECTS,
  SECTION_COPY,
  TIMELINE,
  TOOLKIT,
  type PosterAsset,
} from './data/profile'
import { ClosedLoopDiagram } from './components/ClosedLoopDiagram'
import { CompactWorkRow, WorkShowcaseRow } from './components/WorkCard'
import { DraftingRule, Reveal } from './components/ScrollReveal'
import { AmbientBackground } from './components/AmbientBackground'
import { DocumentModal, type ViewableDocument } from './components/DocumentModal'
import { ConnectCard } from './components/ConnectCard'
import { TrajectoryList } from './components/TrajectoryList'
import { useScrollState, type SectionId } from './hooks/useScrollState'
import { renderInlineText } from './utils/richText'

const CV_DOCUMENT: ViewableDocument = {
  title: PROFILE.cvTitle,
  subtitle: PROFILE.cvSubtitle,
  pages: PROFILE.cvPages,
  pdfUrl: PROFILE.cvUrl,
  maxWidthClass: 'max-w-4xl',
}

const NAV_LINKS: { id: SectionId; label: string; hideClass?: string }[] = [
  { id: 'about', label: 'About', hideClass: 'hidden md:inline-flex' },
  { id: 'work', label: 'Work', hideClass: 'inline-flex' },
  { id: 'trajectory', label: 'Trajectory', hideClass: 'inline-flex' },
  { id: 'connect', label: 'Connect', hideClass: 'hidden sm:inline-flex' },
]

export function App() {
  const [copied, setCopied] = useState(false)
  const [activeDoc, setActiveDoc] = useState<ViewableDocument | null>(null)
  const { progress, activeSection, scrolledPastHero } = useScrollState()

  const handleOpenPoster = (poster: PosterAsset) => {
    setActiveDoc({
      title: poster.title,
      subtitle: poster.venue,
      pages: [poster.imageUrl],
      pdfUrl: poster.pdfUrl,
      maxWidthClass: 'max-w-6xl',
    })
  }

  const handleOpenCv = () => setActiveDoc(CV_DOCUMENT)

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      window.location.href = `mailto:${PROFILE.email}`
    }
  }

  const featuredResearch = RESEARCH_AND_PROJECTS.filter((w) =>
    Boolean(w.figureId),
  )
  const additionalWork = RESEARCH_AND_PROJECTS.filter((w) => !w.figureId)
  const navTagParts = PROFILE.navTagline
    .replace(/^\s*\/\s*/, '')
    .split('·')
    .map((part) => part.trim())
    .filter(Boolean)
  const navTagAccents = ['#B85636', '#2B5B84', '#1B5E57']

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#FAF8F4] text-[#181A18]">
      {/* Fixed scroll-reactive electron-density & helical margin background */}
      <AmbientBackground />

      {/* Top Editorial Navigation */}
      <header
        className={`sticky top-0 z-40 border-b border-[#E5DFD3]/80 bg-[#FAF8F4]/88 backdrop-blur-md transition-shadow duration-300 ${
          scrolledPastHero ? 'shadow-[0_6px_24px_-18px_rgba(24,26,24,0.18)]' : ''
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 sm:px-6 py-4">
          <a
            href="#top"
            className="group inline-flex items-baseline gap-2.5 focus:outline-none"
          >
            <span className="font-serif text-[23px] sm:text-[26px] leading-none tracking-tight text-[#181A18] group-hover:text-[#1B5E57] transition-colors">
              {PROFILE.name}
            </span>
            <span className="hidden sm:inline-flex items-baseline gap-1.5 font-mono text-[11px] text-[#7D827A]">
              <span className="text-[#C2BBAE]">/</span>
              {navTagParts.map((part, idx) => (
                <span key={part} className="inline-flex items-baseline gap-1.5">
                  <span
                    className="nav-tag-item"
                    style={
                      {
                        '--tag-accent': navTagAccents[idx % navTagAccents.length],
                        animationDelay: `${idx * 2.4}s`,
                      } as CSSProperties
                    }
                  >
                    {part}
                  </span>
                  {idx < navTagParts.length - 1 && (
                    <span aria-hidden="true" className="text-[#C2BBAE]">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-4 sm:gap-7 text-sm text-[#525750]"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  className={`${link.hideClass ?? 'inline-flex'} relative items-center py-0.5 transition-colors ${
                    isActive
                      ? 'text-[#1B5E57] font-medium'
                      : 'hover:text-[#181A18]'
                  }`}
                >
                  <span>{link.label}</span>
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 left-0 right-0 h-[1.5px] rounded-full bg-[#1B5E57] origin-center transition-transform duration-300"
                    style={{ transform: isActive ? 'scaleX(1)' : 'scaleX(0)' }}
                  />
                </a>
              )
            })}
            <button
              type="button"
              onClick={handleOpenCv}
              className="inline-flex items-center gap-1 rounded-full border border-[#D7D0C2] bg-[#F3EFE7] px-3 py-1 font-mono text-xs text-[#181A18] hover:border-[#1B5E57] hover:bg-[#1B5E57] hover:text-[#FAF8F4] transition-colors cursor-pointer"
            >
              <span>CV</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </nav>
        </div>

        {/* Hairline scroll reading progress rule (GPU scaleX) */}
        <div
          aria-hidden="true"
          className="h-[1.5px] w-full bg-transparent overflow-hidden"
        >
          <div
            className="h-full w-full bg-[#1B5E57] origin-left"
            style={{
              transform: `scaleX(${progress})`,
              willChange: 'transform',
            }}
          />
        </div>
      </header>

      <main id="top" className="relative z-10 mx-auto max-w-5xl px-5 sm:px-6">
        {/* HERO SECTION */}
        <section className="pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Editorial Intro */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#E5DFD3] bg-[#F3EFE7]/80 px-3 py-1 text-[11px] font-mono text-[#525750]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1B5E57]" />
                <span>{PROFILE.status}</span>
                <span className="text-[#C5BEB0]">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#7D827A]" />
                  {PROFILE.location}
                </span>
              </div>

              <h1 className="font-serif text-[34px] sm:text-[48px] font-normal tracking-tight text-[#181A18] leading-[1.11]">
                {PROFILE.heroHeadline.prefix}
                <em className="italic hero-shimmer">
                  {PROFILE.heroHeadline.accentPrimary}
                </em>
                {PROFILE.heroHeadline.connector}
                <em className="italic hero-shimmer hero-shimmer-secondary">
                  {PROFILE.heroHeadline.accentSecondary}
                </em>
                {PROFILE.heroHeadline.suffix}
              </h1>

              <p className="text-[15.5px] sm:text-[16.5px] leading-relaxed text-[#464B45] max-w-xl">
                {PROFILE.intro}
              </p>

              {/* Quick Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#181A18] px-3.5 py-2.5 text-sm font-medium text-[#FAF8F4] hover:bg-[#1B5E57] transition-colors"
                >
                  <Mail className="h-4 w-4" />
                  <span>Get in touch</span>
                </a>
                <button
                  type="button"
                  onClick={handleOpenCv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-[#FFFFFF]/70 px-3.5 py-2.5 text-sm text-[#181A18] hover:border-[#1B5E57] hover:text-[#1B5E57] transition-colors cursor-pointer"
                >
                  <FileText className="h-4 w-4" />
                  <span>CV (PDF)</span>
                </button>
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Eric Guan on GitHub"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-transparent px-3 py-2.5 text-sm text-[#525750] hover:border-[#181A18] hover:text-[#181A18] transition-colors"
                >
                  <Github className="h-4 w-4" />
                  <span className="hidden sm:inline">GitHub</span>
                </a>
                <a
                  href={PROFILE.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Eric Guan on LinkedIn"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-transparent px-3 py-2.5 text-sm text-[#525750] hover:border-[#181A18] hover:text-[#181A18] transition-colors"
                >
                  <Linkedin className="h-4 w-4" />
                  <span className="hidden sm:inline">LinkedIn</span>
                </a>
              </div>
            </div>

            {/* Right Hero Research Thesis Diagram */}
            <div className="lg:col-span-5">
              <ClosedLoopDiagram />
            </div>
          </div>
        </section>

        {/* 01 / ABOUT */}
        <section id="about" className="scroll-mt-24">
          <DraftingRule />
          <div className="py-14 sm:py-20">
            <Reveal className="mb-8 flex items-baseline gap-3">
              <span className="font-mono text-xs text-[#1B5E57]">01</span>
              <h2 className="font-serif text-3xl font-normal tracking-tight text-[#181A18]">
                {ABOUT.heading}
              </h2>
            </Reveal>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
              {/* Compact sidebar details */}
              <Reveal className="lg:col-span-4 space-y-5 text-sm">
                <div className="space-y-1">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#7D827A]">
                    {ABOUT.currentlyLabel}
                  </div>
                  <p className="text-[#3F443E] leading-relaxed">
                    {renderInlineText(ABOUT.currently)}
                  </p>
                </div>

                <div className="space-y-1.5 font-mono text-xs">
                  <div className="text-[10px] uppercase tracking-wider text-[#7D827A]">
                    {ABOUT.interestsLabel}
                  </div>
                  {ABOUT.interests.map((interest) => (
                    <div key={interest} className="text-[#181A18]">
                      {interest}
                    </div>
                  ))}
                </div>
              </Reveal>

              {/* Grounded narrative bio */}
              <Reveal
                className="lg:col-span-8 space-y-4 text-[15.5px] leading-[1.75] text-[#3F443E]"
                delayMs={80}
              >
                {ABOUT.paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{renderInlineText(paragraph)}</p>
                ))}
              </Reveal>
            </div>
          </div>
        </section>

        {/* 02 / SELECTED WORK — Vertical Side-by-Side Showcases */}
        <section id="work" className="scroll-mt-24">
          <DraftingRule />
          <div className="py-16 sm:py-24">
            <Reveal className="mb-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-[#1B5E57]">02</span>
                <h2 className="font-serif text-3xl font-normal tracking-tight text-[#181A18]">
                  {SECTION_COPY.workHeading}
                </h2>
              </div>
              <p className="font-mono text-xs text-[#7D827A]">
                {SECTION_COPY.workSubtitle}
              </p>
            </Reveal>

            {/* 3 Major Science Projects: vertical stack, text & figure side-by-side */}
            <div className="divide-y divide-[#E5DFD3]">
              {featuredResearch.map((item, idx) => (
                <WorkShowcaseRow
                  key={item.id}
                  item={item}
                  index={idx}
                  onOpenPoster={handleOpenPoster}
                />
              ))}
            </div>

            {/* Additional Engineering & Robotics Projects (clean vertical list, no figures) */}
            <div className="mt-14 pt-10 border-t border-[#E5DFD3]">
              <Reveal className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#7D827A]">
                {SECTION_COPY.additionalWorkHeading}
              </Reveal>
              <div className="divide-y divide-[#E5DFD3]">
                {additionalWork.map((item, idx) => (
                  <CompactWorkRow
                    key={item.id}
                    item={item}
                    index={featuredResearch.length + idx}
                    onOpenPoster={handleOpenPoster}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 03 / TRAJECTORY */}
        <section id="trajectory" className="scroll-mt-24">
          <DraftingRule />
          <div className="py-16 sm:py-24">
            <Reveal className="mb-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-[#1B5E57]">03</span>
                <h2 className="font-serif text-3xl font-normal tracking-tight text-[#181A18]">
                  {SECTION_COPY.trajectoryHeading}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleOpenCv}
                className="inline-flex items-center gap-1 font-mono text-xs text-[#1B5E57] hover:text-[#134742] transition-colors cursor-pointer"
              >
                <span>View full CV (PDF)</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </Reveal>

            {/* Compact Editorial Timeline */}
            <Reveal>
              <TrajectoryList entries={TIMELINE} />
            </Reveal>

            {/* Honors + Toolkit Grid */}
            <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
              {/* Honors & Fellowships */}
              <Reveal className="lg:col-span-7">
                <h3 className="mb-4 font-mono text-xs uppercase tracking-wider text-[#7D827A]">
                  {SECTION_COPY.honorsHeading}
                </h3>
                <div className="space-y-4">
                  {HONORS.map((honor) => (
                    <div
                      key={honor.title}
                      className="flex items-baseline gap-4 text-sm"
                    >
                      <span className="w-16 shrink-0 font-mono text-xs text-[#7D827A]">
                        {honor.year}
                      </span>
                      <div>
                        <span className="font-medium text-[#181A18]">
                          {honor.title}
                        </span>
                        <span className="text-[#525750]"> — {honor.detail}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Reveal>

              {/* Toolkit & Languages */}
              <Reveal
                className="lg:col-span-5 rounded-xl border border-[#E5DFD3] bg-[#F6F3EC]/70 p-5 space-y-5"
                delayMs={90}
              >
                <div>
                  <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[#7D827A]">
                    {TOOLKIT.computationalLabel}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {TOOLKIT.computational.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-[#E5DFD3] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[11px] text-[#3F443E]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[#7D827A]">
                    {TOOLKIT.structuralAndLabLabel}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {TOOLKIT.structuralAndLab.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-[#E5DFD3] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[11px] text-[#3F443E]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#E5DFD3] pt-3.5">
                  <h3 className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-[#7D827A]">
                    {TOOLKIT.languagesLabel}
                  </h3>
                  <p className="text-xs text-[#525750]">
                    {TOOLKIT.languages.join(' · ')}
                  </p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 04 / CONNECT */}
        <section id="connect" className="scroll-mt-24">
          <DraftingRule />
          <div className="py-12 sm:py-16">
            <Reveal>
              <ConnectCard
                copied={copied}
                onCopyEmail={handleCopyEmail}
                onOpenCv={handleOpenCv}
              />
            </Reveal>
          </div>
        </section>
      </main>

      {/* Subtle Footer */}
      <footer className="relative z-10 border-t border-[#E5DFD3] py-8">
        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row items-center justify-between gap-2 px-6 font-mono text-[11px] text-[#7D827A]">
          <span>
            © {new Date().getFullYear()} {PROFILE.name} · {PROFILE.location}
          </span>
          <span>{SECTION_COPY.footerTechNote}</span>
        </div>
      </footer>

      {/* In-site Zoomable Poster & CV Lightbox */}
      <DocumentModal doc={activeDoc} onClose={() => setActiveDoc(null)} />
    </div>
  )
}

export default App
