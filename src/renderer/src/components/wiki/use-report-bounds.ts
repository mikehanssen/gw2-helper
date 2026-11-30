import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import type { WikiBounds } from '@shared/wiki.ts'

/**
 * Keeps the native wiki view glued to `ref`'s box. The view is drawn by Electron above the page,
 * so every resize, scroll or layout shift has to be reported back to the main process.
 */
export function useReportBounds(ref: RefObject<HTMLElement | null>, isActive: boolean): void {
  useLayoutEffect(() => {
    const element = ref.current
    if (!element || !isActive) return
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
  }, [ref, isActive])
}
