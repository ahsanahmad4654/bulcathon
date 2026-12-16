import { motion, useAnimate, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef } from 'react'
import { useShortcuts } from '@/game/hooks'
import { useGame } from '@/game/store'
import { Level1History } from '@/components/levels/Level1History'
import { Level2Consent } from '@/components/levels/Level2Consent'
import { Level3Exit } from '@/components/levels/Level3Exit'
import { Hud } from './Hud'
import { StatusBar } from './StatusBar'
import { TabStrip } from './TabStrip'
import { Toolbar } from './Toolbar'

export function BrowserWindow() {
  const addressRef = useRef<HTMLInputElement>(null)
  const activeTab = useGame((s) => s.activeTab)
  const unlocked = useGame((s) => s.unlocked)
  const glitch = useGame((s) => s.glitch)
  const runId = useGame((s) => s.runId)
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const reduced = useReducedMotion()

  const focusAddress = useCallback(() => addressRef.current?.focus(), [])
  useShortcuts(focusAddress)

  // Glitch the viewport whenever LOOP "redirects" you (wrong answers, back/home, closing tabs).
  useEffect(() => {
    if (glitch === 0 || !scope.current || reduced) return
    void animate(
      scope.current,
      {
        x: [0, -5, 6, -3, 2, 0],
        filter: ['none', 'hue-rotate(70deg) saturate(2)', 'none', 'hue-rotate(-50deg)', 'none', 'none'],
      },
      { duration: 0.42, ease: 'linear' },
    )
  }, [glitch, animate, scope, reduced])

  useEffect(() => {
    scope.current?.scrollTo({ top: 0 })
  }, [activeTab, scope])

  return (
    <div className="relative mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden border-line bg-chrome shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9),0_0_0_1px_rgb(255_255_255/0.03)] sm:rounded-2xl sm:border group-data-[fullscreen]/app:max-w-none group-data-[fullscreen]/app:rounded-none group-data-[fullscreen]/app:border-0">
      <TabStrip />
      <Toolbar ref={addressRef} />
      <Hud />

      <div ref={scope} className="scanlines relative min-h-0 flex-1 overflow-y-auto scrollbar-thin bg-gradient-to-b from-abyss to-void">
        {/* runId as key: Restart remounts every level, wiping all local puzzle state. */}
        <div key={runId}>
          {([1, 2, 3] as const).map((level) => (
            <div key={level} role="tabpanel" id={`panel-${level}`} aria-labelledby={`tab-${level}`} hidden={activeTab !== level}>
              {level <= unlocked && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={activeTab === level ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                >
                  {level === 1 ? <Level1History /> : level === 2 ? <Level2Consent /> : <Level3Exit focusAddress={focusAddress} />}
                </motion.div>
              )}
            </div>
          ))}
        </div>
      </div>

      <StatusBar />
    </div>
  )
}
