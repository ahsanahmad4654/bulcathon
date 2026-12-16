import { AnimatePresence, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Toaster } from 'sonner'
import { useGameClock } from '@/game/hooks'
import { useGame } from '@/game/store'
import { useSoundscape } from '@/game/useSoundscape'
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

  return (
    <TooltipProvider>
      <div className="relative h-dvh overflow-hidden bg-void">
        {/* The fake browser fills the screen edge to edge. While the intro or the escape screen is up it is inert.
            At 00:00 the browser stays visible: its puzzles go inert, and the time-up panel takes the page. */}
        <main inert={status === 'intro' || status === 'escaped'} className="relative h-full">
          <BrowserWindow />
        </main>

        <AnimatePresence>
          {status === 'intro' && <IntroScreen key={`intro-${runId}`} />}
          {status === 'escaped' && !escapeReady && <Shutdown key={`shutdown-${runId}`} />}
          {status === 'escaped' && escapeReady && <EscapeScreen key={`escaped-${runId}`} />}
        </AnimatePresence>

        <Toaster
          theme="dark"
          position="top-center"
          toastOptions={{
            classNames: {
              toast: '!bg-night !border-line-strong !text-paper !rounded-none !font-sans',
              description: '!text-ash',
            },
          }}
        />
      </div>
    </TooltipProvider>
  )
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
