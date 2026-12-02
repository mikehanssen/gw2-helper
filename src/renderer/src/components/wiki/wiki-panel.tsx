import { useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, ExternalLink, LoaderCircle, X } from 'lucide-react'
import { useReportBounds } from '@renderer/components/wiki/use-report-bounds.ts'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'

const WIDTH_STORAGE_KEY = 'gw-helper.wiki-panel-width'
const DEFAULT_WIDTH = 520
const MIN_WIDTH = 320
/** Always leave room for the app's own content next to the panel. */
const MIN_APP_WIDTH = 480
const KEYBOARD_STEP = 32

function clampWidth(width: number): number {
  return Math.round(Math.min(Math.max(width, MIN_WIDTH), Math.max(MIN_WIDTH, window.innerWidth - MIN_APP_WIDTH)))
}

function readStoredWidth(): number {
  try {
    const stored = Number(window.localStorage.getItem(WIDTH_STORAGE_KEY))
    return Number.isFinite(stored) && stored > 0 ? stored : DEFAULT_WIDTH
  } catch {
    return DEFAULT_WIDTH
  }
}

function storeWidth(width: number): void {
  try {
    window.localStorage.setItem(WIDTH_STORAGE_KEY, String(width))
  } catch {
    // Width is a convenience; losing it only resets the panel to its default size.
  }
}

export function WikiPanel() {
  const { state, isOpen, close, isObscured } = useWiki()
  const [width, setWidth] = useState(() => clampWidth(readStoredWidth()))
  const hostRef = useRef<HTMLDivElement>(null)
  useReportBounds(hostRef, isOpen, isObscured)

  if (!isOpen) return null
  const wiki = window.gwHelper.wiki

  function startResize(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    const startX = event.clientX
    const startWidth = width
    const target = event.currentTarget
    let latest = width
    const onMove = (move: globalThis.PointerEvent) => {
      latest = clampWidth(startWidth + (startX - move.clientX))
      setWidth(latest)
    }
    const onUp = (up: globalThis.PointerEvent) => {
      target.releasePointerCapture(up.pointerId)
      target.removeEventListener('pointermove', onMove)
      target.removeEventListener('pointerup', onUp)
      storeWidth(latest)
    }
    target.addEventListener('pointermove', onMove)
    target.addEventListener('pointerup', onUp)
  }

  function resizeWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    const delta = event.key === 'ArrowLeft' ? KEYBOARD_STEP : event.key === 'ArrowRight' ? -KEYBOARD_STEP : 0
    if (delta === 0) return
    event.preventDefault()
    const next = clampWidth(width + delta)
    setWidth(next)
    storeWidth(next)
  }

  return (
    <aside className="wiki-panel" style={{ width }} aria-label="Guild Wars 2 Wiki">
      <div
        className="wiki-resizer"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize wiki panel"
        aria-valuenow={width}
        aria-valuemin={MIN_WIDTH}
        tabIndex={0}
        onPointerDown={startResize}
        onKeyDown={resizeWithKeyboard}
      />
      <div className="wiki-toolbar">
        <button type="button" className="icon-button" aria-label="Back" disabled={!state.canGoBack} onClick={() => void wiki.back()}>
          <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Forward"
          disabled={!state.canGoForward}
          onClick={() => void wiki.forward()}
        >
          <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
        </button>
        <span className="wiki-title" title={state.url ?? undefined}>
          {state.isLoading && <LoaderCircle size={14} strokeWidth={2} className="spin" aria-label="Loading" />}
          {state.title || 'Guild Wars 2 Wiki'}
        </span>
        <button
          type="button"
          className="icon-button"
          aria-label="Open in browser"
          title="Open in browser"
          onClick={() => void wiki.openInBrowser()}
        >
          <ExternalLink size={16} strokeWidth={2} aria-hidden="true" />
        </button>
        <button type="button" className="icon-button" aria-label="Close wiki" onClick={close}>
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      {/* The wiki itself is a native view that Electron draws exactly over this box. */}
      <div ref={hostRef} className="wiki-host">
        <span className="muted small">Loading the wiki…</span>
      </div>
    </aside>
  )
}
