import { Collapsible } from 'radix-ui'
import { motion } from 'motion/react'
import { ChevronDown, Cookie as CookieIcon, Play, ShieldCheck, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { COOKIES, FRAGMENT_BETA, type Cookie } from '@/game/content'
import { useGame } from '@/game/store'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { LevelFrame, RewardCard } from './LevelFrame'

const allOn = () => Object.fromEntries(COOKIES.map((c) => [c.id, true])) as Record<string, boolean>

export function Level2Consent() {
  const solved = useGame((s) => s.solved[2])
  const status = useGame((s) => s.status)
  const submitCookies = useGame((s) => s.submitCookies)
  const say = useGame((s) => s.say)
  const glitchNow = useGame((s) => s.glitchNow)
  const setTab = useGame((s) => s.setTab)
  const [enabled, setEnabled] = useState(allOn)
  const [feedback, setFeedback] = useState<{ id: number; text: string } | null>(null)
  const locked = solved || status !== 'playing'

  const save = () => {
    const result = submitCookies(enabled)
    if (!result) return
    setFeedback(result.ok ? null : { id: Date.now(), text: result.message })
  }

  const acceptAll = () => {
    setEnabled(allOn())
    glitchNow()
    say('LOOP: Thank you for your data! Every cookie is back on. You are welcome.')
    setFeedback({ id: Date.now(), text: 'Accept all switched every cookie back on, trackers included.' })
  }

  const rejectAll = () => {
    say('LOOP: Reject all? Then sid goes too, and this tab dies. Your choice…')
    toast.warning('Reject all is a trap', {
      description: 'It would delete the essential cookies too, and the tab would crash. Choose one by one.',
    })
  }

  return (
    <LevelFrame
      level={2}
      title="We value your privacy*"
      story={
        <>
          The consent banner never goes away. LOOP pre-ticked everything. Switch <strong className="text-ink">off</strong>{' '}
          every cookie that tracks you, and keep the essential ones <strong className="text-ink">on</strong>, or the tab
          crashes. <span className="text-faint">*we do not.</span>
        </>
      }
    >
      {/* The "page" behind the banner: an endless feed */}
      <div className="relative overflow-hidden rounded-2xl border border-line">
        <FakeFeed />
        <div className="relative z-10 m-2 rounded-2xl border border-line-strong bg-chrome/95 shadow-2xl shadow-black/60 backdrop-blur-md sm:m-6">
          <div className="flex items-start gap-3 border-b border-line p-4 sm:p-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber/15 text-amber" aria-hidden>
              <CookieIcon className="size-5" />
            </span>
            <div>
              <h2 className="font-semibold">Cookie preferences</h2>
              <p className="text-sm text-mute">
                Names can be misleading. Open <span className="text-ink">Details</span> to see where each cookie really
                comes from.
              </p>
            </div>
          </div>

          <ul className="divide-y divide-line">
            {COOKIES.map((c) => (
              <CookieRow
                key={c.id}
                cookie={c}
                on={enabled[c.id]}
                disabled={locked}
                solved={solved}
                onChange={(v) => setEnabled((e) => ({ ...e, [c.id]: v }))}
              />
            ))}
          </ul>

          {!solved && (
            <div className="flex flex-col gap-3 border-t border-line p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={rejectAll} disabled={locked}>
                  Reject all
                </Button>
                <Button variant="secondary" size="sm" onClick={acceptAll} disabled={locked}>
                  Accept all
                </Button>
              </div>
              <Button onClick={save} disabled={locked} className="sm:ml-auto">
                <ShieldCheck /> Save preferences
              </Button>
            </div>
          )}
        </div>
      </div>

      <div aria-live="polite" className="mt-3 min-h-6 text-sm">
        {feedback && !solved && (
          <motion.p
            key={feedback.id}
            animate={{ x: [0, -6, 6, -4, 4, 0] }}
            transition={{ duration: 0.4 }}
            className="flex items-start gap-2 text-rose"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {feedback.text}
          </motion.p>
        )}
      </div>

      {solved && (
        <RewardCard
          symbol="β"
          label={FRAGMENT_BETA.label}
          caption="With the trackers gone, the exit_token cookie finally showed its value. It looks encrypted."
          next="Open the Exit tab"
          onNext={() => setTab(3)}
        />
      )}
    </LevelFrame>
  )
}

function CookieRow({
  cookie,
  on,
  disabled,
  solved,
  onChange,
}: {
  cookie: Cookie
  on: boolean
  disabled: boolean
  solved: boolean
  onChange: (v: boolean) => void
}) {
  const revealClue = useGame((s) => s.revealClue)
  const isToken = cookie.id === 'exit_token'

  return (
    <li>
      <Collapsible.Root
        onOpenChange={(open) => open && revealClue('cookie-details', 'Inspected cookie details: real domains')}
      >
        <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 font-mono text-sm font-semibold">
              {cookie.name}
              {solved && cookie.tracker && (
                <span className="rounded bg-rose/15 px-1.5 py-0.5 font-sans text-[10px] font-bold tracking-wider text-rose">
                  TRACKER · BLOCKED
                </span>
              )}
            </p>
            <p className="truncate text-xs text-mute">{cookie.purpose}</p>
          </div>
          <Collapsible.Trigger asChild>
            <button className="group flex h-9 items-center gap-1 rounded-lg px-2 text-xs text-mute hover:bg-raised hover:text-ink">
              Details
              <ChevronDown className="size-3.5 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
            </button>
          </Collapsible.Trigger>
          <div className="flex w-[4.5rem] items-center justify-end gap-2">
            <span className={cn('w-6 text-right font-mono text-[10px] font-bold', on ? 'text-mint' : 'text-faint')} aria-hidden>
              {on ? 'ON' : 'OFF'}
            </span>
            <Switch
              checked={on}
              onCheckedChange={onChange}
              disabled={disabled}
              aria-label={`${cookie.name} cookie, ${on ? 'on' : 'off'}`}
            />
          </div>
        </div>
        <Collapsible.Content className="overflow-hidden data-[state=open]:animate-pop">
          <dl className="mx-4 mb-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl border border-line bg-void/60 px-3 py-2.5 font-mono text-xs sm:mx-5">
            <dt className="text-faint">Domain</dt>
            <dd className="text-ink">{cookie.domain}</dd>
            <dt className="text-faint">Expires</dt>
            <dd className="text-ink">{cookie.expires}</dd>
            <dt className="text-faint">Value</dt>
            <dd className={isToken ? 'text-violet' : 'text-mute'}>
              {isToken ? (solved ? <Scramble text={FRAGMENT_BETA.label} /> : '••••••• (hidden while trackers are on)') : '[ok]'}
            </dd>
          </dl>
        </Collapsible.Content>
      </Collapsible.Root>
    </li>
  )
}

/** Letters shuffle then settle. A small "decryption" flourish. */
function Scramble({ text }: { text: string }) {
  const [out, setOut] = useState(text.replace(/./g, '#'))
  useEffect(() => {
    let frame = 0
    const id = window.setInterval(() => {
      frame++
      setOut(
        text
          .split('')
          .map((ch, i) => (i < frame / 2 ? ch : String.fromCharCode(65 + Math.floor(Math.random() * 26))))
          .join(''),
      )
      if (frame / 2 >= text.length) window.clearInterval(id)
    }, 45)
    return () => window.clearInterval(id)
  }, [text])
  return <span className="font-bold tracking-widest">{out}</span>
}

function FakeFeed() {
  const items = ['10 tabs you won’t believe are still open', 'Autoplay: next video in 3…', 'People also scrolled', 'Just one more post', 'Trending in your loop']
  return (
    <div className="absolute inset-0 grid grid-cols-2 gap-3 p-4 opacity-40 blur-[3px] sm:grid-cols-3" aria-hidden>
      {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-line bg-panel p-3">
            <div className="mb-2 grid aspect-video place-items-center rounded-lg bg-gradient-to-br from-violet/30 to-mint/20">
              <Play className="size-6 text-ink/60" />
            </div>
            <p className="text-xs text-mute">{items[i % items.length]}</p>
          </div>
        ))}
    </div>
  )
}
