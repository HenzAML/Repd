import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { HabitLog } from '../types/database'
import { today } from '../types/database'

export function useHabitLogs(dateFrom?: string, dateTo?: string) {
  const [logs, setLogs] = useState<HabitLog[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    let q = supabase
      .from('habit_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('logged_date', { ascending: false })
    if (dateFrom) q = q.gte('logged_date', dateFrom)
    if (dateTo) q = q.lte('logged_date', dateTo)
    const { data } = await q
    setLogs((data as HabitLog[]) ?? [])
    setLoading(false)
  }, [dateFrom, dateTo])

  useEffect(() => { fetch() }, [fetch])

  async function logHabit(habit: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('habit_logs').upsert(
      { user_id: user.id, habit, logged_date: today() },
      { onConflict: 'user_id,habit,logged_date' },
    )
    await supabase.rpc('update_streak', { p_user_id: user.id })
    await fetch()
  }

  async function unlogHabit(habit: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase
      .from('habit_logs')
      .delete()
      .eq('user_id', user.id)
      .eq('habit', habit)
      .eq('logged_date', today())
    await fetch()
  }

  const todayHabits = logs.filter((l) => l.logged_date === today()).map((l) => l.habit)

  return { logs, todayHabits, loading, logHabit, unlogHabit, refetch: fetch }
}
