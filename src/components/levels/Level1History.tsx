import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core'
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { motion } from 'motion/react'
import { ChevronDown, ChevronUp, GripVertical, Inbox, LifeBuoy, MessagesSquare, RotateCcw, Search, Trash2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { FRAGMENT_ALPHA, HISTORY_SCRAMBLED, HISTORY_SOLUTION, type HistoryEntry } from '@/game/content'
import { useGame } from '@/game/store'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { LevelFrame, RewardCard } from './LevelFrame'

const BY_ID = Object.fromEntries(HISTORY_SOLUTION.map((e) => [e.id, e])) as Record<string, HistoryEntry>
const ICONS = { search: Search, help: LifeBuoy, inbox: Inbox, forum: MessagesSquare, trash: Trash2 }
const TINTS = {
  search: 'bg-sky-400/15 text-sky-300',
  help: 'bg-amber/15 text-amber',
  inbox: 'bg-violet/15 text-violet',
  forum: 'bg-mint/15 text-mint',
  trash: 'bg-rose/15 text-rose',
}

export function Level1History() {
  const solved = useGame((s) => s.solved[1])
  const submitHistory = useGame((s) => s.submitHistory)
  const setTab = useGame((s) => s.setTab)
  const status = useGame((s) => s.status)
  const [order, setOrder] = useState<string[]>(HISTORY_SCRAMBLED)
  const [feedback, setFeedback] = useState<{ id: number; text: string } | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 80, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || solved) return
    setOrder((o) => arrayMove(o, from, to))
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) move(order.indexOf(String(active.id)), order.indexOf(String(over.id)))
  }

  const rewind = () => {
    const result = submitHistory(order)
    if (result && !result.ok) setFeedback({ id: Date.now(), text: result.message })
    if (result?.ok) setFeedback(null)
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${BY_ID[String(active.id)].title}. Use arrow keys to move, Space to drop.`,
    onDragOver: ({ active, over }) =>
      over ? `${BY_ID[String(active.id)].title} is now at position ${order.indexOf(String(over.id)) + 1} of 5.` : '',
    onDragEnd: ({ active, over }) =>
      over ? `Dropped ${BY_ID[String(active.id)].title} at position ${order.indexOf(String(over.id)) + 1}.` : 'Dropped.',
    onDragCancel: ({ active }) => `Cancelled moving ${BY_ID[String(active.id)].title}.`,
  }

  return (
    <LevelFrame
      level={1}
      title="Your history is corrupted"
      story={
        <>
          LOOP scrambled your session. The <strong className="text-ink">Back</strong> button can't take you anywhere
          until these five pages are back in the order you <em>actually</em> visited them. Put them in order, oldest at
          the top, then rewind.
        </>
      }
    >
      <section aria-labelledby="history-heading" className="rounded-2xl border border-line bg-panel/70 p-2 sm:p-3">
        <div className="flex items-center justify-between px-2 pb-2 pt-1">
          <h2 id="history-heading" className="text-sm font-semibold">
            Session history <span className="font-normal text-faint">· oldest first</span>
          </h2>
          <span className="hidden text-xs text-faint sm:inline">Drag, or use the ↑ ↓ buttons</span>
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
          modifiers={[restrictToVerticalAxis, restrictToParentElement]}
          accessibility={{ announcements }}
        >
          <SortableContext items={order} strategy={verticalListSortingStrategy}>
            <ol className="relative space-y-2">
              {order.map((id, i) => (
                <HistoryRow
                  key={id}
                  entry={BY_ID[id]}
                  index={i}
                  solved={solved}
                  disabled={solved || status !== 'playing'}
                  onUp={() => move(i, i - 1)}
                  onDown={() => move(i, i + 1)}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      </section>

      {!solved && (
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button size="lg" onClick={rewind} disabled={status !== 'playing'}>
            <RotateCcw /> Rewind history
          </Button>
          <div aria-live="polite" className="min-h-6 text-sm">
            {feedback && (
              <motion.p
                key={feedback.id}
                initial={{ x: 0 }}
                animate={{ x: [0, -6, 6, -4, 4, 0] }}
                transition={{ duration: 0.4 }}
                className="flex items-center gap-2 text-rose"
              >
                <TriangleAlert className="size-4 shrink-0" aria-hidden /> {feedback.text}
              </motion.p>
            )}
          </div>
        </div>
      )}

      {solved && (
        <RewardCard
          symbol="α"
          label={FRAGMENT_ALPHA.label}
          caption="The first letters of your history spell S·H·I·F·T, and the rewind left one more note: ◀ 3."
          next="Open the Consent tab"
          onNext={() => setTab(2)}
        />
      )}
    </LevelFrame>
  )
}

function HistoryRow({
  entry,
  index,
  solved,
  disabled,
  onUp,
  onDown,
}: {
  entry: HistoryEntry
  index: number
  solved: boolean
  disabled: boolean
  onUp: () => void
  onDown: () => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: entry.id,
    disabled,
  })
  const Icon = ICONS[entry.icon]

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'relative flex items-center gap-2 rounded-xl border bg-chrome p-2 pr-1.5 sm:gap-3',
        isDragging ? 'z-10 border-violet shadow-2xl shadow-violet/20' : 'border-line',
        solved && 'border-mint/30',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Drag ${entry.title}, position ${index + 1} of 5`}
        disabled={disabled}
        className="grid h-11 w-7 shrink-0 touch-none place-items-center rounded-lg text-faint hover:bg-raised hover:text-ink disabled:opacity-30 data-[dragging]:cursor-grabbing"
        style={{ cursor: disabled ? 'default' : 'grab' }}
      >
        <GripVertical className="size-4" />
      </button>
      <span className="w-5 shrink-0 text-center font-mono text-xs text-faint" aria-hidden>
        {index + 1}
      </span>
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', TINTS[entry.icon])} aria-hidden>
        <Icon className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">
          {solved ? (
            <>
              <span className="rounded bg-mint px-1 font-mono font-bold text-void">{entry.title[0]}</span>
              {entry.title.slice(1)}
            </>
          ) : (
            entry.title
          )}
        </span>
        <span className="block truncate font-mono text-xs text-faint">{entry.domain}</span>
      </span>
      {solved ? (
        <span className="mr-2 font-mono text-xs text-mint">{entry.time}</span>
      ) : (
        <span className="flex shrink-0 flex-col sm:flex-row">
          <button
            onClick={onUp}
            disabled={disabled || index === 0}
            aria-label={`Move ${entry.title} up`}
            className="grid size-9 place-items-center rounded-lg text-mute hover:bg-raised hover:text-ink disabled:opacity-25 sm:size-10"
          >
            <ChevronUp className="size-4" />
          </button>
          <button
            onClick={onDown}
            disabled={disabled || index === 4}
            aria-label={`Move ${entry.title} down`}
            className="grid size-9 place-items-center rounded-lg text-mute hover:bg-raised hover:text-ink disabled:opacity-25 sm:size-10"
          >
            <ChevronDown className="size-4" />
          </button>
        </span>
      )}
    </li>
  )
}
