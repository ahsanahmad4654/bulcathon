import { AnimatePresence, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Toaster } from 'sonner'
import { useGameClock } from '@/game/hooks'
import { useGame } from '@/game/store'
import { useSoundscape } from '@/game/useSoundscape'
import { Atmosphere } from '@/components/brand/Atmosphere'
import { BrowserWindow } from '@/components/browser/BrowserWindow'
import { EscapeScreen } from '@/components/screens/EndScreens'
import { IntroScreen } from '@/components/screens/IntroScreen'
import { SHUTDOWN_MS, Shutdown } from '@/components/screens/Shutdown'
import { TooltipProvider } from '@/components/ui/tooltip'

export default function App() {
  const status = useGame((s) => s.status)
  const runId = useGame((s) => s.runId)
  useGameClock()
  useSoundscape()
  useTabTitle()
  const escapeReady = useEscapeDelay(status === 'escaped', runId)
  const launching = useLaunchBeat()

  return (
    <TooltipProvider>
      <div className="relative h-dvh overflow-clip bg-void">
        {/* The fake browser fills the screen edge to edge. While the intro or the escape screen is up it is inert.
            At 00:00 the browser stays visible: its puzzles go inert, and the time-up panel takes the page. */}
        <main inert={status === 'intro' || status === 'escaped' || launching} className="relative h-full">
          <BrowserWindow />
        </main>

        <AnimatePresence>
          {(status === 'intro' || launching) && <IntroScreen key={`intro-${runId}`} />}
          {status === 'escaped' && !escapeReady && <Shutdown key={`shutdown-${runId}`} />}
          {status === 'escaped' && escapeReady && <EscapeScreen key={`escaped-${runId}`} />}
        </AnimatePresence>

        <Atmosphere />

        <Toaster
          theme="dark"
          position="bottom-center"
          toastOptions={{
            classNames: {
              toast: '!bg-void/95 !border-chrl !text-paper !rounded-none !font-sans !shadow-[0_14px_40px_rgba(0,0,0,0.6)]',
              title: '!font-semibold',
              description: '!text-ash',
            },
          }}
        />
      </div>
    </TooltipProvider>
  )
}

/**
 * Start pressed: the clock is already running, but the landing holds for a beat (0.9 s) while the title
 * glitches and the history "loads". Then the browser takes over.
 */
function useLaunchBeat(): boolean {
  const reduced = useReducedMotion()
  const [on, setOn] = useState(false)
  useEffect(() => {
    let id: number | undefined
    const unsub = useGame.subscribe((s, prev) => {
      if (prev.status === 'intro' && s.status === 'playing' && !reduced) {
        setOn(true)
        window.clearTimeout(id)
        id = window.setTimeout(() => setOn(false), 900)
      }
      if (s.status === 'intro') setOn(false)
    })
    return () => {
      unsub()
      window.clearTimeout(id)
    }
  }, [reduced])
  return on
}

/** After the kill code, the browser shuts itself down first. Then the escape screen. */
function useEscapeDelay(escaped: boolean, runId: number): boolean {
  const reduced = useReducedMotion()
  const [readyRun, setReadyRun] = useState<number | null>(null)
  useEffect(() => {
    if (!escaped) return
    const id = window.setTimeout(() => setReadyRun(runId), reduced ? 600 : SHUTDOWN_MS)
    return () => window.clearTimeout(id)
  }, [escaped, runId, reduced])
  return escaped && readyRun === runId
}

/** Atmosphere only: while the game sits in a background tab, the real tab title calls you back. */
function useTabTitle() {
  useEffect(() => {
    const original = document.title
    const onChange = () => {
      document.title = document.hidden ? 'you were here before.' : original
    }
    document.addEventListener('visibilitychange', onChange)
    return () => {
      document.removeEventListener('visibilitychange', onChange)
      document.title = original
    }
  }, [])
}
