import { useEffect, useState } from 'react'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { WikiInfobox } from '@renderer/components/wiki/wiki-infobox.tsx'
import { WikiMarkdown } from '@renderer/components/wiki/wiki-markdown.tsx'
import { prepareWikiHtml } from '@renderer/lib/wiki-html.ts'
import { toWikiMarkdown } from '@renderer/lib/wiki-markdown.ts'
import type { WikiMarkdownArticle } from '@renderer/lib/wiki-markdown.ts'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { isWikiUrl } from '@shared/wiki.ts'

type ArticleState =
  | { status: 'loading'; path: string }
  | { status: 'ready'; path: string; article: WikiMarkdownArticle }
  | { status: 'error'; path: string; message: string }

/** Loads, sanitizes and converts the article to markdown; tagged by path so switching items never shows the previous article. */
function useWikiArticle(path: string, attempt: number): ArticleState {
  const [state, setState] = useState<ArticleState>({ status: 'loading', path })

  useEffect(() => {
    let isCurrent = true
    setState({ status: 'loading', path })
    window.gwHelper.wiki
      .getArticle(path)
      .then((result) => {
        if (isCurrent) setState({ status: 'ready', path, article: toWikiMarkdown(prepareWikiHtml(unwrap(result).html)) })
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
 * The wiki article for `path`, shown inline as markdown with the infobox beside it. The wiki's HTML is
 * sanitized and converted to markdown first, so no wiki markup reaches the DOM. Every link click is
 * intercepted: wiki links open in the wiki panel, anything else is ignored.
 */
export function WikiArticle({ path }: Readonly<{ path: string }>) {
  const { open } = useWiki()
  const [attempt, setAttempt] = useState(0)
  const state = useWikiArticle(path, attempt)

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
      className="wiki-article"
      onClick={(event) => {
        const anchor = event.target instanceof Element ? event.target.closest('a') : null
        if (!anchor) return
        event.preventDefault()
        if (isWikiUrl(anchor.href)) open(anchor.href)
      }}
    >
      {state.article.infobox && <WikiInfobox infobox={state.article.infobox} />}
      <div className="wiki-article-body">
        <WikiMarkdown markdown={state.article.markdown} />
      </div>
    </div>
  )
}
