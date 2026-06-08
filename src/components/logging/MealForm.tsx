import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import type { MealType } from '../../types/database'
import { today } from '../../types/database'
import Button from '../ui/Button'
import Input from '../ui/Input'

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']

interface Prefill {
  name?: string
  meal_type?: MealType
  calories?: number
  protein_g?: number
  carbs_g?: number
  fat_g?: number
  sugar_g?: number
}

interface Props {
  editId?: string
  prefill?: Prefill
  onSuccess: () => void
  onCancel?: () => void
}

export default function MealForm({ editId, prefill, onSuccess, onCancel }: Props) {
  const [mealType, setMealType] = useState<MealType>(prefill?.meal_type ?? 'lunch')
  const [name, setName] = useState(prefill?.name ?? '')
  const [calories, setCalories] = useState(String(prefill?.calories ?? ''))
  const [proteinG, setProteinG] = useState(String(prefill?.protein_g ?? ''))
  const [carbsG, setCarbsG] = useState(String(prefill?.carbs_g ?? ''))
  const [fatG, setFatG] = useState(String(prefill?.fat_g ?? ''))
  const [sugarG, setSugarG] = useState(String(prefill?.sugar_g ?? ''))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (prefill) {
      if (prefill.name) setName(prefill.name)
      if (prefill.calories) setCalories(String(prefill.calories))
      if (prefill.protein_g) setProteinG(String(prefill.protein_g))
      if (prefill.carbs_g) setCarbsG(String(prefill.carbs_g))
      if (prefill.fat_g) setFatG(String(prefill.fat_g))
      if (prefill.sugar_g) setSugarG(String(prefill.sugar_g))
    }
  }, [prefill])

  async function handleSubmit() {
    if (!name.trim()) { setError('Name this meal'); return }
    setSaving(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    if (editId) {
      const { error: err } = await supabase.from('meal_logs').update({
        name: name.trim(),
        meal_type: mealType,
        calories: Number(calories) || 0,
        protein_g: Number(proteinG) || 0,
        carbs_g: Number(carbsG) || 0,
        fat_g: Number(fatG) || 0,
        sugar_g: Number(sugarG) || 0,
      }).eq('id', editId)
      if (err) { setError(err.message); setSaving(false); return }
    } else {
      const { error: err } = await supabase.from('meal_logs').insert({
        user_id: user.id,
        name: name.trim(),
        meal_type: mealType,
        calories: Number(calories) || 0,
        protein_g: Number(proteinG) || 0,
        carbs_g: Number(carbsG) || 0,
        fat_g: Number(fatG) || 0,
        sugar_g: Number(sugarG) || 0,
        source: prefill ? 'photo' : 'manual',
        logged_date: today(),
      })
      if (err) { setError(err.message); setSaving(false); return }
      await supabase.rpc('update_streak', { p_user_id: user.id })
    }

    setSaving(false)
    onSuccess()
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs text-zinc-400 uppercase tracking-wide">Meal type</label>
        <div className="flex gap-2 mt-2 flex-wrap">
          {MEAL_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setMealType(t)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors capitalize min-h-[36px] ${
                mealType === t
                  ? 'border-green-500 bg-green-500/10 text-green-400'
                  : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <Input
        label="Meal name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Khao man gai, protein shake…"
      />

      <div className="grid grid-cols-2 gap-3">
        <Input label="Calories" type="number" value={calories} onChange={(e) => setCalories(e.target.value)} placeholder="500" />
        <Input label="Protein (g)" type="number" value={proteinG} onChange={(e) => setProteinG(e.target.value)} placeholder="40" />
        <Input label="Carbs (g)" type="number" value={carbsG} onChange={(e) => setCarbsG(e.target.value)} placeholder="60" />
        <Input label="Fat (g)" type="number" value={fatG} onChange={(e) => setFatG(e.target.value)} placeholder="15" />
        <Input label="Sugar (g)" type="number" value={sugarG} onChange={(e) => setSugarG(e.target.value)} placeholder="10" />
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="flex gap-2">
        {onCancel && <Button variant="secondary" size="lg" onClick={onCancel} className="flex-1">Cancel</Button>}
        <Button size="lg" onClick={handleSubmit} disabled={saving} className="flex-1">
          {saving ? 'Saving…' : editId ? 'Save changes' : 'Log meal (+10 XP)'}
        </Button>
      </div>
    </div>
  )
}
