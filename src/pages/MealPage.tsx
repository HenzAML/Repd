import { useState } from 'react'
import AppShell from '../components/layout/AppShell'
import Card from '../components/ui/Card'
import MealForm from '../components/logging/MealForm'
import MealScanUpload from '../components/coach/MealScanUpload'
import { useMealLogs } from '../hooks/useMealLogs'
import { useProfile } from '../hooks/useProfile'
import type { MealLog } from '../types/database'
import type { MealScanResult } from '../lib/openrouter'

export default function MealPage() {
  const { profile } = useProfile()
  const { todayLogs, todayProtein, todayCalories, todayFat, todaySugar, refetch } = useMealLogs()
  const [showForm, setShowForm] = useState(false)
  const [prefill, setPrefill] = useState<MealScanResult | undefined>()
  const [editingLog, setEditingLog] = useState<MealLog | null>(null)

  const proteinPct = profile ? Math.min(100, (todayProtein / profile.protein_target) * 100) : 0
  const calPct = profile ? Math.min(100, (todayCalories / profile.calories_target) * 100) : 0
  const fatPct = profile ? Math.min(100, (todayFat / (profile.fat_target || 65)) * 100) : 0
  const sugarPct = profile ? Math.min(100, (todaySugar / (profile.sugar_target || 50)) * 100) : 0
  const fatOver = profile ? todayFat > (profile.fat_target || 65) : false
  const sugarOver = profile ? todaySugar > (profile.sugar_target || 50) : false

  async function handleSuccess() {
    setShowForm(false)
    setPrefill(undefined)
    await refetch()
  }

  async function handleEditSuccess() {
    setEditingLog(null)
    await refetch()
  }

  function handleScanResult(result: MealScanResult) {
    setPrefill(result)
    setShowForm(true)
    setEditingLog(null)
  }

  function startEdit(log: MealLog) {
    setEditingLog(log)
    setShowForm(false)
    setPrefill(undefined)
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
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-zinc-300">Fat</span>
                <span className={`font-mono ${fatOver ? 'text-orange-400' : 'text-white'}`}>
                  {Math.round(todayFat)}g / {profile?.fat_target ?? 65}g
                </span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${fatOver ? 'bg-orange-500' : 'bg-orange-400'}`}
                  style={{ width: `${fatPct}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-zinc-300">Sugar</span>
                <span className={`font-mono ${sugarOver ? 'text-rose-400' : 'text-white'}`}>
                  {Math.round(todaySugar)}g / {profile?.sugar_target ?? 50}g
                </span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${sugarOver ? 'bg-rose-500' : 'bg-rose-400'}`}
                  style={{ width: `${sugarPct}%` }}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Edit form */}
        {editingLog && (
          <Card>
            <h2 className="font-bold text-white mb-4">Edit meal</h2>
            <MealForm
              editId={editingLog.id}
              prefill={{
                name: editingLog.name,
                meal_type: editingLog.meal_type,
                calories: editingLog.calories,
                protein_g: editingLog.protein_g,
                carbs_g: editingLog.carbs_g,
                fat_g: editingLog.fat_g,
              }}
              onSuccess={handleEditSuccess}
              onCancel={() => setEditingLog(null)}
            />
          </Card>
        )}

        {/* Scan / log */}
        {!editingLog && !showForm ? (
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
        ) : !editingLog ? (
          <Card>
            <h2 className="font-bold text-white mb-4">Log meal</h2>
            <MealForm
              prefill={prefill ? {
                name: prefill.dish_name,
                calories: prefill.calories,
                protein_g: prefill.protein_g,
                carbs_g: prefill.carbs_g,
                fat_g: prefill.fat_g,
                sugar_g: prefill.sugar_g,
              } : undefined}
              onSuccess={handleSuccess}
              onCancel={() => { setShowForm(false); setPrefill(undefined) }}
            />
          </Card>
        ) : null}

        {todayLogs.length > 0 && (
          <div>
            <p className="text-xs text-zinc-400 uppercase tracking-wide mb-2">Today</p>
            <div className="space-y-2">
              {todayLogs.map((log) => (
                <Card key={log.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate">{log.name}</p>
                      <p className="text-xs text-zinc-500 capitalize">{log.meal_type}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right text-xs text-zinc-400 space-y-0.5">
                        <p className="text-white font-mono">{log.calories} kcal</p>
                        <p>P: {log.protein_g}g · C: {log.carbs_g}g · F: {log.fat_g}g</p>
                      </div>
                      <button
                        onClick={() => startEdit(log)}
                        className="p-1.5 text-zinc-500 hover:text-zinc-200 transition-colors rounded-lg hover:bg-zinc-800"
                        aria-label="Edit meal"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-1.414.586H9v-2a2 2 0 01.586-1.414z" />
                        </svg>
                      </button>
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
