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
  const days = getDateRange(16)

  const activityMap = new Map<string, number>()
  const workoutDates = new Set(workoutLogs.map((l) => l.logged_date))
  const mealDates = new Set(mealLogs.map((l) => l.logged_date))
  const bodyDates = new Set(bodyLogs.map((l) => l.logged_date))
  const habitDates = new Set(habitLogs.map((l) => l.logged_date))

  for (const day of days) {
    let count = 0
    if (workoutDates.has(day)) count++
    if (mealDates.has(day)) count++
    if (bodyDates.has(day)) count++
    if (habitDates.has(day)) count++
    activityMap.set(day, count)
  }

  // Pad to start on Monday
  const firstDay = new Date(days[0])
  const dayOfWeek = firstDay.getDay()
  const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1
  const padded = Array(mondayOffset).fill(null).concat(days)

  const DAYS_LABEL = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

  return (
    <div>
      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {DAYS_LABEL.map((d, i) => (
          <div key={i} className="text-center text-[10px] text-zinc-600">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {padded.map((day, i) => {
          if (!day) return <div key={`pad-${i}`} className="aspect-square rounded-sm" />
          const count = activityMap.get(day) ?? 0
          const today = new Date().toISOString().split('T')[0]
          const isToday = day === today
          return (
            <div
              key={day}
              title={`${day}: ${count} type${count !== 1 ? 's' : ''} logged`}
              className={`aspect-square rounded-sm ${CELL_COLORS[count]} ${isToday ? 'ring-1 ring-green-400' : ''}`}
            />
          )
        })}
      </div>
    </div>
  )
}
