import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { MealLog } from '../types/database'
import { today } from '../types/database'

export function useMealLogs(dateFrom?: string, dateTo?: string) {
  const [logs, setLogs] = useState<MealLog[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    let q = supabase
      .from('meal_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    if (dateFrom) q = q.gte('logged_date', dateFrom)
    if (dateTo) q = q.lte('logged_date', dateTo)
    const { data } = await q
    setLogs((data as MealLog[]) ?? [])
    setLoading(false)
  }, [dateFrom, dateTo])

  useEffect(() => { fetch() }, [fetch])

  const todayLogs = logs.filter((l) => l.logged_date === today())
  const todayProtein = todayLogs.reduce((sum, l) => sum + (l.protein_g ?? 0), 0)
  const todayCalories = todayLogs.reduce((sum, l) => sum + (l.calories ?? 0), 0)
  const todayFat = todayLogs.reduce((sum, l) => sum + (l.fat_g ?? 0), 0)
  const todaySugar = todayLogs.reduce((sum, l) => sum + (l.sugar_g ?? 0), 0)

  return { logs, todayLogs, todayProtein, todayCalories, todayFat, todaySugar, loading, refetch: fetch }
}
