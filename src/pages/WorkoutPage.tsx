import { useState } from 'react'
import AppShell from '../components/layout/AppShell'
import Card from '../components/ui/Card'
import WorkoutForm from '../components/logging/WorkoutForm'
import { useWorkoutLogs } from '../hooks/useWorkoutLogs'
import { useProfile } from '../hooks/useProfile'
import type { Exercise } from '../types/database'

export default function WorkoutPage() {
  const { profile } = useProfile()
  const { logs, refetch } = useWorkoutLogs()
  const [showForm, setShowForm] = useState(false)

  async function handleSuccess() {
    setShowForm(false)
    await refetch()
  }

  return (
    <AppShell title="Workout" streak={profile?.streak_days} xp={profile?.xp_total}>
      <div className="space-y-4">
        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="w-full py-4 border-2 border-dashed border-zinc-700 rounded-xl text-zinc-400 hover:border-green-500/50 hover:text-green-400 transition-colors text-sm font-medium"
          >
            + Log today's workout
          </button>
        ) : (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-white">New workout</h2>
              <button onClick={() => setShowForm(false)} className="text-zinc-500 hover:text-zinc-300 text-sm">
                Cancel
              </button>
            </div>
            <WorkoutForm onSuccess={handleSuccess} />
          </Card>
        )}

        {logs.length > 0 && (
          <div>
            <p className="text-xs text-zinc-400 uppercase tracking-wide mb-2">History</p>
            <div className="space-y-2">
              {logs.map((log) => (
                <Card key={log.id} className="space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-white">{log.name}</p>
                      <p className="text-xs text-zinc-500 capitalize">{log.split_type} · {log.logged_date}</p>
                    </div>
                    <span className="text-xs text-green-400 font-bold">+{log.xp_earned} XP</span>
                  </div>
                  {(log.exercises as Exercise[]).length > 0 && (
                    <div className="text-xs text-zinc-400 space-y-0.5">
                      {(log.exercises as Exercise[]).map((ex, i) => (
                        <p key={i}>{ex.name} — {ex.sets}×{ex.reps} @ {ex.weight_kg}kg</p>
                      ))}
                    </div>
                  )}
                  {log.duration_min && (
                    <p className="text-xs text-zinc-500">{log.duration_min} min</p>
                  )}
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
