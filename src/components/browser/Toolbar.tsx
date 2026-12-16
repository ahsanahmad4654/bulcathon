import { ArrowLeft, ArrowRight, Ban, Download, FileText, House, Image, Maximize2, Minimize2, Puzzle, RotateCw, ScanText, Volume2, VolumeX } from 'lucide-react'
import { forwardRef, useState } from 'react'
import { SESSION_LOG } from '@/game/content'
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
      <ToolButton label={muted ? 'Unmute sound' : 'Mute sound'} onClick={toggleMute} className="hidden sm:grid">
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

/* ───────────── Downloads: hides the Level 1 clue ───────────── */

function DownloadsMenu() {
  const revealClue = useGame((s) => s.revealClue)
  const found = useGame((s) => s.clues.downloads)
  const runId = useGame((s) => s.runId)
  const [openFile, setOpenFile] = useState<number | null>(null)

  const open = () => {
    setOpenFile(runId)
    revealClue('downloads', 'Found session_log.txt in Downloads: visit timestamps')
  }
  const fileOpen = openFile === runId

  return (
    <Popover>
      <Tip label="Downloads">
        <PopoverTrigger asChild>
          <button
            aria-label={`Downloads${found ? '' : ' (1 new)'}`}
            className="relative grid size-10 shrink-0 place-items-center text-ash outline-offset-[-2px] transition-colors hover:bg-paper/[0.07] hover:text-paper"
          >
            <Download className="size-[18px]" />
            {!found && (
              <span className="absolute right-1 top-1 grid size-4 place-items-center bg-signal font-mono text-[9px] font-bold text-void" aria-hidden>
                1
              </span>
            )}
          </button>
        </PopoverTrigger>
      </Tip>
      <PopoverContent className="p-2">
        <p className="label px-2 pb-2 pt-1 text-[11px] text-ash">Recent downloads</p>
        <ul className="divide-y divide-line border-y border-line">
          <li>
            <button
              onClick={open}
              aria-expanded={fileOpen}
              className={cn('flex min-h-14 w-full items-center gap-3 px-2 py-2 text-left hover:bg-paper/[0.05]', fileOpen && 'bg-paper/[0.05]')}
            >
              <span className="grid size-9 place-items-center border border-line-strong text-paper">
                <FileText className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-mono text-sm">session_log.txt</span>
                <span className="block text-xs text-ash">214 B · recovered after crash</span>
              </span>
              <span className="label text-[11px] text-signal">{fileOpen ? 'Opened' : 'Open'}</span>
            </button>
            {fileOpen && (
              <div className="paper-slip mx-2 mb-3 mt-1 rotate-[-0.6deg] p-3 font-mono text-[13px] leading-6 animate-pop">
                <p className="text-void/60"># session restored: timestamps only</p>
                {SESSION_LOG.map((l) => (
                  <p key={l} className="whitespace-pre">
                    {l}
                  </p>
                ))}
              </div>
            )}
          </li>
          <li className="flex min-h-14 items-center gap-3 px-2 py-2 opacity-70">
            <span className="grid size-9 place-items-center border border-alarm/50 text-alarm">
              <Ban className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-mono text-sm line-through">free_exit_now.exe</span>
              <span className="block text-xs text-ash">Blocked by the browser</span>
            </span>
          </li>
          <li className="flex min-h-14 items-center gap-3 px-2 py-2 opacity-70">
            <span className="grid size-9 place-items-center border border-line-strong text-ash">
              <Image className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-mono text-sm">screenshot_0001.png</span>
              <span className="block text-xs text-ash">It is just this page. Again.</span>
            </span>
          </li>
        </ul>
      </PopoverContent>
    </Popover>
  )
}

/* ───────────── Extensions: hides the Level 3 decoder ───────────── */

function ExtensionsMenu() {
  const activeTab = useGame((s) => s.activeTab)
  const unlocked = useGame((s) => s.unlocked)
  const enabled = useGame((s) => !!s.clues.extension)
  const revealClue = useGame((s) => s.revealClue)
  const available = activeTab === 3
  const fresh = unlocked === 3 && !enabled

  return (
    <Popover>
      <Tip label="Extensions">
        <PopoverTrigger asChild>
          <button
            aria-label={`Extensions${fresh ? ' (1 available)' : ''}`}
            className="relative grid size-10 shrink-0 place-items-center text-ash outline-offset-[-2px] transition-colors hover:bg-paper/[0.07] hover:text-paper"
          >
            <Puzzle className="size-[18px]" />
            {fresh && <span className="absolute right-2 top-2 size-2 rounded-full bg-signal" aria-hidden />}
          </button>
        </PopoverTrigger>
      </Tip>
      <PopoverContent className="p-2">
        <p className="label px-2 pb-2 pt-1 text-[11px] text-ash">Extensions</p>
        <div className="flex min-h-14 items-center gap-3 border-y border-line px-2 py-2">
          <span className={cn('grid size-9 place-items-center border', available ? 'border-signal text-signal' : 'border-line-strong text-faint')}>
            <ScanText className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Caesar Lens</span>
            <span className="block text-xs text-ash">
              {available ? 'Shifts letters through the alphabet.' : 'Only runs on level 3 (Exit)'}
            </span>
          </span>
          <button
            disabled={!available || enabled}
            onClick={() => revealClue('extension', 'Enabled the Caesar Lens extension')}
            className={cn(
              'label h-11 px-3 text-[11px] transition-colors disabled:cursor-not-allowed',
              enabled ? 'text-clear' : available ? 'bg-signal text-void hover:bg-[#d6f86a]' : 'border border-line text-faint',
            )}
          >
            {enabled ? '✓ Enabled' : available ? 'Enable' : 'Locked'}
          </button>
        </div>
        <div className="flex min-h-14 items-center gap-3 border-b border-line px-2 py-2 opacity-70">
          <span className="grid size-9 place-items-center border border-line-strong text-faint">
            <Ban className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium line-through">Tab Closer Pro</span>
            <span className="block text-xs text-ash">Removed by the browser</span>
          </span>
        </div>
      </PopoverContent>
    </Popover>
  )
}
