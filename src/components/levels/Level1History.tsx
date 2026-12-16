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
import { ArrowRight, ChevronDown, ChevronUp, GripVertical, Inbox, LifeBuoy, MessagesSquare, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { FRAGMENT_ALPHA, HISTORY_SCRAMBLED, HISTORY_SOLUTION, type HistoryEntry } from '@/game/content'
import { useGame } from '@/game/store'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { LevelFrame, Reward, type Feedback } from './LevelFrame'

const BY_ID = Object.fromEntries(HISTORY_SOLUTION.map((e) => [e.id, e])) as Record<string, HistoryEntry>
const ICONS = { search: Search, help: LifeBuoy, inbox: Inbox, forum: MessagesSquare, trash: Trash2 }

export function Level1History() {
  const solved = useGame((s) => s.solved[1])
  const submitHistory = useGame((s) => s.submitHistory)
  const setTab = useGame((s) => s.setTab)
  const status = useGame((s) => s.status)
  const [order, setOrder] = useState<string[]>(HISTORY_SCRAMBLED)
  const [feedback, setFeedback] = useState<Feedback>(null)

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
      question="Put it back in order."
      story={
        <>
          The tab scrambled your session. <span className="text-paper">Back</span> goes nowhere until these five pages are
          in the order you really visited them. Oldest at the top, then rewind. The times are missing. Something in the
          browser still has them.
        </>
      }
      puzzleTitle="Session history"
      puzzleNote="Oldest first"
      onCheck={rewind}
      feedback={feedback}
      action={
        <Button className="w-full" onClick={rewind} disabled={status !== 'playing'}>
          Rewind history <ArrowRight aria-hidden />
        </Button>
      }
      reward={
        solved ? (
          <Reward
            letter="A"
            label={FRAGMENT_ALPHA.label}
            caption="The first letters of your history spell S·H·I·F·T, and the rewind left one more note: ◀ 3."
            next="Open level 2"
            onNext={() => setTab(2)}
          />
        ) : undefined
      }
    >
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        modifiers={[restrictToVerticalAxis, restrictToParentElement]}
        accessibility={{ announcements }}
      >
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <ol className="relative border-t border-line">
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
      <p className="mt-3 text-sm text-ash">
        {solved ? 'Every page is back where it was.' : 'Drag a row by its grip, or use the arrow buttons. Keyboard: Space picks up, arrows move.'}
      </p>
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
        'relative flex min-h-[68px] items-center gap-2 border-b border-l-2 border-b-line bg-void/40 pr-1.5 sm:gap-4 sm:pr-3',
        isDragging ? 'z-10 border-l-signal bg-dusk shadow-[0_20px_50px_-15px_rgb(0_0_0/0.9)]' : 'border-l-transparent',
        solved && 'border-l-clear/70',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Drag ${entry.title}, position ${index + 1} of 5`}
        disabled={disabled}
        className="grid h-12 w-8 shrink-0 touch-none place-items-center text-faint outline-offset-[-2px] hover:text-paper disabled:opacity-30"
        style={{ cursor: disabled ? 'default' : isDragging ? 'grabbing' : 'grab' }}
      >
        <GripVertical className="size-4" />
      </button>
      <span className={cn('w-12 shrink-0 font-mono text-sm tabular-nums sm:w-14', solved ? 'text-clear' : 'text-faint')} aria-hidden>
        {solved ? entry.time : '--:--'}
      </span>
      <Icon className="hidden size-[18px] shrink-0 text-ash sm:block" aria-hidden />
      <span className="min-w-0 flex-1 py-2">
        <span className="block truncate text-[17px] font-semibold">
          {solved ? (
            <>
              <span className="mr-0.5 bg-signal px-1 font-mono text-void">{entry.title[0]}</span>
              {entry.title.slice(1)}
            </>
          ) : (
            entry.title
          )}
        </span>
        <span className="block truncate font-mono text-[13px] text-ash">{entry.domain}</span>
      </span>
      {!solved && (
        <span className="flex shrink-0 gap-1.5">
          <button
            onClick={onUp}
            disabled={disabled || index === 0}
            aria-label={`Move ${entry.title} up`}
            className="grid size-11 place-items-center border border-line-strong text-paper hover:border-paper disabled:border-line disabled:text-faint/50"
          >
            <ChevronUp className="size-4" />
          </button>
          <button
            onClick={onDown}
            disabled={disabled || index === 4}
            aria-label={`Move ${entry.title} down`}
            className="grid size-11 place-items-center border border-line-strong text-paper hover:border-paper disabled:border-line disabled:text-faint/50"
          >
            <ChevronDown className="size-4" />
          </button>
        </span>
      )}
    </li>
  )
}
