import { useSyncExternalStore } from 'react'

/** Fullscreen API with the webkit-prefixed fallback (older Safari / iPad). */
type FsDocument = Document & {
  webkitFullscreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void> | void
  webkitFullscreenEnabled?: boolean
}
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }

const doc = () => document as FsDocument

export function fullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false
  return Boolean(doc().fullscreenEnabled ?? doc().webkitFullscreenEnabled)
}

function currentElement(): Element | null {
  return doc().fullscreenElement ?? doc().webkitFullscreenElement ?? null
}

/**
 * Must be called synchronously inside a user gesture (click / keydown), or browsers refuse.
 * The whole document goes fullscreen so popovers and toasts (portalled to <body>) stay visible.
 * Never throws: unsupported devices (e.g. iPhone Safari) simply keep playing in the page.
 */
export function enterFullscreen(): void {
  if (!fullscreenSupported() || currentElement()) return
  const el = document.documentElement as FsElement
  try {
    const result = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.()
    if (result instanceof Promise) result.catch(() => {})
  } catch {
    /* ignore: fullscreen is an enhancement, not a requirement */
  }
}

export function exitFullscreen(): void {
  if (!currentElement()) return
  try {
    const result = document.exitFullscreen ? document.exitFullscreen() : doc().webkitExitFullscreen?.()
    if (result instanceof Promise) result.catch(() => {})
  } catch {
    /* ignore */
  }
}

export function toggleFullscreen(): void {
  if (currentElement()) exitFullscreen()
  else enterFullscreen()
}

function subscribe(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange)
  document.addEventListener('webkitfullscreenchange', onChange)
  return () => {
    document.removeEventListener('fullscreenchange', onChange)
    document.removeEventListener('webkitfullscreenchange', onChange)
  }
}

export function useIsFullscreen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => currentElement() !== null,
    () => false,
  )
}
