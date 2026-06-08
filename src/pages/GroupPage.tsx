import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AppShell from '../components/layout/AppShell'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import WeeklyLeaderboard from '../components/leaderboard/WeeklyLeaderboard'
import RankBadge from '../components/leaderboard/RankBadge'
import { useGroup } from '../hooks/useGroup'
import { useProfile } from '../hooks/useProfile'

export default function GroupPage() {
  const navigate = useNavigate()
  const { profile } = useProfile()
  const { group, members, loading, error, createGroup, joinGroup } = useGroup()
  const [mode, setMode] = useState<'idle' | 'create' | 'join'>('idle')
  const [groupName, setGroupName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [copied, setCopied] = useState(false)
  const [actionError, setActionError] = useState('')

  async function handleCreate() {
    if (!groupName.trim()) return
    setActionError('')
    const err = await createGroup(groupName.trim())
    if (err) setActionError(err)
    else setMode('idle')
  }

  async function handleJoin() {
    if (!inviteCode.trim()) return
    setActionError('')
    const err = await joinGroup(inviteCode.trim())
    if (err) setActionError(err)
    else setMode('idle')
  }

  function copyCode() {
    if (!group) return
    navigator.clipboard.writeText(group.invite_code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <AppShell title="Group">
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </AppShell>
    )
  }

  if (!group) {
    return (
      <AppShell title="Group" streak={profile?.streak_days} xp={profile?.xp_total}>
        <div className="space-y-4">
          <p className="text-zinc-400 text-sm">You're not in a group yet.</p>

          {mode === 'idle' && (
            <div className="flex flex-col gap-3">
              <Button size="lg" onClick={() => setMode('create')}>Create a group</Button>
              <Button size="lg" variant="secondary" onClick={() => setMode('join')}>Join with invite code</Button>
            </div>
          )}

          {mode === 'create' && (
            <Card className="space-y-4">
              <h2 className="font-bold text-white">Create group</h2>
              <Input label="Group name" value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="The Boys" />
              {actionError && <p className="text-red-400 text-sm">{actionError}</p>}
              <div className="flex gap-2">
                <Button variant="secondary" size="lg" onClick={() => setMode('idle')} className="flex-1">Cancel</Button>
                <Button size="lg" onClick={handleCreate} className="flex-1">Create</Button>
              </div>
            </Card>
          )}

          {mode === 'join' && (
            <Card className="space-y-4">
              <h2 className="font-bold text-white">Join group</h2>
              <Input label="Invite code" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} placeholder="abc12345" />
              {actionError && <p className="text-red-400 text-sm">{actionError}</p>}
              <div className="flex gap-2">
                <Button variant="secondary" size="lg" onClick={() => setMode('idle')} className="flex-1">Cancel</Button>
                <Button size="lg" onClick={handleJoin} className="flex-1">Join</Button>
              </div>
            </Card>
          )}
        </div>
      </AppShell>
    )
  }

  const memberIds = members.map((m) => m.user_id)

  return (
    <AppShell title={group.name} streak={profile?.streak_days} xp={profile?.xp_total}>
      <div className="space-y-4">
        {/* Invite code */}
        <Card>
          <p className="text-xs text-zinc-400 uppercase tracking-wide mb-2">Invite code</p>
          <div className="flex items-center gap-3">
            <code className="text-green-400 font-mono text-lg tracking-widest flex-1">{group.invite_code}</code>
            <Button variant="secondary" size="sm" onClick={copyCode}>
              {copied ? '✓ Copied' : 'Copy'}
            </Button>
          </div>
        </Card>

        {/* Weekly leaderboard */}
        <Card>
          <p className="text-xs text-zinc-400 uppercase tracking-wide mb-3">This week's leaderboard</p>
          <WeeklyLeaderboard memberUserIds={memberIds} />
        </Card>

        {/* Members */}
        <Card>
          <p className="text-xs text-zinc-400 uppercase tracking-wide mb-3">Members ({members.length})</p>
          <div className="space-y-2">
            {members.map((m) => (
              <button
                key={m.id}
                onClick={() => navigate(`/profile/${m.user_id}`)}
                className="w-full flex items-center gap-3 hover:bg-zinc-800 rounded-lg px-1 py-1 -mx-1 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-sm font-bold text-white shrink-0">
                  {(m.profile.username ?? '?')[0].toUpperCase()}
                </div>
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium text-white">{m.profile.username ?? 'Unknown'}</p>
                  <RankBadge xp={m.profile.xp_total} />
                </div>
                <span className="text-xs text-zinc-500 font-mono">{m.profile.xp_total} XP</span>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  )
}
