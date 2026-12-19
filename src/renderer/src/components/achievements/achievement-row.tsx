import { useState } from 'react'
import { BookOpen, ChevronDown, ChevronRight } from 'lucide-react'
import { AchievementObjectives } from '@renderer/components/achievements/achievement-objectives.tsx'
import { TrackButton } from '@renderer/components/achievements/track-button.tsx'
import { NoteEditor } from '@renderer/components/notes/note-editor.tsx'
import { ProgressBar } from '@renderer/components/ui/progress-bar.tsx'
import { WikiLink } from '@renderer/components/wiki/wiki-link.tsx'
import { formatGold } from '@renderer/lib/format.ts'
import { earnedPoints, formatRequirement, isAchievementDone, tierProgress, totalPoints } from '@shared/achievements.ts'
import type { Achievement, AchievementProgressEntry } from '@shared/achievements.ts'
import { achievementNoteKey } from '@shared/notes.ts'
import { toWikiSearchPath } from '@shared/wiki.ts'

interface AchievementRowProps {
  achievement: Achievement
  entry: AchievementProgressEntry | undefined
  /** Category icon, used because most achievements have no icon of their own. */
  fallbackIcon: string | null
  /** Shown above the name in search results, where rows come from many categories. */
  categoryName?: string
  isHighlighted?: boolean
  /** AP the next tier awards; shown in the "Almost done" view. */
  nextTierPoints?: number
}

type Reward = Achievement['rewards'][number]

function rewardLabel(reward: Readonly<Reward>): string {
  switch (reward.type) {
    case 'Coins':
      return formatGold(reward.count ?? 0)
    case 'Mastery':
      return reward.region ? `${reward.region} mastery point` : 'Mastery point'
    case 'Item':
      return (reward.count ?? 1) > 1 ? `Item reward ×${reward.count}` : 'Item reward'
    default:
      return reward.type
  }
}

export function achievementRowId(achievementId: number): string {
  return `achievement-${achievementId}`
}

export function AchievementRow({
  achievement,
  entry,
  fallbackIcon,
  categoryName,
  isHighlighted = false,
  nextTierPoints
}: Readonly<AchievementRowProps>) {
  const [isExpanded, setIsExpanded] = useState(false)
  const isDone = isAchievementDone(entry)
  const isLocked = entry?.isUnlocked === false || (!entry && achievement.flags.includes('RequiresUnlock'))
  const tiers = tierProgress(achievement, entry)
  const icon = achievement.icon ?? fallbackIcon
  const objectivesDone = isDone ? achievement.bits.length : (entry?.bits.length ?? 0)
  const className = [
    'achievement-row',
    isDone ? 'achievement-row--done' : '',
    isLocked || achievement.flags.includes('Hidden') ? 'achievement-row--muted' : '',
    isHighlighted ? 'achievement-row--highlighted' : ''
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <li id={achievementRowId(achievement.id)} className={className}>
      <div className="achievement-row-main">
        {icon ? (
          <img src={icon} alt="" width={44} height={44} loading="lazy" className="achievement-icon" />
        ) : (
          <span className="achievement-icon" aria-hidden="true" />
        )}
        <div className="achievement-body">
          {categoryName && <div className="faint small">{categoryName}</div>}
          <h3 className="achievement-name">
            {achievement.name}
            <WikiLink
              path={toWikiSearchPath(achievement.name)}
              className="achievement-wiki"
              ariaLabel={`Open ${achievement.name} on the wiki`}
            >
              <BookOpen size={14} strokeWidth={2} aria-hidden="true" />
            </WikiLink>
          </h3>
          {achievement.requirement && <p className="achievement-requirement">{formatRequirement(achievement, tiers)}</p>}
          {isLocked && achievement.lockedText && <p className="achievement-locked">{achievement.lockedText}</p>}
          {achievement.description && <p className="achievement-lore">{achievement.description}</p>}
          {achievement.rewards.length > 0 && (
            <ul className="achievement-rewards" aria-label="Rewards">
              {achievement.rewards.map((reward, index) => (
                <li key={index} className="chip chip--muted">
                  {rewardLabel(reward)}
                </li>
              ))}
            </ul>
          )}
          <NoteEditor noteKey={achievementNoteKey(achievement.id)} subject={achievement.name} />
        </div>
        <div className="achievement-stats">
          <span className="achievement-points">
            {earnedPoints(achievement, entry)} / {totalPoints(achievement)} AP
          </span>
          {tiers.tiersTotal > 1 && (
            <span className="faint small">
              {tiers.tiersReached} / {tiers.tiersTotal} tiers
            </span>
          )}
          {!isDone && tiers.max > 0 && (
            <>
              <ProgressBar value={tiers.current} max={tiers.max} size={4} label={`${achievement.name} progress`} />
              <span className="faint small">
                {tiers.current.toLocaleString()} / {tiers.max.toLocaleString()}
              </span>
            </>
          )}
          {nextTierPoints !== undefined && nextTierPoints > 0 && (
            <span className="faint small">+{nextTierPoints} AP next tier</span>
          )}
          {entry && entry.repeated > 0 && <span className="faint small">Repeated {entry.repeated}×</span>}
        </div>
        <TrackButton achievementId={achievement.id} achievementName={achievement.name} />
      </div>
      {achievement.bits.length > 0 && (
        <button
          type="button"
          className="link-button achievement-toggle"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((value) => !value)}
        >
          {isExpanded ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
          {objectivesDone} / {achievement.bits.length} objectives
        </button>
      )}
      {isExpanded && <AchievementObjectives achievement={achievement} entry={entry} />}
    </li>
  )
}
