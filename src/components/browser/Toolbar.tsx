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
  back: ['LOOP: Back to where? There is only here.', 'LOOP: Your history is mine now.'],
  forward: ['LOOP: There is no forward. Only more.', 'LOOP: Forward is just back with confidence.'],
  reload: ['LOOP: Refreshing… same page. Wonderful, isn’t it?', 'LOOP: Reloading will not reload you out.'],
  home: ['LOOP: Home? You are home.', 'LOOP: loop://home is the only home.'],
}

function ToolButton({ label, className, ...props }: React.ComponentProps<'button'> & { label: string }) {
  return (
    <Tip label={label}>
      <button
        aria-label={label}
        className={cn(
          'relative grid size-10 shrink-0 place-items-center rounded-full text-mute transition-colors hover:bg-raised hover:text-ink disabled:opacity-40',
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
    <div className="flex items-center gap-0.5 border-b border-line bg-chrome px-1.5 py-1.5 sm:gap-1 sm:px-2">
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
            className="relative grid size-10 shrink-0 place-items-center rounded-full text-mute transition-colors hover:bg-raised hover:text-ink"
          >
            <Download className="size-[18px]" />
            {!found && (
              <span className="absolute right-1.5 top-1.5 grid size-3.5 place-items-center rounded-full bg-violet text-[8px] font-bold text-void" aria-hidden>
                1
              </span>
            )}
          </button>
        </PopoverTrigger>
      </Tip>
      <PopoverContent className="p-2">
        <p className="px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-faint">Recent downloads</p>
        <ul className="space-y-1">
          <li>
            <button
              onClick={open}
              aria-expanded={fileOpen}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-raised',
                fileOpen && 'bg-raised',
              )}
            >
              <span className="grid size-9 place-items-center rounded-lg bg-violet/15 text-violet">
                <FileText className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-mono text-sm">session_log.txt</span>
                <span className="block text-xs text-faint">214 B · recovered after crash</span>
              </span>
              <span className="text-xs text-mint">{fileOpen ? 'Opened' : 'Open'}</span>
            </button>
            {fileOpen && (
              <div className="mx-2 mb-2 mt-1 rounded-lg border border-line bg-void p-3 font-mono text-[13px] leading-6 text-mint/90 animate-pop">
                <p className="text-faint"># session restored: timestamps only</p>
                {SESSION_LOG.map((l) => (
                  <p key={l} className="whitespace-pre">
                    {l}
                  </p>
                ))}
              </div>
            )}
          </li>
          <li className="flex items-center gap-3 rounded-xl px-2 py-2 opacity-60">
            <span className="grid size-9 place-items-center rounded-lg bg-rose/15 text-rose">
              <Ban className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-mono text-sm line-through">free_exit_now.exe</span>
              <span className="block text-xs text-faint">Blocked: LOOP says it is unsafe</span>
            </span>
          </li>
          <li className="flex items-center gap-3 rounded-xl px-2 py-2 opacity-60">
            <span className="grid size-9 place-items-center rounded-lg bg-raised text-mute">
              <Image className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-mono text-sm">screenshot_loop_0001.png</span>
              <span className="block text-xs text-faint">It is just this page. Again.</span>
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
            className="relative grid size-10 shrink-0 place-items-center rounded-full text-mute transition-colors hover:bg-raised hover:text-ink"
          >
            <Puzzle className="size-[18px]" />
            {fresh && <span className="absolute right-2 top-2 size-2 rounded-full bg-mint shadow-[0_0_8px_var(--color-mint)]" aria-hidden />}
          </button>
        </PopoverTrigger>
      </Tip>
      <PopoverContent className="p-2">
        <p className="px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-faint">Extensions</p>
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <span className={cn('grid size-9 place-items-center rounded-lg', available ? 'bg-mint/15 text-mint' : 'bg-raised text-faint')}>
            <ScanText className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Caesar Lens</span>
            <span className="block text-xs text-faint">
              {available ? 'Shifts letters through the alphabet.' : 'Only runs on loop://exit'}
            </span>
          </span>
          <button
            disabled={!available || enabled}
            onClick={() => revealClue('extension', 'Enabled the Caesar Lens extension')}
            className={cn(
              'h-8 rounded-lg px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed',
              enabled ? 'bg-mint/15 text-mint' : available ? 'bg-mint text-void hover:bg-[#7ff3e0]' : 'bg-raised text-faint',
            )}
          >
            {enabled ? 'Enabled ✓' : available ? 'Enable' : 'Unavailable'}
          </button>
        </div>
        <div className="flex items-center gap-3 rounded-xl px-2 py-2 opacity-60">
          <span className="grid size-9 place-items-center rounded-lg bg-raised text-faint">
            <Ban className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium line-through">Tab Closer Pro</span>
            <span className="block text-xs text-faint">Removed by LOOP</span>
          </span>
        </div>
      </PopoverContent>
    </Popover>
  )
}
