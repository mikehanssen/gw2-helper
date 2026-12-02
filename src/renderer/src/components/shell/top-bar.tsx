import { useLayoutEffect, useRef } from 'react'
import { RefreshCw } from 'lucide-react'
import { ItemSearch } from '@renderer/components/search/item-search.tsx'
import { NextWorldBoss } from '@renderer/components/shell/next-world-boss.tsx'
import { ResetTimers } from '@renderer/components/shell/reset-timers.tsx'
import { UpdatePill } from '@renderer/components/shell/update-pill.tsx'
import { syncLabel } from '@renderer/lib/sync-label.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useSession } from '@renderer/session/session-context.tsx'
import { useSync } from '@renderer/sync/sync-context.tsx'
import { findSet } from '@shared/legendary/sets/index.ts'

function Breadcrumb({ setTitle }: Readonly<{ setTitle: string }>) {
  const { navigate } = useNavigation()
  return (
    <nav aria-label="Breadcrumb" className="breadcrumb">
      <button type="button" onClick={() => navigate({ name: 'home' })}>
        Goals
      </button>
      <span aria-hidden="true">/</span>
      <span>Legendary armor</span>
      <span aria-hidden="true">/</span>
      <span className="breadcrumb-current" aria-current="page">
        {setTitle}
      </span>
    </nav>
  )
}

/** Publishes the bar's height as `--top-bar-height` so sticky page elements can sit below it. */
function useTopBarHeight() {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => root.style.setProperty('--top-bar-height', `${element.offsetHeight}px`))
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--top-bar-height')
    }
  }, [])
  return ref
}

export function TopBar() {
  const { route } = useNavigation()
  const { activeAccount } = useSession()
  const { status, lastSyncedAt, sync } = useSync()
  const now = useNow()
  const isGoal = route.name === 'goal'
  const ref = useTopBarHeight()

  return (
    <div className="top-bar" ref={ref}>
      {isGoal && <Breadcrumb setTitle={findSet(route.setId).title} />}
      {/* Keyed so switching accounts never shows the previous account's items. */}
      {activeAccount && <ItemSearch key={activeAccount.id} accountId={activeAccount.id} />}
      <div className="top-bar-spacer" />
      <UpdatePill />
      <NextWorldBoss />
      {isGoal ? <span className="top-bar-status">{syncLabel(status, lastSyncedAt, now)}</span> : <ResetTimers />}
      <button type="button" className="btn btn--secondary" onClick={sync} disabled={status === 'loading'}>
        <RefreshCw size={16} strokeWidth={2} aria-hidden="true" className={status === 'loading' ? 'spin' : undefined} />
        {status === 'loading' ? 'Syncing' : 'Sync'}
      </button>
    </div>
  )
}
