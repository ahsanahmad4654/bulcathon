import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { LinkMark } from '@/components/brand/Mark'

/** How long the browser takes to shut itself down before the escape screen. */
export const SHUTDOWN_MS = 3400

/**
 * The finale. The browser behind this layer closes its own tabs and lets its chrome fall away
 * (see BrowserWindow and TabStrip). Then the dark settles, only the mark is left,
 * and the lime dot (you, still inside) slips out through the gap.
 */
export function Shutdown() {
  const reduced = useReducedMotion()
  const [cut, setCut] = useState(false)

  useEffect(() => {
    const id = window.setTimeout(() => setCut(true), reduced ? 0 : 1900)
    return () => window.clearTimeout(id)
  }, [reduced])

  return (
    <motion.div
      role="status"
      aria-label="Process ended. The browser is shutting down."
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      transition={{ delay: reduced ? 0 : 1.1, duration: reduced ? 0 : 0.5 }}
      className="fixed inset-0 z-40 grid place-items-center bg-void p-6 text-center"
    >
      <div>
        <LinkMark severed={cut} className="mx-auto h-28 text-paper sm:h-36" />
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduced ? 0 : 1.6, duration: 0.3 }}
          className="mt-8 font-mono text-xl text-paper sm:text-2xl"
        >
          process ended. link severed.
        </motion.p>
      </div>
    </motion.div>
  )
}
