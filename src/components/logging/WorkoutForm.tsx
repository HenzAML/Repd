import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import type { Exercise, SplitType } from '../../types/database'
import { today } from '../../types/database'
import { detectAndSavePRs } from '../../lib/prDetection'
import Button from '../ui/Button'
import Input from '../ui/Input'

const SPLIT_TYPES: SplitType[] = ['upper', 'lower', 'push', 'pull', 'legs', 'full']

interface Props {
  onSuccess: () => void
}

const EMPTY_EXERCISE: Exercise = { name: '', sets: 3, reps: 10, weight_kg: 0 }

export default function WorkoutForm({ onSuccess }: Props) {
  const [name, setName] = useState('')
  const [splitType, setSplitType] = useState<SplitType>('push')
  const [exercises, setExercises] = useState<Exercise[]>([{ ...EMPTY_EXERCISE }])
  const [durationMin, setDurationMin] = useState('60')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function updateExercise(index: number, field: keyof Exercise, value: string | number) {
    setExercises((prev) => prev.map((ex, i) => i === index ? { ...ex, [field]: value } : ex))
  }

  function addExercise() {
    setExercises((prev) => [...prev, { ...EMPTY_EXERCISE }])
  }

  function removeExercise(index: number) {
    setExercises((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit() {
    if (!name.trim()) { setError('Give this workout a name'); return }
    if (exercises.some((e) => !e.name.trim())) { setError('Name all exercises'); return }
    setSaving(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error: err } = await supabase.from('workout_logs').insert({
      user_id: user.id,
      name: name.trim(),
      split_type: splitType,
      exercises,
      duration_min: Number(durationMin) || null,
      logged_date: today(),
    })
    if (err) { setError(err.message); setSaving(false); return }
    await supabase.rpc('update_streak', { p_user_id: user.id })
    await detectAndSavePRs(user.id, exercises, today())
    setSaving(false)
    onSuccess()
  }

  return (
    <div className="space-y-4">
      <Input
        label="Workout name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Push Day, Upper A…"
      />

      <div>
        <label className="text-xs text-zinc-400 uppercase tracking-wide">Split type</label>
        <div className="flex flex-wrap gap-2 mt-2">
          {SPLIT_TYPES.map((s) => (
            <button
              key={s}
              onClick={() => setSplitType(s)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors min-h-[36px] capitalize ${
                splitType === s
                  ? 'border-green-500 bg-green-500/10 text-green-400'
                  : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs text-zinc-400 uppercase tracking-wide">Exercises</label>
          <button onClick={addExercise} className="text-green-400 text-sm hover:text-green-300">
            + Add
          </button>
        </div>
        <div className="space-y-3">
          {exercises.map((ex, i) => (
            <div key={i} className="bg-zinc-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  value={ex.name}
                  onChange={(e) => updateExercise(i, 'name', e.target.value)}
                  placeholder="Exercise name"
                  className="flex-1 bg-zinc-700 border border-zinc-600 rounded-lg px-3 py-2 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-green-500"
                />
                {exercises.length > 1 && (
                  <button onClick={() => removeExercise(i)} className="text-zinc-500 hover:text-red-400 p-1">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['sets', 'reps', 'weight_kg'] as const).map((field) => (
                  <div key={field}>
                    <label className="text-[10px] text-zinc-500 uppercase">{field === 'weight_kg' ? 'kg' : field}</label>
                    <input
                      type="number"
                      value={ex[field]}
                      onChange={(e) => updateExercise(i, field, Number(e.target.value))}
                      onFocus={(e) => e.target.select()}
                      className="w-full bg-zinc-700 border border-zinc-600 rounded-lg px-2 py-1.5 text-white text-sm focus:outline-none focus:border-green-500"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Input
        label="Duration (min)"
        type="number"
        value={durationMin}
        onChange={(e) => setDurationMin(e.target.value)}
      />

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <Button size="lg" onClick={handleSubmit} disabled={saving}>
        {saving ? 'Logging…' : 'Log workout (+50 XP)'}
      </Button>
    </div>
  )
}
