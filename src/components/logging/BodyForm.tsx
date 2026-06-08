import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { today } from '../../types/database'
import Button from '../ui/Button'
import Input from '../ui/Input'

interface Props {
  onSuccess: () => void
}

export default function BodyForm({ onSuccess }: Props) {
  const [weightKg, setWeightKg] = useState('')
  const [bodyFatPct, setBodyFatPct] = useState('')
  const [showMeasurements, setShowMeasurements] = useState(false)
  const [chestCm, setChestCm] = useState('')
  const [waistCm, setWaistCm] = useState('')
  const [hipsCm, setHipsCm] = useState('')
  const [armCm, setArmCm] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit() {
    if (!weightKg && !bodyFatPct) { setError('Enter at least weight or body fat %'); return }
    setSaving(true)
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const measurements = showMeasurements ? {
      ...(chestCm ? { chest_cm: Number(chestCm) } : {}),
      ...(waistCm ? { waist_cm: Number(waistCm) } : {}),
      ...(hipsCm ? { hips_cm: Number(hipsCm) } : {}),
      ...(armCm ? { arm_cm: Number(armCm) } : {}),
    } : null

    const { error: err } = await supabase.from('body_logs').insert({
      user_id: user.id,
      weight_kg: weightKg ? Number(weightKg) : null,
      body_fat_pct: bodyFatPct ? Number(bodyFatPct) : null,
      measurements: Object.keys(measurements ?? {}).length > 0 ? measurements : null,
      logged_date: today(),
    })
    if (err) { setError(err.message); setSaving(false); return }

    if (weightKg) {
      await supabase.from('profiles').update({ weight_kg: Number(weightKg) }).eq('id', user.id)
    }
    await supabase.rpc('update_streak', { p_user_id: user.id })
    setSaving(false)
    onSuccess()
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Input label="Weight (kg)" type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="75.5" />
        <Input label="Body fat %" type="number" value={bodyFatPct} onChange={(e) => setBodyFatPct(e.target.value)} placeholder="15" />
      </div>

      <button
        onClick={() => setShowMeasurements(!showMeasurements)}
        className="text-sm text-zinc-400 hover:text-zinc-300 flex items-center gap-1"
      >
        <span>{showMeasurements ? '▾' : '▸'}</span>
        Measurements (optional)
      </button>

      {showMeasurements && (
        <div className="grid grid-cols-2 gap-3">
          <Input label="Chest (cm)" type="number" value={chestCm} onChange={(e) => setChestCm(e.target.value)} placeholder="95" />
          <Input label="Waist (cm)" type="number" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} placeholder="82" />
          <Input label="Hips (cm)" type="number" value={hipsCm} onChange={(e) => setHipsCm(e.target.value)} placeholder="95" />
          <Input label="Arm (cm)" type="number" value={armCm} onChange={(e) => setArmCm(e.target.value)} placeholder="38" />
        </div>
      )}

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <Button size="lg" onClick={handleSubmit} disabled={saving}>
        {saving ? 'Logging…' : 'Log body (+30 XP)'}
      </Button>
    </div>
  )
}
