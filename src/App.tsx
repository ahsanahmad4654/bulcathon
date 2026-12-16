import { AnimatePresence } from 'motion/react'
import { Toaster } from 'sonner'
import { useGameClock } from '@/game/hooks'
import { useGame } from '@/game/store'
import { BrowserWindow } from '@/components/browser/BrowserWindow'
import { EscapeScreen } from '@/components/screens/EndScreens'
import { IntroScreen } from '@/components/screens/IntroScreen'
import { TooltipProvider } from '@/components/ui/tooltip'

export default function App() {
  const status = useGame((s) => s.status)
  const runId = useGame((s) => s.runId)
  useGameClock()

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
          {status === 'escaped' && <EscapeScreen key={`escaped-${runId}`} />}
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
