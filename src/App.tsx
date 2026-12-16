import { AnimatePresence } from 'motion/react'
import { Toaster } from 'sonner'
import { useGameClock } from '@/game/hooks'
import { useGame } from '@/game/store'
import { BrowserWindow } from '@/components/browser/BrowserWindow'
import { EscapeScreen, TimeoutScreen } from '@/components/screens/EndScreens'
import { IntroScreen } from '@/components/screens/IntroScreen'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useIsFullscreen } from '@/lib/fullscreen'
import { cn } from '@/lib/utils'

export default function App() {
  const status = useGame((s) => s.status)
  const runId = useGame((s) => s.runId)
  const isFullscreen = useIsFullscreen()
  useGameClock()

  return (
    <TooltipProvider>
      <div className="backdrop-aurora relative h-dvh overflow-hidden">
        <div className="backdrop-grid pointer-events-none absolute inset-0" aria-hidden />
        {/* While an overlay is up, the browser underneath is inert: no puzzle action is reachable. */}
        {/* In full screen the fake browser fills the screen edge to edge, as if it really took over. */}
        <main
          inert={status !== 'playing'}
          data-fullscreen={isFullscreen || undefined}
          className={cn('group/app relative h-full', !isFullscreen && 'sm:p-4 lg:p-6')}
        >
          <BrowserWindow />
        </main>

        <AnimatePresence mode="wait">
          {status === 'intro' && <IntroScreen key={`intro-${runId}`} />}
          {status === 'timeout' && <TimeoutScreen key="timeout" />}
          {status === 'escaped' && <EscapeScreen key="escaped" />}
        </AnimatePresence>

        <Toaster
          theme="dark"
          position="top-center"
          toastOptions={{
            classNames: {
              toast: '!bg-raised !border-line-strong !text-ink !rounded-xl',
              description: '!text-mute',
            },
          }}
        />
      </div>
    </TooltipProvider>
  )
}
