import { useEffect } from 'react'
import Lenis from 'lenis'

// Silky Framer / Apple deceleration curve
export const SILK_EASE = [0.22, 1, 0.36, 1]

export const SILK_TRANSITION = {
  duration: 0.72,
  ease: SILK_EASE,
}

export const SILK_SPRING = {
  type: 'spring',
  stiffness: 170,
  damping: 26,
  mass: 0.9,
}

export const SCROLL_SPRING = {
  stiffness: 85,
  damping: 24,
  mass: 0.4,
}

export const silkReveal = {
  hidden: { opacity: 0, y: 28, scale: 0.975 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.75,
      ease: SILK_EASE,
      delay,
    },
  }),
}

export const silkList = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.07,
    },
  },
}

export const silkItem = {
  hidden: { opacity: 0, y: 18, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.55, ease: SILK_EASE },
  },
}

/**
 * Enables buttery momentum scrolling across the page with Lenis.
 */
export function useSmoothScroll() {
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.2,
    })

    let rafId = 0
    function raf(time) {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
    }
  }, [])
}
