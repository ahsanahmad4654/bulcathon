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
import { ArrowRight, Check, ChevronDown, ChevronUp, FileWarning, GripVertical } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { BOOKMARKS, BOOKMARKS_SCRAMBLED, FRAGMENT_B, type Bookmark, type Quirk } from '@/game/content'
import { useGame } from '@/game/store'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  ExpiredQuirk,
  LoopQuirk,
  NotFoundQuirk,
  RedirectQuirk,
  SavedChip,
  ServerQuirk,
  StaticQuirk,
  UploadQuirk,
  type QuirkProps,
} from './BookmarkQuirks'
import { LevelFrame, Reward, type Feedback } from './LevelFrame'

const BY_ID = Object.fromEntries(BOOKMARKS.map((b) => [b.id, b])) as Record<Quirk, Bookmark>
const COUNT = BOOKMARKS.length

/** Every dead link acts out its own error. */
const QUIRKS: Record<Quirk, (p: QuirkProps) => ReactNode> = {
  server: ServerQuirk,
  upload: UploadQuirk,
  notfound: NotFoundQuirk,
  redirect: RedirectQuirk,
  loop: LoopQuirk,
  static: StaticQuirk,
  expired: ExpiredQuirk,
}

export function Level2Bookmarks() {
  const solved = useGame((s) => s.solved[2])
  const status = useGame((s) => s.status)
  const submitBookmarks = useGame((s) => s.submitBookmarks)
  const setTab = useGame((s) => s.setTab)
  const [order, setOrder] = useState<Quirk[]>(BOOKMARKS_SCRAMBLED)
  const [revealed, setRevealed] = useState<Partial<Record<Quirk, boolean>>>({})
  const [feedback, setFeedback] = useState<Feedback>(null)
  const live = status === 'playing' && !solved
  const found = Object.values(revealed).filter(Boolean).length

  const reveal = useCallback((id: Quirk) => {
    if (useGame.getState().status !== 'playing') return
    setRevealed((r) => (r[id] ? r : { ...r, [id]: true }))
  }, [])

  // Getting past all seven errors is the clue for this level.
  useEffect(() => {
    if (found === COUNT) useGame.getState().revealClue('saved-times', 'Got past all 7 errors: every saved time')
  }, [found])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 80, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const move = (from: number, to: number) => {
    if (to < 0 || to >= COUNT || !live) return
    setOrder((o) => arrayMove(o, from, to))
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) move(order.indexOf(active.id as Quirk), order.indexOf(over.id as Quirk))
  }

  const check = () => {
    const result = submitBookmarks(order)
    if (!result) return
    setFeedback(result.ok ? null : { id: Date.now(), text: result.message })
  }

  const name = (id: unknown) => BY_ID[id as Quirk].title
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${name(active.id)}. Use the arrow keys to move, Space to drop.`,
    onDragOver: ({ active, over }) => (over ? `${name(active.id)} is now at position ${order.indexOf(over.id as Quirk) + 1} of ${COUNT}.` : ''),
    onDragEnd: ({ active, over }) => (over ? `Dropped ${name(active.id)} at position ${order.indexOf(over.id as Quirk) + 1}.` : 'Dropped.'),
    onDragCancel: ({ active }) => `Cancelled moving ${name(active.id)}.`,
  }

  return (
    <LevelFrame
      level={2}
      question="Put them in order."
      story={
        <>
          Every page you saved is an error, and each one is still acting it out. Get past each error to see when it was
          saved. Then sort them: <span className="text-paper">first saved on top</span>.
        </>
      }
      puzzleTitle="Saved bookmarks"
      puzzleNote="First saved on top"
      onCheck={check}
      feedback={feedback}
      action={
        <Button className="w-full" onClick={check} disabled={status !== 'playing'}>
          Check order <ArrowRight aria-hidden />
        </Button>
      }
      reward={
        solved ? (
          <Reward
            letter="B"
            label={FRAGMENT_B.label}
            caption="Sorted by saved time, the first letters spell a word. Seven letters. Count them."
            next="Open level 3"
            onNext={() => setTab(3)}
          />
        ) : undefined
      }
    >
      <p className="mb-3 text-sm text-ash" aria-live="polite">
        <span className={cn('font-semibold', found === COUNT ? 'text-clear' : 'text-paper')}>
          {found === COUNT && <Check className="mr-1 inline size-4 align-[-3px]" aria-hidden />}
          {found} of {COUNT}
        </span>{' '}
        saved times found.
      </p>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
        modifiers={[restrictToVerticalAxis, restrictToParentElement]}
        accessibility={{ announcements }}
      >
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <ol className="relative flex flex-col gap-1" aria-label="Your order, first saved on top">
            {order.map((id, i) => (
              <BookmarkRow
                key={id}
                bookmark={BY_ID[id]}
                index={i}
                solved={solved}
                disabled={!live}
                revealed={!!revealed[id]}
                onReveal={() => reveal(id)}
                onUp={() => move(i, i - 1)}
                onDown={() => move(i, i + 1)}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <p className="mt-3 text-sm text-ash">
        {solved
          ? 'Read the first letters from top to bottom.'
          : 'Drag a row by its grip, or use the arrow buttons. Keyboard: Space picks up, arrows move.'}
      </p>
    </LevelFrame>
  )
}

function BookmarkRow({
  bookmark,
  index,
  solved,
  disabled,
  revealed,
  onReveal,
  onUp,
  onDown,
}: {
  bookmark: Bookmark
  index: number
  solved: boolean
  disabled: boolean
  revealed: boolean
  onReveal: () => void
  onUp: () => void
  onDown: () => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: bookmark.id,
    disabled,
  })
  const QuirkView = QUIRKS[bookmark.id]

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'relative grid grid-cols-[1.5rem_2rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 border border-paper/[0.26] bg-paper/[0.03] py-1.5 pl-2 pr-1.5 sm:grid-cols-[1.75rem_2rem_minmax(9rem,1fr)_minmax(0,15rem)_auto] sm:gap-x-3 sm:pr-2',
        isDragging && 'z-10 border-2 border-signal bg-dusk shadow-[0_20px_50px_-15px_rgb(0_0_0/0.9)]',
        solved && 'border-clear/50',
      )}
    >
      <span className="font-mono text-sm tabular-nums text-faint" aria-hidden>
        {index + 1}
      </span>
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Drag ${bookmark.title}, position ${index + 1} of ${COUNT}`}
        disabled={disabled}
        className="grid h-11 w-8 touch-none place-items-center text-faint outline-offset-[-2px] hover:text-paper disabled:opacity-30"
        style={{ cursor: disabled ? 'default' : isDragging ? 'grabbing' : 'grab' }}
      >
        <GripVertical className="size-4" />
      </button>
      <span className="flex min-w-0 items-center gap-2.5">
        <FileWarning className="hidden size-[18px] shrink-0 text-ash sm:block" aria-hidden />
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold">
            {solved ? (
              <>
                <span className="mr-0.5 bg-signal px-1 font-mono text-void">{bookmark.title[0]}</span>
                {bookmark.title.slice(1)}
              </>
            ) : (
              bookmark.title
            )}
          </span>
          <span className="block font-mono text-[12px] text-faint">.html</span>
        </span>
      </span>
      {/* On a phone the error drops to its own line under the title. */}
      <span className="col-span-2 col-start-3 row-start-2 min-w-0 sm:col-span-1 sm:col-start-auto sm:row-start-auto">
        {solved ? <SavedChip time={bookmark.savedAt} /> : <QuirkView bookmark={bookmark} revealed={revealed} onReveal={onReveal} disabled={disabled} />}
      </span>
      {!solved ? (
        <span className="col-start-4 row-start-1 flex shrink-0 gap-1.5 sm:col-start-auto sm:row-start-auto">
          <button
            onClick={onUp}
            disabled={disabled || index === 0}
            aria-label={`Move ${bookmark.title} up`}
            className="grid size-11 place-items-center border border-paper/35 text-paper transition-colors hover:border-paper hover:bg-paper/10 disabled:border-paper/10 disabled:text-faint/50"
          >
            <ChevronUp className="size-4" />
          </button>
          <button
            onClick={onDown}
            disabled={disabled || index === COUNT - 1}
            aria-label={`Move ${bookmark.title} down`}
            className="grid size-11 place-items-center border border-paper/35 text-paper transition-colors hover:border-paper hover:bg-paper/10 disabled:border-paper/10 disabled:text-faint/50"
          >
            <ChevronDown className="size-4" />
          </button>
        </span>
      ) : (
        <span />
      )}
    </li>
  )
}
