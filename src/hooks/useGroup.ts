import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Group, GroupMember, Profile } from '../types/database'

export interface GroupMemberWithProfile extends GroupMember {
  profile: Profile
}

export function useGroup() {
  const [group, setGroup] = useState<Group | null>(null)
  const [members, setMembers] = useState<GroupMemberWithProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetch = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const { data: memberRow } = await supabase
      .from('group_members')
      .select('group_id')
      .eq('user_id', user.id)
      .maybeSingle()

    if (!memberRow) { setGroup(null); setMembers([]); setLoading(false); return }

    const { data: groupData } = await supabase
      .from('groups')
      .select('*')
      .eq('id', memberRow.group_id)
      .single()

    const { data: membersData } = await supabase
      .from('group_members')
      .select('*, profile:profiles(*)')
      .eq('group_id', memberRow.group_id)

    setGroup(groupData ?? null)
    setMembers((membersData as unknown as GroupMemberWithProfile[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  async function createGroup(name: string): Promise<string | null> {
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return 'Not logged in'
    const { data: newGroup, error: err } = await supabase
      .from('groups')
      .insert({ name, created_by: user.id })
      .select()
      .single()
    if (err || !newGroup) {
      const msg = err?.message ?? 'Failed to create group'
      setError(msg)
      return msg
    }
    await supabase.from('group_members').insert({ group_id: newGroup.id, user_id: user.id })
    await fetch()
    return null
  }

  async function joinGroup(inviteCode: string): Promise<string | null> {
    setError('')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return 'Not logged in'
    const { data: groupData, error: err } = await supabase
      .from('groups')
      .select('id')
      .eq('invite_code', inviteCode.trim().toLowerCase())
      .maybeSingle()
    if (err || !groupData) {
      setError('Invalid invite code')
      return 'Invalid invite code'
    }
    const { error: joinErr } = await supabase
      .from('group_members')
      .insert({ group_id: groupData.id, user_id: user.id })
    if (joinErr) { setError(joinErr.message); return joinErr.message }
    await fetch()
    return null
  }

  return { group, members, loading, error, createGroup, joinGroup, refetch: fetch }
}
