import { useCallback, useState } from 'react'
import { useAccountResource } from '@renderer/components/dashboard/use-account-resource.ts'
import type { AccountResourceFetcher, AccountResourceState } from '@renderer/components/dashboard/use-account-resource.ts'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import type { CharacterDetail, CharacterOverview, StoryJournal } from '@shared/characters.ts'
import type { MapCompletionState } from '@shared/ipc.ts'
import { withMapCompleted } from '@shared/map-completion-maps.ts'

const fetchOverview: AccountResourceFetcher<CharacterOverview> = (input) =>
  window.gwHelper.characters.getOverview(input)

const fetchMapCompletion: AccountResourceFetcher<MapCompletionState> = ({ accountId }) =>
  window.gwHelper.characters.getMapCompletion(accountId)

export function useCharacterOverview(accountId: string): AccountResourceState<CharacterOverview> {
  return useAccountResource(accountId, true, fetchOverview)
}

export function useCharacterDetail(accountId: string, characterName: string): AccountResourceState<CharacterDetail> {
  // Stable per character, which is what `useAccountResource` needs to avoid refetching every render.
  const fetcher = useCallback<AccountResourceFetcher<CharacterDetail>>(
    (input) => window.gwHelper.characters.getDetail({ ...input, characterName }),
    [characterName]
  )
  return useAccountResource(accountId, true, fetcher)
}

/** Only loads while `isEnabled`, since the quests call is separate and needs the `progression` scope. */
export function useStoryJournal(
  accountId: string,
  characterName: string,
  isEnabled: boolean
): AccountResourceState<StoryJournal> {
  const fetcher = useCallback<AccountResourceFetcher<StoryJournal>>(
    (input) => window.gwHelper.characters.getStoryJournal({ ...input, characterName }),
    [characterName]
  )
  return useAccountResource(accountId, isEnabled, fetcher)
}

export interface MapCompletionResource {
  completion: MapCompletionState | null
  error: string | null
  setCompleted: (characterName: string, mapId: number, isCompleted: boolean) => void
}

/** Hand-ticked maps with optimistic updates; a failed save rolls back and reports the error. */
export function useMapCompletion(accountId: string): MapCompletionResource {
  const resource = useAccountResource(accountId, true, fetchMapCompletion)
  // Tagged with its account so a switch never shows another account's ticks.
  const [saved, setSaved] = useState<{ accountId: string; data: MapCompletionState } | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const completion = saved?.accountId === accountId ? saved.data : resource.data

  const setCompleted = useCallback(
    (characterName: string, mapId: number, isCompleted: boolean) => {
      const previous = completion ?? {}
      const optimistic = {
        ...previous,
        [characterName]: withMapCompleted(previous[characterName] ?? [], mapId, isCompleted)
      }
      setSaved({ accountId, data: optimistic })
      setSaveError(null)
      window.gwHelper.characters
        .setMapCompleted({ accountId, characterName, mapId, isCompleted })
        .then((result) => setSaved({ accountId, data: unwrap(result) }))
        .catch((caught: unknown) => {
          setSaved({ accountId, data: previous })
          setSaveError(toErrorMessage(caught))
        })
    },
    [accountId, completion]
  )

  return { completion, error: saveError ?? resource.error, setCompleted }
}
