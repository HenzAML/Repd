import type { WorkoutLog, MealLog, BodyLog, HabitLog } from '../../types/database'

interface Props {
  workoutLogs: WorkoutLog[]
  mealLogs: MealLog[]
  bodyLogs: BodyLog[]
  habitLogs: HabitLog[]
}

const CELL_COLORS = [
  'bg-zinc-800',
  'bg-green-900',
  'bg-green-700',
  'bg-green-500',
  'bg-green-400',
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun']
const WEEKS = 26

function getDateRange(weeks: number): string[] {
  const days: string[] = []
  const end = new Date()
  end.setHours(0, 0, 0, 0)
  const start = new Date(end)
  start.setDate(start.getDate() - weeks * 7 + 1)
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    days.push(d.toISOString().split('T')[0])
  }
  return days
}

export default function ActivityHeatmap({ workoutLogs, mealLogs, bodyLogs, habitLogs }: Props) {
  const days = getDateRange(WEEKS)
  const today = new Date().toISOString().split('T')[0]

  const workoutDates = new Set(workoutLogs.map((l) => l.logged_date))
  const mealDates = new Set(mealLogs.map((l) => l.logged_date))
  const bodyDates = new Set(bodyLogs.map((l) => l.logged_date))
  const habitDates = new Set(habitLogs.map((l) => l.logged_date))

  const activityMap = new Map<string, number>()
  for (const day of days) {
    let count = 0
    if (workoutDates.has(day)) count++
    if (mealDates.has(day)) count++
    if (bodyDates.has(day)) count++
    if (habitDates.has(day)) count++
    activityMap.set(day, count)
  }

  // Pad start to Monday so grid-flow-col aligns days correctly
  const firstDay = new Date(days[0])
  const dayOfWeek = firstDay.getDay()
  const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1
  const padded: (string | null)[] = [...Array(mondayOffset).fill(null), ...days]

  // Month labels: one label per week-column where the month changes
  const weekCount = Math.ceil(padded.length / 7)
  const monthLabels: (string | null)[] = Array(weekCount).fill(null)
  let lastMonth = -1
  for (let w = 0; w < weekCount; w++) {
    for (let d = 0; d < 7; d++) {
      const day = padded[w * 7 + d]
      if (day) {
        const month = new Date(day).getMonth()
        if (month !== lastMonth) {
          monthLabels[w] = MONTHS[month]
          lastMonth = month
        }
        break
      }
    }
  }

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-2 min-w-max">
        {/* Day-of-week labels */}
        <div className="flex flex-col justify-around pt-5 pb-0">
          {DAY_LABELS.map((label, i) => (
            <span key={i} className="text-[10px] text-zinc-600 leading-none h-3 flex items-center">{label}</span>
          ))}
        </div>

        {/* Grid */}
        <div>
          {/* Month labels */}
          <div className="flex gap-0.5 mb-1 h-4">
            {monthLabels.map((label, i) => (
              <div key={i} className="w-3 text-[10px] text-zinc-500 whitespace-nowrap">
                {label ?? ''}
              </div>
            ))}
          </div>

          {/* Cells: grid-flow-col makes items fill column by column (week by week) */}
          <div
            className="grid grid-rows-7 grid-flow-col gap-0.5"
          >
            {padded.map((day, i) => {
              if (!day) return <div key={`pad-${i}`} className="w-3 h-3" />
              const count = activityMap.get(day) ?? 0
              const isToday = day === today
              return (
                <div
                  key={day}
                  title={`${day}: ${count} activit${count !== 1 ? 'ies' : 'y'} logged`}
                  className={`w-3 h-3 rounded-sm ${CELL_COLORS[count]} ${isToday ? 'ring-1 ring-offset-1 ring-offset-zinc-950 ring-green-400' : ''}`}
                />
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
