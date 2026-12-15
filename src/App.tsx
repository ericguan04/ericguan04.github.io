import { useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Copy,
  FileText,
  Github,
  Linkedin,
  Mail,
  MapPin,
} from 'lucide-react'
import {
  HONORS,
  PROFILE,
  RESEARCH_AND_PROJECTS,
  TIMELINE,
  TOOLKIT,
} from './data/profile'
import { ProteinEnsembleCanvas } from './components/ProteinEnsembleCanvas'
import { LiquidHandlerCanvas } from './components/LiquidHandlerCanvas'
import { ClosedLoopDiagram } from './components/ClosedLoopDiagram'
import { WorkCard } from './components/WorkCard'

export function App() {
  const [copied, setCopied] = useState(false)

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      window.location.href = `mailto:${PROFILE.email}`
    }
  }

  const featuredWork = RESEARCH_AND_PROJECTS.filter((w) => w.featured)
  const additionalWork = RESEARCH_AND_PROJECTS.filter((w) => !w.featured)

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF8F4] text-[#181A18]">
      {/* Top Editorial Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E5DFD3]/80 bg-[#FAF8F4]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 sm:px-6 py-4">
          <a
            href="#top"
            className="group inline-flex items-baseline gap-2.5 focus:outline-none"
          >
            <span className="font-serif text-xl tracking-tight text-[#181A18] group-hover:text-[#1B5E57] transition-colors">
              {PROFILE.name}
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-[#7D827A]">
              / structural bio · ai · automation
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-4 sm:gap-7 text-sm text-[#525750]"
          >
            <a
              href="#perspective"
              className="hidden md:inline hover:text-[#181A18] transition-colors"
            >
              Perspective
            </a>
            <a
              href="#work"
              className="hover:text-[#181A18] transition-colors"
            >
              Work
            </a>
            <a
              href="#trajectory"
              className="hover:text-[#181A18] transition-colors"
            >
              Trajectory
            </a>
            <a
              href="#connect"
              className="hidden sm:inline hover:text-[#181A18] transition-colors"
            >
              Connect
            </a>
            <a
              href={PROFILE.cvUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#D7D0C2] bg-[#F3EFE7] px-3 py-1 font-mono text-xs text-[#181A18] hover:border-[#1B5E57] hover:bg-[#1B5E57] hover:text-[#FAF8F4] transition-colors"
            >
              <span>CV</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </nav>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-5xl px-5 sm:px-6">
        {/* HERO SECTION */}
        <section className="pt-10 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Editorial Intro */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#E5DFD3] bg-[#F3EFE7]/80 px-3 py-1 text-[11px] font-mono text-[#525750]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1B5E57]" />
                <span>{PROFILE.status}</span>
                <span className="text-[#C5BEB0]">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#7D827A]" />
                  {PROFILE.location}
                </span>
              </div>

              <h1 className="font-serif text-[34px] sm:text-[46px] font-normal tracking-tight text-[#181A18] leading-[1.12]">
                Closing the loop between{' '}
                <em className="italic text-[#1B5E57]">generative protein modeling</em>{' '}
                and robotic experimentation.
              </h1>

              <p className="text-[15.5px] sm:text-[16px] leading-relaxed text-[#464B45] max-w-xl">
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
                <a
                  href={PROFILE.cvUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-[#FFFFFF]/70 px-3.5 py-2.5 text-sm text-[#181A18] hover:border-[#1B5E57] hover:text-[#1B5E57] transition-colors"
                >
                  <FileText className="h-4 w-4" />
                  <span>CV (PDF)</span>
                </a>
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

            {/* Right Signature Interactive Figure Plate */}
            <div className="lg:col-span-6">
              <ProteinEnsembleCanvas />
            </div>
          </div>
        </section>

        {/* 01 / PERSPECTIVE */}
        <section
          id="perspective"
          className="scroll-mt-24 border-t border-[#E5DFD3] py-16 sm:py-24"
        >
          <div className="mb-10 flex items-baseline gap-3">
            <span className="font-mono text-xs text-[#1B5E57]">01</span>
            <h2 className="font-serif text-3xl font-normal tracking-tight text-[#181A18]">
              Perspective
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Pull-quote + Closed-Loop Diagram */}
            <div className="lg:col-span-5 space-y-6">
              <blockquote className="border-l-2 border-[#1B5E57] pl-5 font-serif text-xl sm:text-[22px] italic leading-relaxed text-[#222522]">
                &ldquo;Computational algorithms won&rsquo;t overcome their current
                limitations in isolation—they need continuous experimental guidance
                and calibration.&rdquo;
              </blockquote>

              <ClosedLoopDiagram />
            </div>

            {/* Human-voiced intellectual arc */}
            <div className="lg:col-span-7 space-y-5 text-[15.5px] leading-[1.75] text-[#3F443E]">
              <p>
                My path into structural biology didn&rsquo;t start in a wet lab—it
                started in computer science and robotics. As an undergraduate at{' '}
                <span className="text-[#181A18] font-medium">
                  Macaulay Honors at Hunter College
                </span>
                , I focused on machine learning and autonomous robot navigation,
                building predictive systems to help robots reason through complex
                social environments.
              </p>

              <p>
                The turning point came in the winter of 2025 at MIT&rsquo;s{' '}
                <span className="text-[#181A18] font-medium">
                  Quantitative Methods Workshop
                </span>
                , where a talk on deep learning for protein structure prediction—and a
                lab tour featuring a liquid-handling robot—made everything click. From
                diffusion architectures to robotic automation, I saw how directly my
                computational and engineering background could accelerate biological
                discovery.
              </p>

              <p>
                Since then, I&rsquo;ve worked across both halves of modern protein
                design: automating high-throughput protein purification on liquid
                handlers in{' '}
                <span className="text-[#181A18] font-medium">
                  Sergey Ovchinnikov&rsquo;s lab at MIT
                </span>
                , and studying conformational flexibility and cryo-to-room-temperature
                ensembles in{' '}
                <span className="text-[#181A18] font-medium">
                  Daniel Keedy&rsquo;s lab at the CUNY ASRC
                </span>
                . Long term, I want to lead an interdisciplinary research group that
                treats biomolecular discovery as a closed, bidirectional loop between
                generative modeling and automated experimentation.
              </p>

              <div className="pt-2 flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-[#7D827A]">
                <span>Interests:</span>
                <span className="text-[#181A18]">Conformational Dynamics</span>
                <span className="text-[#181A18]">De Novo Protein Design</span>
                <span className="text-[#181A18]">Robotic Lab Automation</span>
                <span className="text-[#181A18]">Open-Source Science</span>
              </div>
            </div>
          </div>
        </section>

        {/* 02 / SELECTED WORK */}
        <section
          id="work"
          className="scroll-mt-24 border-t border-[#E5DFD3] py-16 sm:py-24"
        >
          <div className="mb-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs text-[#1B5E57]">02</span>
              <h2 className="font-serif text-3xl font-normal tracking-tight text-[#181A18]">
                Selected Work
              </h2>
            </div>
            <p className="font-mono text-xs text-[#7D827A]">
              Research pipelines, lab automation &amp; open tools
            </p>
          </div>

          {/* Interactive Fig. 02: Lab Automation Deck */}
          <div className="mb-8">
            <LiquidHandlerCanvas />
          </div>

          {/* Featured Computational Structural Bio & Automation Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {featuredWork.map((item, idx) => (
              <WorkCard key={item.id} item={item} index={idx} />
            ))}
          </div>

          {/* Selected Engineering, Robotics & Civic Data Row */}
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {additionalWork.map((item, idx) => (
              <WorkCard
                key={item.id}
                item={item}
                index={featuredWork.length + idx}
              />
            ))}
          </div>
        </section>

        {/* 03 / TRAJECTORY */}
        <section
          id="trajectory"
          className="scroll-mt-24 border-t border-[#E5DFD3] py-16 sm:py-24"
        >
          <div className="mb-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs text-[#1B5E57]">03</span>
              <h2 className="font-serif text-3xl font-normal tracking-tight text-[#181A18]">
                Trajectory &amp; Recognition
              </h2>
            </div>
            <a
              href={PROFILE.cvUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-xs text-[#1B5E57] hover:text-[#134742] transition-colors"
            >
              <span>Download full CV (PDF)</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* Compact Editorial Timeline */}
          <div className="divide-y divide-[#E5DFD3] border-y border-[#E5DFD3]">
            {TIMELINE.map((entry) => (
              <div
                key={`${entry.period}-${entry.org}`}
                className="grid grid-cols-1 gap-1.5 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-4 hover:bg-[#F3EFE7]/55 transition-colors px-2 -mx-2 rounded-md"
              >
                <div className="sm:col-span-3 font-mono text-xs text-[#7D827A]">
                  {entry.period}
                </div>
                <div className="sm:col-span-5">
                  <div className="font-medium text-[15px] text-[#181A18]">
                    {entry.role}
                  </div>
                  <div className="text-sm text-[#1B5E57]">{entry.org}</div>
                </div>
                <div className="sm:col-span-4 text-sm leading-relaxed text-[#525750]">
                  {entry.note}
                </div>
              </div>
            ))}
          </div>

          {/* Honors + Toolkit Grid */}
          <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Honors & Fellowships */}
            <div className="lg:col-span-7">
              <h3 className="mb-4 font-mono text-xs uppercase tracking-wider text-[#7D827A]">
                Fellowships &amp; Honors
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
            </div>

            {/* Toolkit & Languages */}
            <div className="lg:col-span-5 rounded-xl border border-[#E5DFD3] bg-[#F6F3EC]/70 p-5 space-y-5">
              <div>
                <h3 className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[#7D827A]">
                  Computation &amp; ML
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
                  Structural Biology &amp; Wet Lab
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
                  Languages
                </h3>
                <p className="text-xs text-[#525750]">
                  {TOOLKIT.languages.join(' · ')}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 04 / CONNECT */}
        <section
          id="connect"
          className="scroll-mt-24 border-t border-[#E5DFD3] py-16 sm:py-24"
        >
          <div className="rounded-2xl border border-[#E5DFD3] bg-[#F3EFE7]/75 p-8 sm:p-12">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7 space-y-3">
                <div className="font-mono text-xs text-[#1B5E57]">
                  04 · CONNECT
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#181A18]">
                  Always glad to talk protein dynamics, lab robots, or new ideas.
                </h2>
                <p className="text-[15px] leading-relaxed text-[#525750] max-w-lg">
                  Whether you&rsquo;re working on computational structural biology,
                  open-source lab automation, or simply want to say hello—feel free to
                  reach out directly.
                </p>
              </div>

              <div className="lg:col-span-5 flex flex-col items-start lg:items-end gap-3">
                <div className="inline-flex items-center gap-2 rounded-lg border border-[#DCD5C7] bg-[#FAF8F4] px-3.5 py-2.5">
                  <a
                    href={`mailto:${PROFILE.email}`}
                    className="font-mono text-sm text-[#181A18] hover:text-[#1B5E57] transition-colors"
                  >
                    {PROFILE.email}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label="Copy email address"
                    className="ml-1 inline-flex items-center gap-1 rounded border border-[#E5DFD3] bg-[#F3EFE7] px-2 py-1 font-mono text-[11px] text-[#525750] hover:border-[#1B5E57] hover:text-[#1B5E57] transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-[#1B5E57]" />
                        <span className="text-[#1B5E57]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-[#525750]">
                  <a
                    href={PROFILE.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#1B5E57] transition-colors"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={PROFILE.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#1B5E57] transition-colors"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={PROFILE.cvUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#1B5E57] transition-colors"
                  >
                    <span>CV (PDF)</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Subtle Footer */}
      <footer className="border-t border-[#E5DFD3] py-8">
        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row items-center justify-between gap-2 px-6 font-mono text-[11px] text-[#7D827A]">
          <span>© {new Date().getFullYear()} Eric Guan · New York, NY</span>
          <span>Built with React, TypeScript &amp; Tailwind CSS</span>
        </div>
      </footer>
    </div>
  )
}

export default App
