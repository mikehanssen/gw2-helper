import { useEffect, useState } from 'react'
import { StatusCircle } from '@renderer/components/ui/status-circle.tsx'
import { toErrorMessage } from '@renderer/session/to-error-message.ts'
import { unwrap } from '@renderer/session/unwrap.ts'
import type { Achievement, AchievementProgressEntry, ObjectiveNames } from '@shared/achievements.ts'

interface AchievementObjectivesProps {
  achievement: Achievement
  entry: AchievementProgressEntry | undefined
}

/** Fetches item, skin and mini names when first shown; Text objectives need no lookup. */
function useObjectiveNames(achievement: Readonly<Achievement>) {
  const hasLookups = achievement.bits.some((bit) => bit.id !== null)
  const [names, setNames] = useState<ObjectiveNames>({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!hasLookups) return
    let isCurrent = true
    window.gwHelper.achievements
      .getObjectiveNames(achievement.id)
      .then((result) => {
        if (isCurrent) setNames(unwrap(result))
      })
      .catch((caught: unknown) => {
        if (isCurrent) setError(toErrorMessage(caught))
      })
    return () => {
      isCurrent = false
    }
  }, [achievement.id, hasLookups])

  return { names, error }
}

type Bit = Achievement['bits'][number]

function objectiveLabel(bit: Readonly<Bit>, resolvedName: string | undefined): string {
  if (bit.text) return bit.text
  if (resolvedName) return resolvedName
  // The API lists some objectives as empty placeholders without a type.
  if (bit.type === '') return 'Hidden objective'
  return bit.id === null ? bit.type : `${bit.type} #${bit.id}`
}

export function AchievementObjectives({ achievement, entry }: Readonly<AchievementObjectivesProps>) {
  const { names, error } = useObjectiveNames(achievement)
  const doneBits = new Set(entry?.bits ?? [])

  return (
    <div className="achievement-objectives">
      {error && (
        <p className="error-text small" role="alert">
          Could not load objective names: {error}
        </p>
      )}
      <ul className="achievement-objective-list">
        {achievement.bits.map((bit, index) => {
          const resolved = names[String(index)]
          const label = objectiveLabel(bit, resolved?.name)
          const isDone = (entry?.isDone ?? false) || doneBits.has(index)
          return (
            <li key={index} className={isDone ? 'achievement-objective achievement-objective--done' : 'achievement-objective'}>
              <StatusCircle status={isDone ? 'done' : 'todo'} />
              {resolved?.icon && <img src={resolved.icon} alt="" width={24} height={24} loading="lazy" />}
              <span>{label}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
