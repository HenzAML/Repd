import { supabase } from './supabase'
import type { Exercise } from '../types/database'

function epleyORM(weightKg: number, reps: number): number {
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10
}

export async function detectAndSavePRs(userId: string, exercises: Exercise[], date: string) {
  const valid = exercises.filter(e => e.name.trim() && e.weight_kg > 0)
  if (!valid.length) return

  const names = valid.map(e => e.name.trim())
  const { data: existing } = await supabase
    .from('personal_records')
    .select('*')
    .eq('user_id', userId)
    .in('exercise_name', names)

  const byName = new Map((existing ?? []).map(pr => [pr.exercise_name, pr]))

  const upserts = valid.map(ex => {
    const name = ex.name.trim()
    const curr = byName.get(name)
    const estORM = epleyORM(ex.weight_kg, ex.reps)

    return {
      user_id: userId,
      exercise_name: name,
      one_rep_max_kg: Math.max(estORM, curr?.one_rep_max_kg ?? 0),
      heaviest_set_weight_kg: Math.max(ex.weight_kg, curr?.heaviest_set_weight_kg ?? 0),
      heaviest_set_reps:
        ex.weight_kg >= (curr?.heaviest_set_weight_kg ?? 0)
          ? ex.reps
          : curr?.heaviest_set_reps ?? ex.reps,
      achieved_date: date,
      is_manual: false,
    }
  })

  await supabase
    .from('personal_records')
    .upsert(upserts, { onConflict: 'user_id,exercise_name' })
}
