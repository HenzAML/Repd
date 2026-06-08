import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { WorkoutLog } from '../types/database'

export function useWorkoutLogs(dateFrom?: string, dateTo?: string) {
  const [logs, setLogs] = useState<WorkoutLog[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    let q = supabase
      .from('workout_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('logged_date', { ascending: false })
    if (dateFrom) q = q.gte('logged_date', dateFrom)
    if (dateTo) q = q.lte('logged_date', dateTo)
    const { data } = await q
    setLogs((data as WorkoutLog[]) ?? [])
    setLoading(false)
  }, [dateFrom, dateTo])

  useEffect(() => { fetch() }, [fetch])

  return { logs, loading, refetch: fetch }
}
