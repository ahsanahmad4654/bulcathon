import { useEffect, useState } from 'react'
import { useGame } from './store'

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A burst of static with no sound and no shake: for decoration (title glitches, screen changes). */
export function flickStatic() {
  window.dispatchEvent(new Event('deadlink:static'))
}

/** Short random title glitch: returns true for ~190 ms every 4–11 s. */
export function useTitleGlitch(extra = 0): boolean {
  const [on, setOn] = useState(false)
  const theme = useGame((s) => s.theme)
  useEffect(() => {
    if (reducedMotion() || theme === 'snow') return
    let t: number
    const loop = () => {
      t = window.setTimeout(
        () => {
          setOn(true)
          if (Math.random() < 0.45) flickStatic()
          t = window.setTimeout(() => {
            setOn(false)
            loop()
          }, 190)
        },
        4200 + Math.random() * 6500,
      )
    }
    loop()
    return () => window.clearTimeout(t)
  }, [theme])
  return on || extra > 0
}
