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
  const { todayLogs: todayMeals, todayProtein, todayCalories, todayFat, todaySugar, refetch: refetchMeals } = useMealLogs()
  const { logs: workoutLogs, refetch: refetchWorkouts } = useWorkoutLogs(startOfWeek(), today())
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
      fat_target: profile.fat_target ?? 65,
      sugar_target: profile.sugar_target ?? 50,
      weight_kg: profile.weight_kg,
      weekly_workout_goal: profile.weekly_workout_goal,
      split: profile.split ?? 'not set',
      streak_days: profile.streak_days,
      challenge: activeChallenge?.goal_description ?? null,
      todayMeals: todayMeals.map((m) => ({
        id: m.id,
        name: m.name,
        meal_type: m.meal_type,
        calories: m.calories,
        protein_g: m.protein_g,
        carbs_g: m.carbs_g,
        fat_g: m.fat_g,
      })),
      todayProtein,
      todayCalories,
      todayFat,
      todaySugar,
      todayWorkout: todayWorkout
        ? {
            id: todayWorkout.id,
            name: todayWorkout.name,
            split_type: todayWorkout.split_type,
            exercises: todayWorkout.exercises,
            duration_min: todayWorkout.duration_min,
          }
        : null,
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
          <ChatWindow
          coachContext={coachContext}
          onDataChange={() => { refetchMeals(); refetchWorkouts() }}
        />
        </Card>
      </div>
    </AppShell>
  )
}
