import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import type { WikiBounds } from '@shared/wiki.ts'

const HIDDEN_BOUNDS: WikiBounds = { x: 0, y: 0, width: 0, height: 0 }

/**
 * Keeps the native wiki view glued to `ref`'s box. The view is drawn by Electron above the page,
 * so every resize, scroll or layout shift has to be reported back to the main process. While `isHidden`
 * the view shrinks to nothing, so HTML overlays (the search palette) are not drawn underneath it.
 */
export function useReportBounds(ref: RefObject<HTMLElement | null>, isActive: boolean, isHidden = false): void {
  useLayoutEffect(() => {
    const element = ref.current
    if (!element || !isActive) return
    if (isHidden) {
      void window.gwHelper.wiki.setBounds(HIDDEN_BOUNDS)
      return
    }
    let frame = 0
    let last = ''

    const report = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const rect = element.getBoundingClientRect()
        const bounds: WikiBounds = {
          x: Math.max(0, Math.round(rect.left)),
          y: Math.max(0, Math.round(rect.top)),
          width: Math.max(0, Math.round(rect.width)),
          height: Math.max(0, Math.round(rect.height))
        }
        const key = JSON.stringify(bounds)
        if (key === last) return
        last = key
        void window.gwHelper.wiki.setBounds(bounds)
      })
    }

    const observer = new ResizeObserver(report)
    observer.observe(element)
    observer.observe(document.body)
    window.addEventListener('resize', report)
    window.addEventListener('scroll', report, true)
    report()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', report)
      window.removeEventListener('scroll', report, true)
    }
  }, [ref, isActive, isHidden])
}
