import type { AccountSummary, CategorySummary } from '@shared/achievements.ts'

function percent(done: number, total: number): string {
  return total === 0 ? '0%' : `${((done / total) * 100).toFixed(2)}%`
}

function Stat({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="card achievement-stat">
      <div className="faint small">{label}</div>
      <div className="achievement-stat-value">{value}</div>
    </div>
  )
}

/** Account-wide totals: AP split into permanent and daily/monthly, like gw2efficiency. */
export function AchievementAccountSummary({ summary }: Readonly<{ summary: AccountSummary }>) {
  const earned = summary.permanent.earned + (summary.dailyMonthly?.earned ?? 0)
  const total = summary.permanent.total + (summary.dailyMonthly?.total ?? 0)
  return (
    <section className="achievement-stats-row" aria-label="Achievement totals">
      <Stat label="Achievement points" value={`${earned.toLocaleString()} / ${total.toLocaleString()}`} />
      <Stat
        label="Completed"
        value={`${summary.completed.toLocaleString()} / ${summary.total.toLocaleString()} (${percent(summary.completed, summary.total)})`}
      />
      <Stat
        label="Permanent"
        value={`${summary.permanent.earned.toLocaleString()} / ${summary.permanent.total.toLocaleString()}`}
      />
      {summary.dailyMonthly && (
        <Stat
          label="Daily & Monthly"
          value={`${summary.dailyMonthly.earned.toLocaleString()} / ${summary.dailyMonthly.total.toLocaleString()}`}
        />
      )}
    </section>
  )
}

interface CategoryHeaderProps {
  name: string
  icon: string | null
  description: string
  summary: CategorySummary
}

export function AchievementCategoryHeader({ name, icon, description, summary }: Readonly<CategoryHeaderProps>) {
  return (
    <header className="achievement-category-header">
      <div className="achievement-category-title">
        {icon && <img src={icon} alt="" width={40} height={40} />}
        <h2 className="page-title">{name}</h2>
      </div>
      {description && <p className="muted">{description}</p>}
      <p className="achievement-category-counts">
        <span>
          {summary.completed} / {summary.total} completed ({percent(summary.completed, summary.total)})
        </span>
        <span>
          {summary.points.earned.toLocaleString()} / {summary.points.total.toLocaleString()} AP
        </span>
        {summary.tiersTotal > 0 && (
          <span>
            {summary.tiersReached} / {summary.tiersTotal} tiers
          </span>
        )}
        {summary.objectivesTotal > 0 && (
          <span>
            {summary.objectivesDone} / {summary.objectivesTotal} objectives
          </span>
        )}
      </p>
    </header>
  )
}
