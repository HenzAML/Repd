import { useState } from 'react'
import AppShell from '../components/layout/AppShell'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import { useChallenges } from '../hooks/useChallenges'
import { useGroup } from '../hooks/useGroup'
import { useProfile } from '../hooks/useProfile'
import { today } from '../types/database'

function currentWeekNumber(startDate: string): number {
  const start = new Date(startDate)
  const now = new Date()
  return Math.floor((now.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1
}

export default function ChallengePage() {
  const { profile } = useProfile()
  const { group, members } = useGroup()
  const { challenges, loading, error, createChallenge, confirmWeek } = useChallenges(group?.id)
  const [showCreate, setShowCreate] = useState(false)

  const [opponentId, setOpponentId] = useState('')
  const [goalDesc, setGoalDesc] = useState('')
  const [stakeThb, setStakeThb] = useState('0')
  const [frequency, setFrequency] = useState<'weekly' | 'total'>('weekly')
  const [targetCount, setTargetCount] = useState('4')
  const [startDate, setStartDate] = useState(today())
  const [endDate, setEndDate] = useState('')
  const [creating, setCreating] = useState(false)
  const [formError, setFormError] = useState('')

  const opponents = members.filter((m) => m.user_id !== profile?.id)

  async function handleCreate() {
    if (!opponentId || !goalDesc || !endDate) { setFormError('Fill all required fields'); return }
    setCreating(true)
    setFormError('')
    await createChallenge({
      opponent_id: opponentId,
      goal_description: goalDesc,
      stake_thb: Number(stakeThb),
      frequency,
      target_count: Number(targetCount),
      start_date: startDate,
      end_date: endDate,
    })
    setCreating(false)
    if (!error) setShowCreate(false)
    else setFormError(error)
  }

  if (loading) {
    return (
      <AppShell title="Challenges">
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </AppShell>
    )
  }

  if (!group) {
    return (
      <AppShell title="Challenges">
        <p className="text-zinc-400 text-sm">Join a group first to create challenges.</p>
      </AppShell>
    )
  }

  return (
    <AppShell title="Challenges" streak={profile?.streak_days} xp={profile?.xp_total}>
      <div className="space-y-4">
        {!showCreate ? (
          <Button size="lg" onClick={() => setShowCreate(true)} className="w-full">
            + New challenge
          </Button>
        ) : (
          <Card className="space-y-4">
            <h2 className="font-bold text-white">New challenge</h2>

            <div>
              <label className="text-xs text-zinc-400 uppercase tracking-wide">Opponent</label>
              <select
                value={opponentId}
                onChange={(e) => setOpponentId(e.target.value)}
                className="mt-1 w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-green-500 min-h-[44px]"
              >
                <option value="">Select opponent…</option>
                {opponents.map((m) => (
                  <option key={m.user_id} value={m.user_id}>{m.profile.username ?? m.user_id}</option>
                ))}
              </select>
            </div>

            <Input
              label="Goal description"
              value={goalDesc}
              onChange={(e) => setGoalDesc(e.target.value)}
              placeholder="4 workouts per week for 4 weeks"
            />

            <div className="grid grid-cols-2 gap-3">
              <Input label="Stake (฿)" type="number" value={stakeThb} onChange={(e) => setStakeThb(e.target.value)} />
              <Input label="Target count" type="number" value={targetCount} onChange={(e) => setTargetCount(e.target.value)} />
            </div>

            <div>
              <label className="text-xs text-zinc-400 uppercase tracking-wide">Frequency</label>
              <div className="flex gap-2 mt-2">
                {(['weekly', 'total'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFrequency(f)}
                    className={`flex-1 py-2 rounded-lg border text-sm font-medium capitalize transition-colors ${
                      frequency === f
                        ? 'border-green-500 bg-green-500/10 text-green-400'
                        : 'border-zinc-700 text-zinc-400'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input label="Start date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <Input label="End date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>

            {formError && <p className="text-red-400 text-sm">{formError}</p>}

            <div className="flex gap-2">
              <Button variant="secondary" size="lg" onClick={() => setShowCreate(false)} className="flex-1">Cancel</Button>
              <Button size="lg" onClick={handleCreate} disabled={creating} className="flex-1">
                {creating ? 'Creating…' : 'Create'}
              </Button>
            </div>
          </Card>
        )}

        {challenges.length === 0 && !showCreate && (
          <p className="text-zinc-500 text-sm text-center py-8">No challenges yet. Start one!</p>
        )}

        {challenges.map((challenge) => {
          const weekNum = currentWeekNumber(challenge.start_date)
          const myWeek = challenge.weeks.find((w) => w.user_id === profile?.id && w.week_number === weekNum)
          const isActive = challenge.status === 'active'
          const isParticipant = challenge.challenger_id === profile?.id || challenge.opponent_id === profile?.id
          const opponentMember = members.find((m) =>
            m.user_id === (challenge.challenger_id === profile?.id ? challenge.opponent_id : challenge.challenger_id)
          )

          return (
            <Card key={challenge.id} className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-white text-sm">{challenge.goal_description}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    vs {opponentMember?.profile.username ?? 'Opponent'}
                    {challenge.stake_thb > 0 && ` · ฿${challenge.stake_thb}`}
                  </p>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${
                  challenge.status === 'active' ? 'bg-green-500/10 text-green-400 border border-green-500/30' :
                  challenge.status === 'completed' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30' :
                  'bg-red-500/10 text-red-400 border border-red-500/30'
                }`}>
                  {challenge.status}
                </span>
              </div>

              <div className="text-xs text-zinc-400 space-y-0.5">
                <p>Target: {challenge.target_count}x {challenge.frequency}</p>
                <p>{challenge.start_date} → {challenge.end_date}</p>
                {isActive && <p>Week {weekNum}</p>}
              </div>

              {isActive && isParticipant && (
                <div>
                  {myWeek?.confirmed_by_opponent ? (
                    <p className="text-green-400 text-xs">✓ Week {weekNum} confirmed</p>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => confirmWeek(challenge.id, weekNum)}
                    >
                      Confirm week {weekNum}
                    </Button>
                  )}
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </AppShell>
  )
}
