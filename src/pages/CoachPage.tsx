import { useMemo } from 'react'
import AppShell from '../components/layout/AppShell'
import Card from '../components/ui/Card'
import ChatWindow from '../components/coach/ChatWindow'
import { useProfile } from '../hooks/useProfile'
import { useMealLogs } from '../hooks/useMealLogs'
import { useWorkoutLogs } from '../hooks/useWorkoutLogs'
import { useChallenges } from '../hooks/useChallenges'
import { useGroup } from '../hooks/useGroup'
import { today, startOfWeek } from '../types/database'
import type { CoachContext } from '../lib/openrouter'

export default function CoachPage() {
  const { profile } = useProfile()
  const { todayLogs: todayMeals, todayProtein, todayCalories } = useMealLogs()
  const { logs: workoutLogs } = useWorkoutLogs(startOfWeek(), today())
  const { group } = useGroup()
  const { challenges } = useChallenges(group?.id)

  const todayWorkout = workoutLogs.find((w) => w.logged_date === today())
  const weekWorkouts = workoutLogs.length
  const activeChallenge = challenges.find((c) => c.status === 'active')

  const coachContext: CoachContext | null = useMemo(() => {
    if (!profile) return null
    return {
      username: profile.username ?? 'there',
      goal: profile.goal ?? 'maintain',
      protein_target: profile.protein_target,
      calories_target: profile.calories_target,
      weight_kg: profile.weight_kg,
      weekly_workout_goal: profile.weekly_workout_goal,
      split: profile.split ?? 'not set',
      streak_days: profile.streak_days,
      challenge: activeChallenge?.goal_description ?? null,
      todayMeals: todayMeals.map((m) => ({ name: m.name })),
      todayProtein,
      todayCalories,
      todayWorkout: todayWorkout?.name ?? null,
      weekWorkouts,
    }
  }, [profile, todayMeals, todayProtein, todayCalories, todayWorkout, weekWorkouts, activeChallenge])

  if (!profile || !coachContext) {
    return (
      <AppShell title="Coach">
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell title="Coach" streak={profile.streak_days} xp={profile.xp_total}>
      <div className="space-y-4">
        {/* Context summary */}
        <Card>
          <div className="flex items-center gap-3">
            <div className="text-2xl">🤖</div>
            <div>
              <p className="text-sm font-semibold text-white">Your AI coach</p>
              <p className="text-xs text-zinc-400">
                {weekWorkouts}/{profile.weekly_workout_goal} workouts this week ·{' '}
                {Math.round(todayProtein)}/{profile.protein_target}g protein today
              </p>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col">
          <ChatWindow coachContext={coachContext} />
        </Card>
      </div>
    </AppShell>
  )
}
