import { motion, useAnimate, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef } from 'react'
import type { LevelId } from '@/game/content'
import { useShortcuts } from '@/game/hooks'
import { useGame } from '@/game/store'
import { Cobweb } from '@/components/brand/Atmosphere'
import { Level1History } from '@/components/levels/Level1History'
import { Level2Bookmarks } from '@/components/levels/Level2Bookmarks'
import { Level3TaskManager } from '@/components/levels/Level3TaskManager'
import { TimeoutPanel } from '@/components/screens/EndScreens'
import { Hud } from './Hud'
import { StatusBar } from './StatusBar'
import { TabStrip } from './TabStrip'
import { Toolbar } from './Toolbar'

export function BrowserWindow() {
  const addressRef = useRef<HTMLInputElement>(null)
  const activeTab = useGame((s) => s.activeTab)
  const glitch = useGame((s) => s.glitch)
  const runId = useGame((s) => s.runId)
  const status = useGame((s) => s.status)
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const reduced = useReducedMotion()
  const live = status === 'playing'
  // The finale: after the kill code the browser takes itself apart, piece by piece.
  const ending = status === 'escaped'
  const fall = (delay: number) => (reduced ? { duration: 0 } : { delay, duration: 0.35, ease: 'easeIn' as const })

  const focusAddress = useCallback(() => addressRef.current?.focus(), [])
  useShortcuts(focusAddress)

  // One glitch: a short flicker, under 200 ms. Nothing flashes, nothing jumps.
  useEffect(() => {
    if (glitch === 0 || !scope.current || reduced) return
    void animate(scope.current, { opacity: [1, 0.55, 1, 0.85, 1], x: [0, -3, 2, 0, 0] }, { duration: 0.18, ease: 'linear' })
  }, [glitch, animate, scope, reduced])

  useEffect(() => {
    scope.current?.scrollTo({ top: 0 })
  }, [activeTab, scope])

  return (
    <div className="haunt-screen relative flex h-full w-full flex-col overflow-clip bg-void">
      <Cobweb corner="tl" size={150} className="z-[3] !text-paper/[0.13] max-sm:hidden" />
      <Cobweb corner="tr" size={120} className="z-[3] !text-paper/[0.13] max-sm:hidden" />
      {/* After 00:00 every puzzle action is switched off: the chrome and the levels go inert. */}
      <div inert={!live} className="relative z-20 flex-none border-b border-chrl bg-chrome">
        <TabStrip />
        <motion.div animate={ending ? { opacity: 0, y: -10 } : { opacity: 1, y: 0 }} transition={fall(0.75)}>
          <Toolbar ref={addressRef} />
        </motion.div>
      </div>
      <motion.div className="relative z-10" animate={ending ? { opacity: 0, y: -10 } : { opacity: 1, y: 0 }} transition={fall(0.45)}>
        <Hud />
      </motion.div>

      <motion.div
        ref={scope}
        animate={ending ? { opacity: 0, y: 14 } : { opacity: 1, y: 0 }}
        transition={fall(0.1)}
        className="relative z-[2] min-h-0 flex-1 overflow-y-auto scrollbar-thin"
      >
        {/* runId as key: Restart remounts every level, wiping all local puzzle state. */}
        <div inert={!live} hidden={status === 'timeout'}>
          <LevelPanels key={runId} />
        </div>
        {status === 'timeout' && <TimeoutPanel />}
      </motion.div>

      <StatusBar />
    </div>
  )
}

/** All unlocked levels stay mounted (hidden when not on screen) so switching tabs never loses puzzle state. */
function LevelPanels() {
  const activeTab = useGame((s) => s.activeTab)
  const unlocked = useGame((s) => s.unlocked)
  const solved = useGame((s) => s.solved)

  return (
    <>
      {([1, 2, 3] as const).map((level) => {
        const active = activeTab === level
        // Level unlock: the newest open level slides in (400 ms). Other page changes: 200 ms fade, rising 8 px.
        const first = level === unlocked && !solved[level as LevelId] && level > 1
        return (
          <div key={level} role="tabpanel" id={`panel-${level}`} aria-labelledby={`tab-${level}`} hidden={!active}>
            {level <= unlocked && (
              <motion.div
                initial={false}
                animate={active ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: first ? 40 : 0, y: first ? 0 : 8 }}
                transition={{ duration: first ? 0.4 : 0.2, ease: 'easeOut' }}
              >
                {level === 1 ? <Level1History /> : level === 2 ? <Level2Bookmarks /> : <Level3TaskManager />}
              </motion.div>
            )}
          </div>
        )
      })}
    </>
  )
}
