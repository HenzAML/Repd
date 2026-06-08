import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { BodyLog } from '../types/database'

export function useBodyLogs() {
  const [logs, setLogs] = useState<BodyLog[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    const { data } = await supabase
      .from('body_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('logged_date', { ascending: false })
    setLogs((data as BodyLog[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  return { logs, loading, refetch: fetch }
}
