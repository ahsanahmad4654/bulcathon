import { Collapsible } from 'radix-ui'
import { ArrowRight, ChevronDown, Cookie as CookieIcon, Play, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { COOKIES, FRAGMENT_BETA, type Cookie } from '@/game/content'
import { useGame } from '@/game/store'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { LevelFrame, Reward, type Feedback } from './LevelFrame'

const allOn = () => Object.fromEntries(COOKIES.map((c) => [c.id, true])) as Record<string, boolean>

export function Level2Consent() {
  const solved = useGame((s) => s.solved[2])
  const status = useGame((s) => s.status)
  const submitCookies = useGame((s) => s.submitCookies)
  const say = useGame((s) => s.say)
  const glitchNow = useGame((s) => s.glitchNow)
  const setTab = useGame((s) => s.setTab)
  const [enabled, setEnabled] = useState(allOn)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const locked = solved || status !== 'playing'

  const save = () => {
    const result = submitCookies(enabled)
    if (!result) return
    setFeedback(result.ok ? null : { id: Date.now(), text: result.message, lead: 'Not saved.' })
  }

  const acceptAll = () => {
    setEnabled(allOn())
    glitchNow()
    say('every cookie is back on. the trackers thank you.')
    setFeedback({ id: Date.now(), lead: 'Every cookie is back on.', text: 'Accept all switched the trackers on too.' })
  }

  const rejectAll = () => {
    say('reject all would take the essential cookies too. the tab would die.')
    toast('Reject all is a trap', {
      description: 'It would delete the essential cookies too, and the tab would crash. Choose one by one.',
      icon: <X className="size-4 text-alarm" />,
    })
  }

  return (
    <LevelFrame
      level={2}
      question="Switch off what watches you."
      story={
        <>
          The consent banner never goes away, and everything is pre-ticked. Turn <span className="text-paper">off</span>{' '}
          every cookie that tracks you. Keep the essential ones <span className="text-paper">on</span>, or the tab crashes.
          Names can lie.
        </>
      }
      puzzleTitle="Cookie preferences"
      puzzleNote="We value your privacy*"
      onCheck={save}
      feedback={feedback}
      action={
        <Button className="w-full" onClick={save} disabled={locked}>
          Save preferences <ArrowRight aria-hidden />
        </Button>
      }
      reward={
        solved ? (
          <Reward
            letter="B"
            label={FRAGMENT_BETA.label}
            caption="With the trackers gone, the exit_token cookie finally showed its value. It looks encrypted."
            next="Open level 3"
            onNext={() => setTab(3)}
          />
        ) : undefined
      }
    >
      {/* The "page" behind the banner: an endless feed */}
      <div className="relative overflow-hidden border border-line">
        <FakeFeed />
        <div className="relative z-10 m-3 border border-line-strong bg-night/95 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.95)] backdrop-blur-sm sm:m-8">
          <div className="flex items-start gap-3 border-b border-line p-4 sm:p-5">
            <span className="grid size-10 shrink-0 place-items-center border border-flare/60 text-flare" aria-hidden>
              <CookieIcon className="size-5" />
            </span>
            <div>
              <p className="font-semibold">This site uses cookies</p>
              <p className="text-sm text-ash">
                Open <span className="text-paper">Details</span> to see where each cookie really comes from.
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
            <div className="flex flex-wrap items-center gap-2 border-t border-line p-4 sm:p-5">
              <Button variant="ghost" size="sm" onClick={rejectAll} disabled={locked}>
                Reject all
              </Button>
              <Button variant="paper" size="sm" onClick={acceptAll} disabled={locked}>
                Accept all
              </Button>
              <span className="ml-auto text-xs text-faint">*we do not.</span>
            </div>
          )}
        </div>
      </div>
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
      <Collapsible.Root onOpenChange={(open) => open && revealClue('cookie-details', 'Opened the cookie details: real domains')}>
        <div className="flex min-h-14 items-center gap-2 px-4 py-2.5 sm:gap-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 font-mono text-sm font-semibold">
              {cookie.name}
              {solved && cookie.tracker && <span className="label font-sans text-[10px] text-alarm">✕ Tracker · blocked</span>}
            </p>
            <p className="truncate text-xs text-ash">{cookie.purpose}</p>
          </div>
          <Collapsible.Trigger asChild>
            <button className="group flex h-11 items-center gap-1 px-2 text-xs text-ash outline-offset-[-2px] hover:bg-paper/[0.06] hover:text-paper">
              Details
              <ChevronDown className="size-3.5 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
            </button>
          </Collapsible.Trigger>
          <div className="flex w-[5.25rem] items-center justify-end gap-2">
            <span className={cn('label w-8 text-right font-mono text-[10px] tracking-wider', on ? 'text-paper' : 'text-faint')} aria-hidden>
              {on ? 'On' : 'Off'}
            </span>
            <Switch checked={on} onCheckedChange={onChange} disabled={disabled} aria-label={`${cookie.name} cookie, ${on ? 'on' : 'off'}`} />
          </div>
        </div>
        <Collapsible.Content className="overflow-hidden data-[state=open]:animate-pop">
          <dl className="mx-4 mb-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-l-2 border-line-strong bg-void/70 px-3 py-2.5 font-mono text-xs sm:mx-5">
            <dt className="text-ash">Domain</dt>
            <dd className="text-paper">{cookie.domain}</dd>
            <dt className="text-ash">Expires</dt>
            <dd className="text-paper">{cookie.expires}</dd>
            <dt className="text-ash">Value</dt>
            <dd className={isToken ? 'text-lilac' : 'text-ash'}>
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
    <div className="absolute inset-0 grid grid-cols-2 gap-3 p-4 opacity-35 blur-[3px] sm:grid-cols-3" aria-hidden>
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} className="border border-line bg-night p-3">
          <div className="mb-2 grid aspect-video place-items-center bg-gradient-to-br from-violet/35 to-void">
            <Play className="size-6 text-paper/60" />
          </div>
          <p className="text-xs text-ash">{items[i % items.length]}</p>
        </div>
      ))}
    </div>
  )
}
