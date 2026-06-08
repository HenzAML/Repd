import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import AppShell from '../components/layout/AppShell'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import {
  getRank,
  type Profile,
  type BodyLog,
  type WorkoutLog,
  type Goal,
  type PersonalRecord,
  type FitnessGoal,
  type GoalType,
  type GoalStatus,
} from '../types/database'

// ─── Sparkline ───────────────────────────────────────────────────────────────

function Sparkline({ data, color = '#4ade80' }: { data: number[]; color?: string }) {
  if (data.length < 2) return <span className="text-zinc-600 text-xs">Not enough data</span>
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const W = 72
  const H = 28
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * W
      const y = H - ((v - min) / range) * H
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <svg width={W} height={H} className="overflow-visible">
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

// ─── GoalProgressBar ─────────────────────────────────────────────────────────

function GoalProgressBar({ current, target }: { current: number | null; target: number | null }) {
  if (current === null || target === null || target === 0) return null
  const pct = Math.min(100, Math.max(0, (current / target) * 100))
  return (
    <div className="w-full bg-zinc-700 rounded-full h-1.5 mt-1.5">
      <div
        className="bg-green-500 h-1.5 rounded-full transition-all"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

// ─── ProfilePage ─────────────────────────────────────────────────────────────

const GOAL_COLORS: Record<Goal, string> = {
  bulk: 'text-amber-400 bg-amber-400/10 border-amber-400/30',
  cut: 'text-blue-400 bg-blue-400/10 border-blue-400/30',
  maintain: 'text-green-400 bg-green-400/10 border-green-400/30',
}

export default function ProfilePage() {
  const { userId } = useParams<{ userId: string }>()
  const navigate = useNavigate()

  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [bodyLogs, setBodyLogs] = useState<BodyLog[]>([])
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([])
  const [prs, setPrs] = useState<PersonalRecord[]>([])
  const [goals, setGoals] = useState<FitnessGoal[]>([])
  const [loading, setLoading] = useState(true)

  // Profile edit
  const [editingProfile, setEditingProfile] = useState(false)
  const [pf, setPf] = useState({
    username: '',
    height_cm: '',
    age: '',
    goal: 'maintain' as Goal,
    calories_target: '',
    protein_target: '',
    fat_target: '',
    sugar_target: '',
    weekly_workout_goal: '',
  })
  const [savingProfile, setSavingProfile] = useState(false)

  // Goals
  const [showAddGoal, setShowAddGoal] = useState(false)
  const [goalForm, setGoalForm] = useState({
    title: '',
    type: 'custom' as GoalType,
    target_value: '',
    current_value: '',
    unit: '',
    target_date: '',
  })
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null)
  const [goalCurrentValue, setGoalCurrentValue] = useState('')

  // PRs
  const [prSearch, setPrSearch] = useState('')
  const [showAddPR, setShowAddPR] = useState(false)
  const [prForm, setPrForm] = useState({
    exercise_name: '',
    one_rep_max_kg: '',
    heaviest_set_weight_kg: '',
    heaviest_set_reps: '',
  })
  const [editingPRId, setEditingPRId] = useState<string | null>(null)
  const [editPRForm, setEditPRForm] = useState({
    one_rep_max_kg: '',
    heaviest_set_weight_kg: '',
    heaviest_set_reps: '',
  })

  // Body inline edit
  const [editingWeight, setEditingWeight] = useState(false)
  const [editingBF, setEditingBF] = useState(false)
  const [editWeightVal, setEditWeightVal] = useState('')
  const [editBFVal, setEditBFVal] = useState('')
  const [savingBodyField, setSavingBodyField] = useState(false)

  const loadData = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    setCurrentUserId(user?.id ?? null)
    const targetId = userId ?? user?.id
    if (!targetId) {
      setLoading(false)
      return
    }

    const isOwn = !userId || userId === user?.id

    const [profileRes, bodyRes, workoutRes, prRes, goalRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', targetId).single(),
      isOwn
        ? supabase
            .from('body_logs')
            .select('*')
            .eq('user_id', targetId)
            .order('logged_date', { ascending: true })
        : Promise.resolve({ data: [] as BodyLog[] }),
      supabase
        .from('workout_logs')
        .select('*')
        .eq('user_id', targetId)
        .order('logged_date', { ascending: false }),
      supabase
        .from('personal_records')
        .select('*')
        .eq('user_id', targetId)
        .order('updated_at', { ascending: false }),
      supabase
        .from('fitness_goals')
        .select('*')
        .eq('user_id', targetId)
        .order('created_at', { ascending: false }),
    ])

    setProfile(profileRes.data as Profile | null)
    setBodyLogs((bodyRes.data as BodyLog[]) ?? [])
    setWorkoutLogs((workoutRes.data as WorkoutLog[]) ?? [])
    setPrs((prRes.data as PersonalRecord[]) ?? [])
    setGoals((goalRes.data as FitnessGoal[]) ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const isOwnProfile = !userId || userId === currentUserId

  function startEditProfile() {
    if (!profile) return
    setPf({
      username: profile.username ?? '',
      height_cm: profile.height_cm?.toString() ?? '',
      age: profile.age?.toString() ?? '',
      goal: profile.goal ?? 'maintain',
      calories_target: profile.calories_target?.toString() ?? '',
      protein_target: profile.protein_target?.toString() ?? '',
      fat_target: profile.fat_target?.toString() ?? '',
      sugar_target: profile.sugar_target?.toString() ?? '',
      weekly_workout_goal: profile.weekly_workout_goal?.toString() ?? '',
    })
    setEditingProfile(true)
  }

  async function saveProfile() {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return
    setSavingProfile(true)
    await supabase
      .from('profiles')
      .update({
        username: pf.username.trim() || null,
        height_cm: pf.height_cm ? Number(pf.height_cm) : null,
        age: pf.age ? Number(pf.age) : null,
        goal: pf.goal,
        calories_target: pf.calories_target ? Number(pf.calories_target) : 0,
        protein_target: pf.protein_target ? Number(pf.protein_target) : 0,
        fat_target: pf.fat_target ? Number(pf.fat_target) : 65,
        sugar_target: pf.sugar_target ? Number(pf.sugar_target) : 50,
        weekly_workout_goal: pf.weekly_workout_goal ? Number(pf.weekly_workout_goal) : 3,
      })
      .eq('id', user.id)
    setSavingProfile(false)
    setEditingProfile(false)
    await loadData()
  }

  async function addGoal() {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user || !goalForm.title.trim()) return
    await supabase.from('fitness_goals').insert({
      user_id: user.id,
      title: goalForm.title.trim(),
      type: goalForm.type,
      target_value: goalForm.target_value ? Number(goalForm.target_value) : null,
      current_value: goalForm.current_value ? Number(goalForm.current_value) : null,
      unit: goalForm.unit.trim() || null,
      target_date: goalForm.target_date || null,
      status: 'active',
    })
    setShowAddGoal(false)
    setGoalForm({ title: '', type: 'custom', target_value: '', current_value: '', unit: '', target_date: '' })
    await loadData()
  }

  async function updateGoalCurrent(id: string) {
    await supabase
      .from('fitness_goals')
      .update({
        current_value: goalCurrentValue ? Number(goalCurrentValue) : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
    setEditingGoalId(null)
    await loadData()
  }

  async function updateGoalStatus(id: string, status: GoalStatus) {
    await supabase
      .from('fitness_goals')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
    await loadData()
  }

  async function deleteGoal(id: string) {
    await supabase.from('fitness_goals').delete().eq('id', id)
    await loadData()
  }

  async function addPR() {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user || !prForm.exercise_name.trim()) return
    await supabase.from('personal_records').upsert(
      {
        user_id: user.id,
        exercise_name: prForm.exercise_name.trim(),
        one_rep_max_kg: prForm.one_rep_max_kg ? Number(prForm.one_rep_max_kg) : null,
        heaviest_set_weight_kg: prForm.heaviest_set_weight_kg
          ? Number(prForm.heaviest_set_weight_kg)
          : null,
        heaviest_set_reps: prForm.heaviest_set_reps ? Number(prForm.heaviest_set_reps) : null,
        achieved_date: new Date().toISOString().split('T')[0],
        is_manual: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,exercise_name' }
    )
    setShowAddPR(false)
    setPrForm({ exercise_name: '', one_rep_max_kg: '', heaviest_set_weight_kg: '', heaviest_set_reps: '' })
    await loadData()
  }

  async function savePREdit(id: string) {
    await supabase
      .from('personal_records')
      .update({
        one_rep_max_kg: editPRForm.one_rep_max_kg ? Number(editPRForm.one_rep_max_kg) : null,
        heaviest_set_weight_kg: editPRForm.heaviest_set_weight_kg
          ? Number(editPRForm.heaviest_set_weight_kg)
          : null,
        heaviest_set_reps: editPRForm.heaviest_set_reps
          ? Number(editPRForm.heaviest_set_reps)
          : null,
        is_manual: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
    setEditingPRId(null)
    await loadData()
  }

  async function deletePR(id: string) {
    await supabase.from('personal_records').delete().eq('id', id)
    await loadData()
  }

  async function upsertBodyField(field: 'weight_kg' | 'body_fat_pct', value: number) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setSavingBodyField(true)
    const todayStr = new Date().toISOString().split('T')[0]

    const { data: todayLogs } = await supabase
      .from('body_logs')
      .select('id')
      .eq('user_id', user.id)
      .eq('logged_date', todayStr)
      .order('created_at', { ascending: false })
      .limit(1)

    if (todayLogs && todayLogs.length > 0) {
      await supabase.from('body_logs').update({ [field]: value }).eq('id', todayLogs[0].id)
    } else {
      await supabase.from('body_logs').insert({ user_id: user.id, [field]: value, logged_date: todayStr })
    }

    if (field === 'weight_kg') {
      await supabase.from('profiles').update({ weight_kg: value }).eq('id', user.id)
    }

    setSavingBodyField(false)
    setEditingWeight(false)
    setEditingBF(false)
    await loadData()
  }

  // ─── Derived values ──────────────────────────────────────────────────────────

  const totalVolume = workoutLogs.reduce((acc, log) => {
    return acc + log.exercises.reduce((ea, ex) => ea + ex.weight_kg * ex.sets * ex.reps, 0)
  }, 0)

  // Each metric sourced independently from the most recent log that has that field
  const reversed = [...bodyLogs].reverse()
  const latestWeightLog = reversed.find(l => l.weight_kg !== null) ?? null
  const latestBFLog = reversed.find(l => l.body_fat_pct !== null) ?? null
  const latestMeasurementsLog = reversed.find(
    l => l.measurements && Object.values(l.measurements).some(v => v !== undefined)
  ) ?? null
  const hasAnyBodyData = latestWeightLog || latestBFLog || latestMeasurementsLog

  const bmi =
    latestWeightLog?.weight_kg && profile?.height_cm
      ? latestWeightLog.weight_kg / Math.pow(profile.height_cm / 100, 2)
      : null
  const bmiLabel = bmi
    ? bmi < 18.5
      ? 'Underweight'
      : bmi < 25
        ? 'Normal'
        : bmi < 30
          ? 'Overweight'
          : 'Obese'
    : null

  const weightHistory = bodyLogs.filter(l => l.weight_kg !== null).map(l => l.weight_kg!)
  const bfHistory = bodyLogs.filter(l => l.body_fat_pct !== null).map(l => l.body_fat_pct!)

  const filteredPRs = prs.filter(pr =>
    pr.exercise_name.toLowerCase().includes(prSearch.toLowerCase())
  )

  const activeGoals = goals.filter(g => g.status === 'active')
  const doneGoals = goals.filter(g => g.status !== 'active')

  // ─── Loading / not found ─────────────────────────────────────────────────────

  if (loading) {
    return (
      <AppShell title="Profile">
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </AppShell>
    )
  }

  if (!profile) {
    return (
      <AppShell title="Profile">
        <p className="text-zinc-400 text-sm">Profile not found.</p>
      </AppShell>
    )
  }

  const rank = getRank(profile.xp_total)

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <AppShell
      title={isOwnProfile ? 'Profile' : (profile.username ?? 'Profile')}
      streak={isOwnProfile ? profile.streak_days : undefined}
      xp={isOwnProfile ? profile.xp_total : undefined}
    >
      <div className="space-y-4">
        {/* ── HERO ── */}
        <Card>
          {editingProfile ? (
            <div className="space-y-3">
              <p className="text-sm font-bold text-white">Edit profile</p>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Username"
                  value={pf.username}
                  onChange={e => setPf(p => ({ ...p, username: e.target.value }))}
                  placeholder="your_name"
                />
                <Input
                  label="Height (cm)"
                  type="number"
                  value={pf.height_cm}
                  onChange={e => setPf(p => ({ ...p, height_cm: e.target.value }))}
                />
                <Input
                  label="Age"
                  type="number"
                  value={pf.age}
                  onChange={e => setPf(p => ({ ...p, age: e.target.value }))}
                />
                <Input
                  label="Weekly workout goal"
                  type="number"
                  value={pf.weekly_workout_goal}
                  onChange={e => setPf(p => ({ ...p, weekly_workout_goal: e.target.value }))}
                />
                <Input
                  label="Calories target"
                  type="number"
                  value={pf.calories_target}
                  onChange={e => setPf(p => ({ ...p, calories_target: e.target.value }))}
                />
                <Input
                  label="Protein target (g)"
                  type="number"
                  value={pf.protein_target}
                  onChange={e => setPf(p => ({ ...p, protein_target: e.target.value }))}
                />
                <Input
                  label="Fat limit (g)"
                  type="number"
                  value={pf.fat_target}
                  onChange={e => setPf(p => ({ ...p, fat_target: e.target.value }))}
                />
                <Input
                  label="Sugar limit (g)"
                  type="number"
                  value={pf.sugar_target}
                  onChange={e => setPf(p => ({ ...p, sugar_target: e.target.value }))}
                />
              </div>
              <div>
                <p className="text-xs text-zinc-400 uppercase tracking-wide mb-2">Goal</p>
                <div className="flex gap-2">
                  {(['bulk', 'cut', 'maintain'] as Goal[]).map(g => (
                    <button
                      key={g}
                      onClick={() => setPf(p => ({ ...p, goal: g }))}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors capitalize ${
                        pf.goal === g
                          ? 'border-green-500 bg-green-500/10 text-green-400'
                          : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={saveProfile} disabled={savingProfile} size="sm">
                  {savingProfile ? 'Saving…' : 'Save'}
                </Button>
                <Button variant="secondary" onClick={() => setEditingProfile(false)} size="sm">
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center shrink-0">
                <span className="text-2xl font-black text-green-400">
                  {(profile.username ?? 'U')[0].toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xl font-black text-white truncate">
                      {profile.username ?? 'Unknown'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {profile.goal && (
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full border capitalize ${GOAL_COLORS[profile.goal]}`}
                        >
                          {profile.goal}
                        </span>
                      )}
                      <span className="text-xs text-zinc-500 font-medium">{rank.label}</span>
                      {profile.height_cm && (
                        <span className="text-xs text-zinc-600">{profile.height_cm} cm</span>
                      )}
                      {profile.age && (
                        <span className="text-xs text-zinc-600">{profile.age} yrs</span>
                      )}
                    </div>
                  </div>
                  {isOwnProfile && (
                    <button
                      onClick={startEditProfile}
                      className="text-zinc-500 hover:text-zinc-300 p-1 shrink-0"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                        />
                      </svg>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-4 mt-3">
                  <div className="text-center">
                    <p className="text-lg font-black text-green-400">
                      {profile.xp_total.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-zinc-500 uppercase">XP</p>
                  </div>
                  {profile.streak_days > 0 && (
                    <div className="text-center">
                      <p className="text-lg font-black text-amber-400">{profile.streak_days}</p>
                      <p className="text-[10px] text-zinc-500 uppercase">Streak</p>
                    </div>
                  )}
                  <div className="text-center">
                    <p className="text-lg font-black text-white">{workoutLogs.length}</p>
                    <p className="text-[10px] text-zinc-500 uppercase">Workouts</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* ── BODY METRICS (own only) ── */}
        {isOwnProfile && (
          <Card>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-zinc-400 uppercase tracking-wide">Body metrics</p>
              <button
                onClick={() => navigate('/body')}
                className="text-xs text-zinc-500 hover:text-zinc-300"
              >
                Log measurements
              </button>
            </div>

            {hasAnyBodyData ? (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  {/* Weight */}
                  <div className="bg-zinc-900 rounded-xl p-3">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-[10px] text-zinc-500 uppercase">Weight</p>
                      {!editingWeight && (
                        <button
                          onClick={() => { setEditWeightVal(latestWeightLog?.weight_kg?.toString() ?? ''); setEditingWeight(true) }}
                          className="text-zinc-600 hover:text-zinc-400"
                        >
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                        </button>
                      )}
                    </div>
                    {editingWeight ? (
                      <div className="space-y-2">
                        <input
                          type="number"
                          value={editWeightVal}
                          onChange={e => setEditWeightVal(e.target.value)}
                          onFocus={e => e.target.select()}
                          placeholder="kg"
                          className="w-full bg-zinc-800 border border-zinc-600 rounded-lg px-2 py-1.5 text-white text-sm focus:outline-none focus:border-green-500"
                        />
                        <div className="flex gap-1">
                          <Button size="sm" disabled={savingBodyField} onClick={() => editWeightVal && upsertBodyField('weight_kg', Number(editWeightVal))}>
                            {savingBodyField ? '…' : 'Save'}
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => setEditingWeight(false)}>✕</Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-lg font-black text-white">{latestWeightLog?.weight_kg ?? '—'}</p>
                        <p className="text-[10px] text-zinc-500">kg</p>
                        <div className="mt-2"><Sparkline data={weightHistory} color="#4ade80" /></div>
                      </>
                    )}
                  </div>

                  {/* Body fat */}
                  <div className="bg-zinc-900 rounded-xl p-3">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-[10px] text-zinc-500 uppercase">Body fat</p>
                      {!editingBF && (
                        <button
                          onClick={() => { setEditBFVal(latestBFLog?.body_fat_pct?.toString() ?? ''); setEditingBF(true) }}
                          className="text-zinc-600 hover:text-zinc-400"
                        >
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                        </button>
                      )}
                    </div>
                    {editingBF ? (
                      <div className="space-y-2">
                        <input
                          type="number"
                          value={editBFVal}
                          onChange={e => setEditBFVal(e.target.value)}
                          onFocus={e => e.target.select()}
                          placeholder="%"
                          className="w-full bg-zinc-800 border border-zinc-600 rounded-lg px-2 py-1.5 text-white text-sm focus:outline-none focus:border-green-500"
                        />
                        <div className="flex gap-1">
                          <Button size="sm" disabled={savingBodyField} onClick={() => editBFVal && upsertBodyField('body_fat_pct', Number(editBFVal))}>
                            {savingBodyField ? '…' : 'Save'}
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => setEditingBF(false)}>✕</Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-lg font-black text-white">{latestBFLog?.body_fat_pct ?? '—'}</p>
                        <p className="text-[10px] text-zinc-500">%</p>
                        <div className="mt-2"><Sparkline data={bfHistory} color="#fb923c" /></div>
                      </>
                    )}
                  </div>

                  {/* BMI (derived, read-only) */}
                  <div className="bg-zinc-900 rounded-xl p-3">
                    <p className="text-[10px] text-zinc-500 uppercase mb-1">BMI</p>
                    <p className="text-lg font-black text-white">{bmi ? bmi.toFixed(1) : '—'}</p>
                    <p className="text-[10px] text-zinc-500">
                      {bmiLabel ?? (profile.height_cm ? 'log weight' : 'add height')}
                    </p>
                  </div>
                </div>

                {latestMeasurementsLog?.measurements &&
                  Object.values(latestMeasurementsLog.measurements).some(v => v !== undefined) && (
                    <div>
                      <p className="text-[10px] text-zinc-500 uppercase mb-2">Measurements (cm)</p>
                      <div className="grid grid-cols-4 gap-2">
                        {(
                          [
                            { key: 'chest_cm', label: 'Chest' },
                            { key: 'waist_cm', label: 'Waist' },
                            { key: 'hips_cm', label: 'Hips' },
                            { key: 'arm_cm', label: 'Arm' },
                          ] as { key: keyof NonNullable<typeof latestMeasurementsLog.measurements>; label: string }[]
                        ).map(({ key, label }) => {
                          const val = latestMeasurementsLog.measurements?.[key]
                          if (!val) return null
                          return (
                            <div key={key} className="text-center bg-zinc-900 rounded-lg p-2">
                              <p className="text-sm font-bold text-white">{val}</p>
                              <p className="text-[10px] text-zinc-500">{label}</p>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
              </div>
            ) : (
              <p className="text-sm text-zinc-500">
                No body data yet.{' '}
                <button
                  onClick={() => navigate('/body')}
                  className="text-green-400 hover:text-green-300"
                >
                  Log your first entry
                </button>
              </p>
            )}
          </Card>
        )}

        {/* ── GOALS ── */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-zinc-400 uppercase tracking-wide">Goals</p>
            {isOwnProfile && (
              <button
                onClick={() => setShowAddGoal(v => !v)}
                className="text-xs text-green-400 hover:text-green-300"
              >
                {showAddGoal ? 'Cancel' : '+ Add'}
              </button>
            )}
          </div>

          {showAddGoal && (
            <div className="bg-zinc-900 rounded-xl p-3 mb-3 space-y-3">
              <Input
                label="Goal title"
                value={goalForm.title}
                onChange={e => setGoalForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Bench 100 kg"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-xs text-zinc-400 uppercase tracking-wide mb-1">Type</p>
                  <select
                    value={goalForm.type}
                    onChange={e => setGoalForm(f => ({ ...f, type: e.target.value as GoalType }))}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-2 text-white text-sm focus:outline-none focus:border-green-500"
                  >
                    <option value="custom">Custom</option>
                    <option value="weight">Weight</option>
                    <option value="body_fat">Body fat</option>
                  </select>
                </div>
                <Input
                  label="Unit"
                  value={goalForm.unit}
                  onChange={e => setGoalForm(f => ({ ...f, unit: e.target.value }))}
                  placeholder="kg, %, reps…"
                />
                <Input
                  label="Current value"
                  type="number"
                  value={goalForm.current_value}
                  onChange={e => setGoalForm(f => ({ ...f, current_value: e.target.value }))}
                />
                <Input
                  label="Target value"
                  type="number"
                  value={goalForm.target_value}
                  onChange={e => setGoalForm(f => ({ ...f, target_value: e.target.value }))}
                />
              </div>
              <Input
                label="Target date (optional)"
                type="date"
                value={goalForm.target_date}
                onChange={e => setGoalForm(f => ({ ...f, target_date: e.target.value }))}
              />
              <Button size="sm" onClick={addGoal}>
                Save goal
              </Button>
            </div>
          )}

          {goals.length === 0 ? (
            <p className="text-sm text-zinc-500">
              {isOwnProfile ? 'No goals set. Add one above.' : 'No goals set.'}
            </p>
          ) : (
            <div className="space-y-2">
              {[...activeGoals, ...doneGoals].map(goal => (
                <div
                  key={goal.id}
                  className={`bg-zinc-900 rounded-xl p-3 ${goal.status !== 'active' ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-white truncate">{goal.title}</p>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                            goal.status === 'active'
                              ? 'bg-green-500/10 text-green-400'
                              : goal.status === 'completed'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'bg-zinc-700 text-zinc-400'
                          }`}
                        >
                          {goal.status}
                        </span>
                      </div>
                      {(goal.target_value !== null || goal.current_value !== null) && (
                        <p className="text-xs text-zinc-400 mt-0.5">
                          {goal.current_value ?? '—'} / {goal.target_value ?? '—'}{' '}
                          {goal.unit ?? ''}
                        </p>
                      )}
                      <GoalProgressBar
                        current={goal.current_value}
                        target={goal.target_value}
                      />
                      {goal.target_date && (
                        <p className="text-[10px] text-zinc-600 mt-1">By {goal.target_date}</p>
                      )}
                    </div>
                    {isOwnProfile && goal.status === 'active' && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => {
                            setEditingGoalId(editingGoalId === goal.id ? null : goal.id)
                            setGoalCurrentValue(goal.current_value?.toString() ?? '')
                          }}
                          className="text-zinc-500 hover:text-zinc-300 p-1"
                          title="Update progress"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => updateGoalStatus(goal.id, 'completed')}
                          className="text-zinc-500 hover:text-emerald-400 p-1"
                          title="Mark complete"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => deleteGoal(goal.id)}
                          className="text-zinc-500 hover:text-red-400 p-1"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                  {isOwnProfile && editingGoalId === goal.id && (
                    <div className="flex items-center gap-2 mt-2">
                      <input
                        type="number"
                        value={goalCurrentValue}
                        onChange={e => setGoalCurrentValue(e.target.value)}
                        placeholder={`Current (${goal.unit ?? 'value'})`}
                        className="flex-1 bg-zinc-800 border border-zinc-600 rounded-lg px-3 py-1.5 text-white text-sm focus:outline-none focus:border-green-500"
                      />
                      <Button size="sm" onClick={() => updateGoalCurrent(goal.id)}>
                        Save
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* ── PERSONAL RECORDS ── */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-zinc-400 uppercase tracking-wide">Personal records</p>
            {isOwnProfile && (
              <button
                onClick={() => setShowAddPR(v => !v)}
                className="text-xs text-green-400 hover:text-green-300"
              >
                {showAddPR ? 'Cancel' : '+ Add'}
              </button>
            )}
          </div>

          {showAddPR && (
            <div className="bg-zinc-900 rounded-xl p-3 mb-3 space-y-3">
              <Input
                label="Exercise name"
                value={prForm.exercise_name}
                onChange={e => setPrForm(f => ({ ...f, exercise_name: e.target.value }))}
                placeholder="e.g. Bench Press"
              />
              <div className="grid grid-cols-3 gap-2">
                <Input
                  label="1RM (kg)"
                  type="number"
                  value={prForm.one_rep_max_kg}
                  onChange={e => setPrForm(f => ({ ...f, one_rep_max_kg: e.target.value }))}
                />
                <Input
                  label="Heaviest set (kg)"
                  type="number"
                  value={prForm.heaviest_set_weight_kg}
                  onChange={e =>
                    setPrForm(f => ({ ...f, heaviest_set_weight_kg: e.target.value }))
                  }
                />
                <Input
                  label="Reps"
                  type="number"
                  value={prForm.heaviest_set_reps}
                  onChange={e => setPrForm(f => ({ ...f, heaviest_set_reps: e.target.value }))}
                />
              </div>
              <Button size="sm" onClick={addPR}>
                Save PR
              </Button>
            </div>
          )}

          {prs.length > 5 && (
            <input
              value={prSearch}
              onChange={e => setPrSearch(e.target.value)}
              placeholder="Search exercises…"
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 mb-3 focus:outline-none focus:border-green-500"
            />
          )}

          {filteredPRs.length === 0 ? (
            <p className="text-sm text-zinc-500">
              {prs.length === 0
                ? isOwnProfile
                  ? 'No PRs yet — they appear automatically when you log workouts.'
                  : 'No PRs yet.'
                : 'No matching exercises.'}
            </p>
          ) : (
            <div className="space-y-3">
              {filteredPRs.map(pr => (
                <div key={pr.id}>
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white truncate">{pr.exercise_name}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {pr.one_rep_max_kg !== null && (
                          <span className="text-xs bg-green-500/10 text-green-400 border border-green-500/20 px-2 py-0.5 rounded-full font-medium">
                            {pr.is_manual ? '' : '~'}
                            {pr.one_rep_max_kg}kg 1RM
                          </span>
                        )}
                        {pr.heaviest_set_weight_kg !== null && (
                          <span className="text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full font-medium">
                            {pr.heaviest_set_weight_kg}kg × {pr.heaviest_set_reps ?? '?'}
                          </span>
                        )}
                        <span className="text-[10px] text-zinc-600">{pr.achieved_date}</span>
                      </div>
                    </div>
                    {isOwnProfile && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => {
                            setEditingPRId(editingPRId === pr.id ? null : pr.id)
                            setEditPRForm({
                              one_rep_max_kg: pr.one_rep_max_kg?.toString() ?? '',
                              heaviest_set_weight_kg: pr.heaviest_set_weight_kg?.toString() ?? '',
                              heaviest_set_reps: pr.heaviest_set_reps?.toString() ?? '',
                            })
                          }}
                          className="text-zinc-500 hover:text-zinc-300 p-1"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => deletePR(pr.id)}
                          className="text-zinc-500 hover:text-red-400 p-1"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                  {isOwnProfile && editingPRId === pr.id && (
                    <div className="flex items-center gap-2 mt-2">
                      <input
                        type="number"
                        value={editPRForm.one_rep_max_kg}
                        onChange={e =>
                          setEditPRForm(f => ({ ...f, one_rep_max_kg: e.target.value }))
                        }
                        placeholder="1RM kg"
                        className="flex-1 bg-zinc-800 border border-zinc-600 rounded-lg px-2 py-1.5 text-white text-sm focus:outline-none focus:border-green-500"
                      />
                      <input
                        type="number"
                        value={editPRForm.heaviest_set_weight_kg}
                        onChange={e =>
                          setEditPRForm(f => ({ ...f, heaviest_set_weight_kg: e.target.value }))
                        }
                        placeholder="Set kg"
                        className="flex-1 bg-zinc-800 border border-zinc-600 rounded-lg px-2 py-1.5 text-white text-sm focus:outline-none focus:border-green-500"
                      />
                      <input
                        type="number"
                        value={editPRForm.heaviest_set_reps}
                        onChange={e =>
                          setEditPRForm(f => ({ ...f, heaviest_set_reps: e.target.value }))
                        }
                        placeholder="Reps"
                        className="w-16 bg-zinc-800 border border-zinc-600 rounded-lg px-2 py-1.5 text-white text-sm focus:outline-none focus:border-green-500"
                      />
                      <Button size="sm" onClick={() => savePREdit(pr.id)}>
                        Save
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* ── ALL-TIME STATS ── */}
        <Card>
          <p className="text-xs text-zinc-400 uppercase tracking-wide mb-3">All-time stats</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Workouts', value: workoutLogs.length.toLocaleString() },
              {
                label: 'Volume lifted',
                value:
                  totalVolume >= 1000
                    ? `${(totalVolume / 1000).toFixed(1)}t`
                    : `${Math.round(totalVolume).toLocaleString()} kg`,
              },
              { label: 'Total XP', value: profile.xp_total.toLocaleString() },
              {
                label: 'Member since',
                value: new Date(profile.created_at).toLocaleDateString('en-US', {
                  month: 'short',
                  year: 'numeric',
                }),
              },
            ].map(({ label, value }) => (
              <div key={label} className="bg-zinc-900 rounded-xl p-3">
                <p className="text-[10px] text-zinc-500 uppercase mb-1">{label}</p>
                <p className="text-lg font-black text-white">{value}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  )
}
