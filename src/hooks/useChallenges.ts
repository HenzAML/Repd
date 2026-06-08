import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Challenge, ChallengeWeek } from '../types/database'

export interface ChallengeWithWeeks extends Challenge {
  weeks: ChallengeWeek[]
}

export function useChallenges(groupId?: string) {
  const [challenges, setChallenges] = useState<ChallengeWithWeeks[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetch = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !groupId) { setLoading(false); return }

    const { data: challengeData } = await supabase
      .from('challenges')
      .select('*')
      .eq('group_id', groupId)
      .or(`challenger_id.eq.${user.id},opponent_id.eq.${user.id}`)
      .order('created_at', { ascending: false })

    const ids = (challengeData ?? []).map((c) => c.id)
    const { data: weeksData } = ids.length > 0
      ? await supabase.from('challenge_weeks').select('*').in('challenge_id', ids)
      : { data: [] }

    const result: ChallengeWithWeeks[] = (challengeData ?? []).map((c) => ({
      ...(c as Challenge),
      weeks: (weeksData ?? []).filter((w) => w.challenge_id === c.id) as ChallengeWeek[],
    }))

    setChallenges(result)
    setLoading(false)
  }, [groupId])

  useEffect(() => { fetch() }, [fetch])

  async function createChallenge(payload: {
    opponent_id: string
    goal_description: string
    stake_thb: number
    frequency: 'weekly' | 'total'
    target_count: number
    start_date: string
    end_date: string
  }): Promise<void> {
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !groupId) return
    const { error: err } = await supabase.from('challenges').insert({
      group_id: groupId,
      challenger_id: user.id,
      status: 'active',
      ...payload,
    })
    if (err) { setError(err.message); return }
    await fetch()
  }

  async function confirmWeek(challengeId: string, weekNumber: number): Promise<void> {
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error: err } = await supabase.from('challenge_weeks').upsert(
      {
        challenge_id: challengeId,
        user_id: user.id,
        week_number: weekNumber,
        confirmed_by_opponent: true,
      },
      { onConflict: 'challenge_id,user_id,week_number' },
    )
    if (err) { setError(err.message); return }
    await fetch()
  }

  return { challenges, loading, error, createChallenge, confirmWeek, refetch: fetch }
}
