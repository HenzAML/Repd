import { useState } from 'react'
import AppShell from '../components/layout/AppShell'
import Card from '../components/ui/Card'
import MealForm from '../components/logging/MealForm'
import MealScanUpload from '../components/coach/MealScanUpload'
import { useMealLogs } from '../hooks/useMealLogs'
import { useProfile } from '../hooks/useProfile'
import type { MealScanResult } from '../lib/openrouter'

export default function MealPage() {
  const { profile } = useProfile()
  const { todayLogs, todayProtein, todayCalories, refetch } = useMealLogs()
  const [showForm, setShowForm] = useState(false)
  const [prefill, setPrefill] = useState<MealScanResult | undefined>()

  const proteinPct = profile ? Math.min(100, (todayProtein / profile.protein_target) * 100) : 0
  const calPct = profile ? Math.min(100, (todayCalories / profile.calories_target) * 100) : 0

  async function handleSuccess() {
    setShowForm(false)
    setPrefill(undefined)
    await refetch()
  }

  function handleScanResult(result: MealScanResult) {
    setPrefill(result)
    setShowForm(true)
  }

  return (
    <AppShell title="Meals" streak={profile?.streak_days} xp={profile?.xp_total}>
      <div className="space-y-4">
        {/* Macro progress */}
        <Card>
          <p className="text-xs text-zinc-400 uppercase tracking-wide mb-3">Today's macros</p>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-zinc-300">Protein</span>
                <span className="text-white font-mono">
                  {Math.round(todayProtein)}g / {profile?.protein_target ?? 150}g
                </span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-2">
                <div className="bg-green-500 h-2 rounded-full transition-all" style={{ width: `${proteinPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-zinc-300">Calories</span>
                <span className="text-white font-mono">
                  {todayCalories} / {profile?.calories_target ?? 2200} kcal
                </span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-2">
                <div className="bg-amber-500 h-2 rounded-full transition-all" style={{ width: `${calPct}%` }} />
              </div>
            </div>
          </div>
        </Card>

        {/* Scan / log */}
        {!showForm ? (
          <Card className="space-y-3">
            <p className="text-xs text-zinc-400 uppercase tracking-wide">Log meal</p>
            <MealScanUpload onResult={handleScanResult} />
            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-zinc-800" />
              <span className="text-xs text-zinc-500">or</span>
              <div className="flex-1 h-px bg-zinc-800" />
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="w-full py-2.5 border border-dashed border-zinc-700 rounded-xl text-zinc-400 hover:border-green-500/50 hover:text-green-400 transition-colors text-sm"
            >
              Enter manually
            </button>
          </Card>
        ) : (
          <Card>
            <h2 className="font-bold text-white mb-4">Log meal</h2>
            <MealForm
              prefill={prefill ? {
                name: prefill.dish_name,
                calories: prefill.calories,
                protein_g: prefill.protein_g,
                carbs_g: prefill.carbs_g,
                fat_g: prefill.fat_g,
              } : undefined}
              onSuccess={handleSuccess}
              onCancel={() => { setShowForm(false); setPrefill(undefined) }}
            />
          </Card>
        )}

        {todayLogs.length > 0 && (
          <div>
            <p className="text-xs text-zinc-400 uppercase tracking-wide mb-2">Today</p>
            <div className="space-y-2">
              {todayLogs.map((log) => (
                <Card key={log.id}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-white">{log.name}</p>
                      <p className="text-xs text-zinc-500 capitalize">{log.meal_type}</p>
                    </div>
                    <div className="text-right text-xs text-zinc-400 space-y-0.5">
                      <p className="text-white font-mono">{log.calories} kcal</p>
                      <p>P: {log.protein_g}g · C: {log.carbs_g}g · F: {log.fat_g}g</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
