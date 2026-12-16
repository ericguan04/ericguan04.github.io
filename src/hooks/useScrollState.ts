import { useEffect, useState } from 'react'

export type SectionId = 'top' | 'about' | 'work' | 'trajectory' | 'connect'

const TRACKED_SECTIONS: SectionId[] = [
  'about',
  'work',
  'trajectory',
  'connect',
]

export function useScrollState() {
  const [progress, setProgress] = useState(0)
  const [activeSection, setActiveSection] = useState<SectionId>('top')
  const [scrolledPastHero, setScrolledPastHero] = useState(false)

  useEffect(() => {
    let rafId = 0

    const update = () => {
      rafId = 0
      const scrollY = window.scrollY
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0
      setProgress(ratio)
      setScrolledPastHero(scrollY > 140)

      // Determine active section based on upper-third viewport line
      const triggerY = scrollY + window.innerHeight * 0.32
      let current: SectionId = 'top'
      for (const id of TRACKED_SECTIONS) {
        const el = document.getElementById(id)
        if (el && el.offsetTop <= triggerY) {
          current = id
        }
      }
      // If scrolled near the very bottom, activate 'connect'
      if (docHeight - scrollY < 80) {
        current = 'connect'
      }
      setActiveSection(current)
    }

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update)
      }
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return { progress, activeSection, scrolledPastHero }
}
