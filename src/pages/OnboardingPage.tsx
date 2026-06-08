import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Goal } from '../types/database'

const SPLITS = ['upper_lower', 'ppl', 'full_body', 'bro_split', 'other']
const GOALS: { value: Goal; label: string }[] = [
  { value: 'bulk', label: 'Bulk' },
  { value: 'cut', label: 'Cut' },
  { value: 'maintain', label: 'Maintain' },
]

function calcTargets(weightKg: number, heightCm: number, age: number, goal: Goal) {
  // Mifflin-St Jeor averaged across sexes
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 78
  const tdee = Math.round(bmr * 1.55)
  const calories = goal === 'bulk' ? tdee + 300 : goal === 'cut' ? tdee - 400 : tdee
  const protein = Math.round(weightKg * 2)
  return { protein, calories }
}

export default function OnboardingPage() {
  const navigate = useNavigate()
  const [goal, setGoal] = useState<Goal>('maintain')
  const [weightKg, setWeightKg] = useState('')
  const [heightCm, setHeightCm] = useState('')
  const [age, setAge] = useState('')
  const [split, setSplit] = useState('ppl')
  const [weeklyGoal, setWeeklyGoal] = useState('4')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const w = Number(weightKg)
  const h = Number(heightCm)
  const a = Number(age)
  const hasBody = w > 0 && h > 0 && a > 0
  const targets = hasBody ? calcTargets(w, h, a, goal) : null

  useEffect(() => {
    // recalculate whenever goal changes too
  }, [goal, weightKg, heightCm, age])

  async function handleSave() {
    if (!weightKg || isNaN(w) || w <= 0) { setError('Enter your current weight'); return }
    if (!heightCm || isNaN(h) || h <= 0) { setError('Enter your height'); return }
    if (!age || isNaN(a) || a <= 0) { setError('Enter your age'); return }
    setSaving(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error: err } = await supabase.from('profiles').update({
      goal,
      weight_kg: w,
      height_cm: h,
      age: a,
      protein_target: targets!.protein,
      calories_target: targets!.calories,
      split,
      weekly_workout_goal: Number(weeklyGoal),
    }).eq('id', user.id)
    if (err) { setError(err.message); setSaving(false); return }
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-black text-white">Set up your profile</h1>
          <p className="text-zinc-400 text-sm mt-1">Takes 30 seconds</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-4">
          {/* Goal */}
          <div>
            <label className="text-xs text-zinc-400 uppercase tracking-wide">Goal</label>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {GOALS.map((g) => (
                <button
                  key={g.value}
                  onClick={() => setGoal(g.value)}
                  className={`p-2 rounded-lg border text-sm font-medium transition-colors ${
                    goal === g.value
                      ? 'border-green-500 bg-green-500/10 text-green-400'
                      : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Weight */}
          <div>
            <label className="text-xs text-zinc-400 uppercase tracking-wide">Current weight (kg)</label>
            <input
              type="number"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="75"
              className="mt-1 w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-green-500"
            />
          </div>

          {/* Height + Age */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-zinc-400 uppercase tracking-wide">Height (cm)</label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="175"
                className="mt-1 w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-green-500"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 uppercase tracking-wide">Age</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="25"
                className="mt-1 w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-green-500"
              />
            </div>
          </div>

          {/* Recommended targets */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-zinc-400 uppercase tracking-wide">Daily targets</label>
              <span className="text-xs text-green-500">Auto-calculated</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2">
                <p className="text-xs text-zinc-500 mb-0.5">Protein</p>
                <p className="text-white font-semibold">
                  {targets ? `${targets.protein}g` : <span className="text-zinc-600">—</span>}
                </p>
              </div>
              <div className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2">
                <p className="text-xs text-zinc-500 mb-0.5">Calories</p>
                <p className="text-white font-semibold">
                  {targets ? targets.calories : <span className="text-zinc-600">—</span>}
                </p>
              </div>
            </div>
            {!hasBody && (
              <p className="text-xs text-zinc-600 mt-1">Fill in weight, height & age to see your targets</p>
            )}
          </div>

          {/* Training split */}
          <div>
            <label className="text-xs text-zinc-400 uppercase tracking-wide">Training split</label>
            <select
              value={split}
              onChange={(e) => setSplit(e.target.value)}
              className="mt-1 w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-green-500"
            >
              {SPLITS.map((s) => (
                <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          {/* Weekly workout goal */}
          <div>
            <label className="text-xs text-zinc-400 uppercase tracking-wide">Weekly workout goal</label>
            <div className="flex gap-2 mt-2">
              {[3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  onClick={() => setWeeklyGoal(String(n))}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                    weeklyGoal === String(n)
                      ? 'border-green-500 bg-green-500/10 text-green-400'
                      : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                  }`}
                >
                  {n}x
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-3 bg-green-500 text-black font-bold rounded-xl hover:bg-green-400 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving...' : "Let's go"}
          </button>
        </div>
      </div>
    </div>
  )
}
