import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { startOfWeek, today } from '../../types/database'
import RankBadge from './RankBadge'
import type { Profile } from '../../types/database'

interface UserWeeklyXP {
  profile: Profile
  weeklyXp: number
}

interface Props {
  memberUserIds: string[]
}

export default function WeeklyLeaderboard({ memberUserIds }: Props) {
  const [entries, setEntries] = useState<UserWeeklyXP[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (memberUserIds.length === 0) { setLoading(false); return }

    async function load() {
      const weekStart = startOfWeek()
      const todayStr = today()

      const [workouts, meals, bodyLogs, habits, profiles] = await Promise.all([
        supabase.from('workout_logs').select('user_id, xp_earned').in('user_id', memberUserIds).gte('logged_date', weekStart).lte('logged_date', todayStr),
        supabase.from('meal_logs').select('user_id').in('user_id', memberUserIds).gte('logged_date', weekStart).lte('logged_date', todayStr),
        supabase.from('body_logs').select('user_id').in('user_id', memberUserIds).gte('logged_date', weekStart).lte('logged_date', todayStr),
        supabase.from('habit_logs').select('user_id').in('user_id', memberUserIds).gte('logged_date', weekStart).lte('logged_date', todayStr),
        supabase.from('profiles').select('*').in('id', memberUserIds),
      ])

      const xpMap = new Map<string, number>()
      for (const id of memberUserIds) xpMap.set(id, 0)

      for (const w of (workouts.data ?? [])) {
        xpMap.set(w.user_id, (xpMap.get(w.user_id) ?? 0) + (w.xp_earned ?? 50))
      }
      for (const m of (meals.data ?? [])) {
        xpMap.set(m.user_id, (xpMap.get(m.user_id) ?? 0) + 10)
      }
      for (const b of (bodyLogs.data ?? [])) {
        xpMap.set(b.user_id, (xpMap.get(b.user_id) ?? 0) + 30)
      }
      for (const h of (habits.data ?? [])) {
        xpMap.set(h.user_id, (xpMap.get(h.user_id) ?? 0) + 5)
      }

      const result: UserWeeklyXP[] = (profiles.data ?? []).map((p) => ({
        profile: p as Profile,
        weeklyXp: xpMap.get(p.id) ?? 0,
      })).sort((a, b) => b.weeklyXp - a.weeklyXp)

      setEntries(result)
      setLoading(false)
    }

    load()
  }, [memberUserIds])

  if (loading) return <div className="text-zinc-500 text-sm">Loading leaderboard…</div>

  const MEDALS = ['🥇', '🥈', '🥉']

  return (
    <div className="space-y-2">
      {entries.map((entry, i) => (
        <div
          key={entry.profile.id}
          className="flex items-center gap-3 bg-zinc-800/50 rounded-xl px-3 py-2.5"
        >
          <span className="text-xl w-7 text-center">{MEDALS[i] ?? `${i + 1}`}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {entry.profile.username ?? 'Unknown'}
            </p>
            <RankBadge xp={entry.profile.xp_total} />
          </div>
          <span className="text-green-400 font-bold text-sm font-mono">
            {entry.weeklyXp} XP
          </span>
        </div>
      ))}
    </div>
  )
}
