import { ArrowLeft, ArrowRight, Ban, Download, FileText, House, Image, Maximize2, Minimize2, Puzzle, RotateCw, Volume2, VolumeX } from 'lucide-react'
import { forwardRef, useState } from 'react'
import { useGame } from '@/game/store'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tip } from '@/components/ui/tooltip'
import { fullscreenSupported, toggleFullscreen, useIsFullscreen } from '@/lib/fullscreen'
import { cn } from '@/lib/utils'
import { AddressBar } from './AddressBar'

const NAV_LINES = {
  back: ['back to where? there is only here.', 'the history goes nowhere.'],
  forward: ['there is no forward. only more.', 'forward leads back here.'],
  reload: ['same page. it is always the same page.', 'reloading will not reload you out.'],
  home: ['you are home.', 'deadlink://home is the only home.'],
}

function ToolButton({ label, className, ...props }: React.ComponentProps<'button'> & { label: string }) {
  return (
    <Tip label={label}>
      <button
        aria-label={label}
        className={cn(
          'relative grid size-10 shrink-0 place-items-center text-ash outline-offset-[-2px] transition-colors hover:bg-paper/[0.07] hover:text-paper disabled:opacity-40',
          className,
        )}
        {...props}
      />
    </Tip>
  )
}

export const Toolbar = forwardRef<HTMLInputElement>(function Toolbar(_, addressRef) {
  const say = useGame((s) => s.say)
  const glitchNow = useGame((s) => s.glitchNow)
  const muted = useGame((s) => s.muted)
  const toggleMute = useGame((s) => s.toggleMute)
  const runId = useGame((s) => s.runId)
  const isFullscreen = useIsFullscreen()
  const [counts, setCounts] = useState({ back: 0, forward: 0, reload: 0, home: 0 })

  const loopBack = (kind: keyof typeof NAV_LINES) => {
    glitchNow()
    say(NAV_LINES[kind][counts[kind] % NAV_LINES[kind].length])
    setCounts((c) => ({ ...c, [kind]: c[kind] + 1 }))
  }

  return (
    <div className="flex h-12 items-center gap-0.5 border-b border-line bg-night px-1.5 sm:gap-1 sm:px-3">
      <ToolButton label="Back" onClick={() => loopBack('back')}>
        <ArrowLeft className="size-[18px]" />
      </ToolButton>
      <ToolButton label="Forward" onClick={() => loopBack('forward')} className="hidden sm:grid">
        <ArrowRight className="size-[18px]" />
      </ToolButton>
      <ToolButton label="Reload" onClick={() => loopBack('reload')} className="hidden sm:grid">
        <RotateCw className="size-[17px]" />
      </ToolButton>
      <ToolButton label="Home" onClick={() => loopBack('home')} className="hidden md:grid">
        <House className="size-[18px]" />
      </ToolButton>

      <div className="mx-1 min-w-0 flex-1 sm:mx-2">
        <AddressBar key={runId} ref={addressRef} />
      </div>

      <DownloadsMenu />
      <ExtensionsMenu />
      <ToolButton label={muted ? 'Unmute sound' : 'Mute sound'} onClick={toggleMute}>
        {muted ? <VolumeX className="size-[18px]" /> : <Volume2 className="size-[18px]" />}
      </ToolButton>
      {fullscreenSupported() && (
        <ToolButton label={isFullscreen ? 'Exit full screen' : 'Full screen'} onClick={toggleFullscreen} className="hidden sm:grid">
          {isFullscreen ? <Minimize2 className="size-[17px]" /> : <Maximize2 className="size-[17px]" />}
        </ToolButton>
      )}
    </div>
  )
})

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
          <button
            aria-label="Downloads"
            className="relative grid size-10 shrink-0 place-items-center text-ash outline-offset-[-2px] transition-colors hover:bg-paper/[0.07] hover:text-paper"
          >
            <Download className="size-[18px]" />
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
          <button
            aria-label="Extensions"
            className="relative grid size-10 shrink-0 place-items-center text-ash outline-offset-[-2px] transition-colors hover:bg-paper/[0.07] hover:text-paper"
          >
            <Puzzle className="size-[18px]" />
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
