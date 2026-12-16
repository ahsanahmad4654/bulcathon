import { useEffect } from 'react'
import { ambience, type Mood } from './ambience'
import { remainingMs } from './rules'
import { useGame } from './store'

const moodFor = (status: ReturnType<typeof useGame.getState>['status']): Mood =>
  status === 'intro' ? 'lobby' : status === 'playing' ? 'hunt' : status

/**
 * Drives the background soundscape from game state. Sound starts on the player's first click, tap or key press,
 * because browsers block audio until then. After that it follows the game: lobby, hunt, escaped, timeout.
 */
export function useSoundscape() {
  // Arm on the first gesture anywhere (the Start button counts).
  useEffect(() => {
    const arm = () => {
      ambience.arm(moodFor(useGame.getState().status))
      if (ambience.armed) {
        window.removeEventListener('pointerdown', arm, true)
        window.removeEventListener('keydown', arm, true)
      }
    }
    window.addEventListener('pointerdown', arm, true)
    window.addEventListener('keydown', arm, true)
    return () => {
      window.removeEventListener('pointerdown', arm, true)
      window.removeEventListener('keydown', arm, true)
    }
  }, [])

  // Mood follows the game status; tension follows the clock and the level.
  useEffect(() => {
    const feed = () => {
      const s = useGame.getState()
      ambience.setMood(moodFor(s.status))
      if (s.status === 'playing') ambience.update(remainingMs(s.deadline, Date.now()), s.unlocked)
    }
    feed()
    const unsub = useGame.subscribe((s, prev) => {
      if (s.status !== prev.status) feed()
      if (s.status !== 'playing') return
      const wrong = s.wrong[1] + s.wrong[2] + s.wrong[3]
      const prevWrong = prev.wrong[1] + prev.wrong[2] + prev.wrong[3]
      if (wrong > prevWrong) ambience.react('wrong')
      if (s.unlocked > prev.unlocked) ambience.react('unlock')
    })
    const id = window.setInterval(feed, 1000)
    return () => {
      unsub()
      window.clearInterval(id)
    }
  }, [])

  // Midnight theme: horror off.
  useEffect(() => {
    ambience.setCalm(useGame.getState().theme === 'snow')
    return useGame.subscribe((s, prev) => {
      if (s.theme !== prev.theme) ambience.setCalm(s.theme === 'snow')
    })
  }, [])

  // Fade out in a background tab.
  useEffect(() => {
    const onChange = () => ambience.setHidden(document.hidden)
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
}
