import { useNavigate } from 'react-router-dom'
import AppShell from '../components/layout/AppShell'
import Card from '../components/ui/Card'
import ActivityHeatmap from '../components/heatmap/ActivityHeatmap'
import HabitRow from '../components/logging/HabitRow'
import { useProfile } from '../hooks/useProfile'
import { useWorkoutLogs } from '../hooks/useWorkoutLogs'
import { useMealLogs } from '../hooks/useMealLogs'
import { useBodyLogs } from '../hooks/useBodyLogs'
import { useHabitLogs } from '../hooks/useHabitLogs'
import { getRank } from '../types/database'

const HABITS = [
  { habit: 'water', label: '2L water', emoji: '💧' },
  { habit: 'sleep', label: '7+ hours sleep', emoji: '😴' },
  { habit: 'steps', label: '8k steps', emoji: '🚶' },
  { habit: 'supplements', label: 'Supplements', emoji: '💊' },
]

export default function DashboardPage() {
  const navigate = useNavigate()
  const { profile, loading: profileLoading } = useProfile()
  const { logs: workoutLogs } = useWorkoutLogs()
  const { logs: mealLogs } = useMealLogs()
  const { logs: bodyLogs } = useBodyLogs()
  const { logs: habitLogs, todayHabits, logHabit, unlogHabit } = useHabitLogs()

  if (profileLoading || !profile) {
    return (
      <AppShell title="Repd" showSignOut>
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </AppShell>
    )
  }

  const rank = getRank(profile.xp_total)
  const xpProgress = rank.nextXp
    ? ((profile.xp_total - (rank.nextXp - (rank.label === 'Newbie' ? 500 : rank.label === 'Regular' ? 1000 : rank.label === 'Consistent' ? 2500 : 6000))) /
        (rank.label === 'Newbie' ? 500 : rank.label === 'Regular' ? 1000 : rank.label === 'Consistent' ? 2500 : 6000)) * 100
    : 100

  async function handleHabitToggle(habit: string) {
    if (todayHabits.includes(habit)) {
      await unlogHabit(habit)
    } else {
      await logHabit(habit)
    }
  }

  return (
    <AppShell title="Repd" streak={profile.streak_days} xp={profile.xp_total} showSignOut>
      <div className="space-y-4">
        {/* XP / Rank card */}
        <Card>
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-xs text-zinc-400 uppercase tracking-wide">Rank</p>
              <p className="text-xl font-black text-white">{rank.label}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-zinc-400">Total XP</p>
              <p className="text-2xl font-black text-green-400">{profile.xp_total.toLocaleString()}</p>
            </div>
          </div>
          {rank.next && (
            <>
              <div className="w-full bg-zinc-800 rounded-full h-2 mb-1">
                <div
                  className="bg-green-500 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, xpProgress))}%` }}
                />
              </div>
              <p className="text-xs text-zinc-500">
                {rank.nextXp! - profile.xp_total} XP to {rank.next}
              </p>
            </>
          )}
        </Card>

        {/* Activity heatmap */}
        <Card>
          <p className="text-xs text-zinc-400 uppercase tracking-wide mb-3">Activity — last 16 weeks</p>
          <ActivityHeatmap
            workoutLogs={workoutLogs}
            mealLogs={mealLogs}
            bodyLogs={bodyLogs}
            habitLogs={habitLogs}
          />
        </Card>

        {/* Quick log */}
        <div>
          <p className="text-xs text-zinc-400 uppercase tracking-wide mb-2">Quick log</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Workout', emoji: '🏋️', to: '/workout' },
              { label: 'Meal', emoji: '🍽️', to: '/meal' },
              { label: 'Body', emoji: '📊', to: '/body' },
            ].map(({ label, emoji, to }) => (
              <button
                key={to}
                onClick={() => navigate(to)}
                className="flex flex-col items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-3 min-h-[64px] hover:border-green-500/50 hover:bg-zinc-800 transition-colors"
              >
                <span className="text-2xl">{emoji}</span>
                <span className="text-xs text-zinc-300 font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Today's habits */}
        <div>
          <p className="text-xs text-zinc-400 uppercase tracking-wide mb-2">Today's habits</p>
          <div className="space-y-2">
            {HABITS.map(({ habit, label, emoji }) => (
              <HabitRow
                key={habit}
                habit={habit}
                label={label}
                emoji={emoji}
                checked={todayHabits.includes(habit)}
                onToggle={handleHabitToggle}
              />
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
