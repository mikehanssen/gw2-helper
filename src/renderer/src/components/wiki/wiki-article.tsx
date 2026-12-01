import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { prepareWikiHtml } from '@renderer/lib/wiki-html.ts'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { isWikiUrl } from '@shared/wiki.ts'

type ArticleState =
  | { status: 'loading'; path: string }
  | { status: 'ready'; path: string; content: DocumentFragment }
  | { status: 'error'; path: string; message: string }

/** Loads and sanitizes the article; tagged by path so switching items never shows the previous article. */
function useWikiArticle(path: string, attempt: number): ArticleState {
  const [state, setState] = useState<ArticleState>({ status: 'loading', path })

  useEffect(() => {
    let isCurrent = true
    setState({ status: 'loading', path })
    window.gwHelper.wiki
      .getArticle(path)
      .then((result) => {
        if (isCurrent) setState({ status: 'ready', path, content: prepareWikiHtml(unwrap(result).html) })
      })
      .catch((caught: unknown) => {
        if (isCurrent) setState({ status: 'error', path, message: toErrorMessage(caught) })
      })
    return () => {
      isCurrent = false
    }
  }, [path, attempt])

  return state.path === path ? state : { status: 'loading', path }
}

/**
 * The wiki article for `path`, shown inline. The sanitized fragment is mounted with DOM APIs (never
 * `dangerouslySetInnerHTML`), and every link click is intercepted: wiki links open in the wiki panel,
 * anything else is ignored.
 */
export function WikiArticle({ path }: Readonly<{ path: string }>) {
  const { open } = useWiki()
  const [attempt, setAttempt] = useState(0)
  const state = useWikiArticle(path, attempt)
  const containerRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (state.status !== 'ready' || !containerRef.current) return
    // Clone so a re-render never moves nodes out of the cached fragment.
    containerRef.current.replaceChildren(state.content.cloneNode(true))
  }, [state])

  if (state.status === 'loading') {
    return (
      <div className="wiki-article" aria-busy="true">
        <Skeleton count={3} height={16} />
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <p className="error-text small wiki-article-error" role="alert">
        Could not load the wiki article: {state.message}{' '}
        <button type="button" className="link-button" onClick={() => setAttempt((value) => value + 1)}>
          Try again
        </button>
      </p>
    )
  }

  return (
    <div
      ref={containerRef}
      className="wiki-article"
      onClick={(event) => {
        const anchor = event.target instanceof Element ? event.target.closest('a') : null
        if (!anchor) return
        event.preventDefault()
        if (isWikiUrl(anchor.href)) open(anchor.href)
      }}
    />
  )
}
