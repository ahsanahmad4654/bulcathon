import {
  ArrowLeft,
  ArrowRight,
  Ban,
  Download,
  EllipsisVertical,
  FileText,
  House,
  Image,
  Maximize2,
  Minimize2,
  Puzzle,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { forwardRef } from 'react'
import { toast } from 'sonner'
import { BOOKMARKS, BOOKMARKS_SCRAMBLED } from '@/game/content'
import { useGame } from '@/game/store'
import { ThemePill } from '@/components/screens/IntroScreen'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tip } from '@/components/ui/tooltip'
import { fullscreenSupported, toggleFullscreen, useIsFullscreen } from '@/lib/fullscreen'
import { cn } from '@/lib/utils'
import { AddressBar } from './AddressBar'

const NAV: Record<'back' | 'forward' | 'reload' | 'home', [string, string]> = {
  back: ['There is nothing behind you.', 'The history goes nowhere.'],
  forward: ['There is no forward.', 'Only more of this.'],
  reload: ['Reloaded.', 'The same page came back.'],
  home: ['This is the home page now.', 'deadlink://home is the only home.'],
}

const navBtn =
  'grid size-8 shrink-0 place-items-center rounded-full text-ash outline-offset-[-2px] transition-colors hover:bg-paper/[0.12] hover:text-paper disabled:opacity-35 [@media(max-height:800px)]:size-7'

function NavButton({ label, className, ...props }: React.ComponentProps<'button'> & { label: string }) {
  return (
    <Tip label={label}>
      <button aria-label={label} className={cn(navBtn, className)} {...props} />
    </Tip>
  )
}

/** Rows 2 and 3 of the fake browser: navigation that loops, the address bar trap, and the saved errors. */
export const Toolbar = forwardRef<HTMLInputElement>(function Toolbar(_, addressRef) {
  const glitchNow = useGame((s) => s.glitchNow)
  const muted = useGame((s) => s.muted)
  const toggleMute = useGame((s) => s.toggleMute)
  const theme = useGame((s) => s.theme)
  const toggleTheme = useGame((s) => s.toggleTheme)
  const runId = useGame((s) => s.runId)
  const isFullscreen = useIsFullscreen()

  const loopBack = (kind: keyof typeof NAV) => {
    glitchNow()
    toast(NAV[kind][0], { description: NAV[kind][1] })
  }

  return (
    <>
      <div className="flex items-center gap-1 bg-chrome-2 px-2 py-[7px] sm:gap-1.5 sm:px-3 [@media(max-height:800px)]:py-[5px]">
        <NavButton label="Back" onClick={() => loopBack('back')}>
          <ArrowLeft className="size-4" />
        </NavButton>
        <NavButton label="Forward" onClick={() => loopBack('forward')} className="hidden sm:grid">
          <ArrowRight className="size-4" />
        </NavButton>
        <NavButton label="Reload" onClick={() => loopBack('reload')} className="hidden sm:grid">
          <RotateCw className="size-4" />
        </NavButton>
        <NavButton label="Home" onClick={() => loopBack('home')} className="hidden md:grid">
          <House className="size-4" />
        </NavButton>

        <div className="mx-1 min-w-0 flex-1">
          <AddressBar key={runId} ref={addressRef} />
        </div>

        <ThemePill theme={theme} onToggle={toggleTheme} className="ml-1 hidden md:inline-flex" />
        <DownloadsMenu />
        <ExtensionsMenu />
        <NavButton label={muted ? 'Unmute sound' : 'Mute sound'} onClick={toggleMute}>
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </NavButton>
        {fullscreenSupported() && (
          <NavButton label={isFullscreen ? 'Exit full screen' : 'Full screen'} onClick={toggleFullscreen} className="hidden sm:grid">
            {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </NavButton>
        )}
        <NavButton label="Menu" onClick={() => toast('The menu is not responding.', { description: 'Nothing in this browser closes.' })}>
          <EllipsisVertical className="size-4" />
        </NavButton>
      </div>
      <Marks />
    </>
  )
})

/** The bookmarks bar: the same seven saved errors you sort in level 2. */
function Marks() {
  const pop = () => toast('Saved errors.', { description: 'Sort them in level 2 to read the word.' })
  const title = (id: string) => BOOKMARKS.find((b) => b.id === id)?.title ?? id
  const mk = 'flex h-7 shrink-0 items-center gap-[7px] whitespace-nowrap rounded-md px-2.5 text-xs text-ash hover:bg-paper/10 hover:text-paper'
  return (
    <div className="hidden items-center gap-[3px] overflow-hidden border-t border-chrl bg-chrome-2 px-3 pb-[7px] pt-[5px] md:flex [@media(max-height:800px)]:!hidden">
      <button onClick={pop} className={mk}>
        <span className="block size-[11px] rounded-t-[2px] bg-flare" aria-hidden /> Ways out
      </button>
      {BOOKMARKS_SCRAMBLED.map((id) => (
        <button key={id} onClick={pop} className={mk}>
          <span className="block size-[11px] rounded-[2px] bg-deep" aria-hidden /> {title(id)}
        </button>
      ))}
      <span className="shrink-0 px-2.5 text-xs text-ash opacity-60">+ 41 more</span>
    </div>
  )
}

/* ───────────── Downloads and Extensions: flavour only. The clues all live on the pages. ───────────── */

function MenuItem({ icon: Icon, name, note, tone = 'ash' }: { icon: typeof Ban; name: string; note: string; tone?: 'ash' | 'alarm' }) {
  return (
    <li className="flex min-h-14 items-center gap-3 px-2 py-2 opacity-80">
      <span className={cn('grid size-9 place-items-center border', tone === 'alarm' ? 'border-alarm/50 text-alarm' : 'border-line-strong text-ash')}>
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate font-mono text-sm', tone === 'alarm' && 'line-through')}>{name}</span>
        <span className="block text-xs text-ash">{note}</span>
      </span>
    </li>
  )
}

function DownloadsMenu() {
  return (
    <Popover>
      <Tip label="Downloads">
        <PopoverTrigger asChild>
          <button aria-label="Downloads" className={cn(navBtn, 'hidden sm:grid')}>
            <Download className="size-4" />
          </button>
        </PopoverTrigger>
      </Tip>
      <PopoverContent className="p-2">
        <p className="label px-2 pb-2 pt-1 text-[11px] text-ash">Recent downloads</p>
        <ul className="divide-y divide-line border-y border-line">
          <MenuItem icon={FileText} name="last_session.replay" note="The tab recorded you. It plays on the History page." />
          <MenuItem icon={Ban} name="free_exit_now.exe" note="Blocked by the browser" tone="alarm" />
          <MenuItem icon={Image} name="screenshot_0001.png" note="It is just this page. Again." />
        </ul>
      </PopoverContent>
    </Popover>
  )
}

function ExtensionsMenu() {
  return (
    <Popover>
      <Tip label="Extensions">
        <PopoverTrigger asChild>
          <button aria-label="Extensions" className={cn(navBtn, 'hidden sm:grid')}>
            <Puzzle className="size-4" />
          </button>
        </PopoverTrigger>
      </Tip>
      <PopoverContent className="p-2">
        <p className="label px-2 pb-2 pt-1 text-[11px] text-ash">Extensions</p>
        <ul className="divide-y divide-line border-y border-line">
          <MenuItem icon={Ban} name="Tab Closer Pro" note="Removed by the browser" tone="alarm" />
          <MenuItem icon={Ban} name="Focus Mode" note="Removed by the browser" tone="alarm" />
        </ul>
      </PopoverContent>
    </Popover>
  )
}
