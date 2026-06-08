export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type Goal = 'bulk' | 'cut' | 'maintain'
export type SplitType = 'upper' | 'lower' | 'push' | 'pull' | 'legs' | 'full'
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export type MealSource = 'photo' | 'text' | 'manual'
export type ChallengeStatus = 'active' | 'completed' | 'failed' | 'disputed'
export type ChallengeFrequency = 'weekly' | 'total'
export type ChatRole = 'user' | 'assistant'
export type GoalType = 'weight' | 'body_fat' | 'custom'
export type GoalStatus = 'active' | 'completed' | 'abandoned'

export interface Exercise {
  name: string
  sets: number
  reps: number
  weight_kg: number
}

export interface Measurements {
  chest_cm?: number
  waist_cm?: number
  hips_cm?: number
  arm_cm?: number
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string | null
          avatar_url: string | null
          goal: Goal | null
          calories_target: number
          protein_target: number
          fat_target: number
          sugar_target: number
          split: string | null
          weekly_workout_goal: number
          weight_kg: number | null
          height_cm: number | null
          age: number | null
          xp_total: number
          streak_days: number
          streak_last_date: string | null
          created_at: string
        }
        Insert: Partial<Database['public']['Tables']['profiles']['Row']> & { id: string }
        Update: Partial<Database['public']['Tables']['profiles']['Row']>
      }
      groups: {
        Row: {
          id: string
          name: string
          invite_code: string
          created_by: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['groups']['Row'], 'id' | 'invite_code' | 'created_at'>
        Update: Partial<Database['public']['Tables']['groups']['Row']>
      }
      group_members: {
        Row: {
          id: string
          group_id: string
          user_id: string
          joined_at: string
        }
        Insert: Omit<Database['public']['Tables']['group_members']['Row'], 'id' | 'joined_at'>
        Update: Partial<Database['public']['Tables']['group_members']['Row']>
      }
      workout_logs: {
        Row: {
          id: string
          user_id: string
          name: string
          split_type: SplitType | null
          exercises: Exercise[]
          duration_min: number | null
          xp_earned: number
          logged_date: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['workout_logs']['Row'], 'id' | 'xp_earned' | 'created_at'>
        Update: Partial<Database['public']['Tables']['workout_logs']['Row']>
      }
      meal_logs: {
        Row: {
          id: string
          user_id: string
          name: string
          meal_type: MealType
          calories: number
          protein_g: number
          carbs_g: number
          fat_g: number
          sugar_g: number
          source: MealSource
          logged_date: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['meal_logs']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['meal_logs']['Row']>
      }
      body_logs: {
        Row: {
          id: string
          user_id: string
          weight_kg: number | null
          body_fat_pct: number | null
          measurements: Measurements | null
          logged_date: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['body_logs']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['body_logs']['Row']>
      }
      habit_logs: {
        Row: {
          id: string
          user_id: string
          habit: string
          logged_date: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['habit_logs']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['habit_logs']['Row']>
      }
      challenges: {
        Row: {
          id: string
          group_id: string
          challenger_id: string
          opponent_id: string
          goal_description: string
          stake_thb: number
          frequency: ChallengeFrequency
          target_count: number
          start_date: string
          end_date: string
          status: ChallengeStatus
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['challenges']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['challenges']['Row']>
      }
      challenge_weeks: {
        Row: {
          id: string
          challenge_id: string
          user_id: string
          week_number: number
          actual_count: number
          confirmed_by_opponent: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['challenge_weeks']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['challenge_weeks']['Row']>
      }
      ai_chat_logs: {
        Row: {
          id: string
          user_id: string
          role: ChatRole
          content: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['ai_chat_logs']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['ai_chat_logs']['Row']>
      }
      personal_records: {
        Row: {
          id: string
          user_id: string
          exercise_name: string
          one_rep_max_kg: number | null
          heaviest_set_weight_kg: number | null
          heaviest_set_reps: number | null
          achieved_date: string
          is_manual: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['personal_records']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['personal_records']['Row']>
      }
      fitness_goals: {
        Row: {
          id: string
          user_id: string
          title: string
          type: GoalType
          target_value: number | null
          current_value: number | null
          unit: string | null
          target_date: string | null
          status: GoalStatus
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['fitness_goals']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['fitness_goals']['Row']>
      }
    }
  }
}

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Group = Database['public']['Tables']['groups']['Row']
export type GroupMember = Database['public']['Tables']['group_members']['Row']
export type WorkoutLog = Database['public']['Tables']['workout_logs']['Row']
export type MealLog = Database['public']['Tables']['meal_logs']['Row']
export type BodyLog = Database['public']['Tables']['body_logs']['Row']
export type HabitLog = Database['public']['Tables']['habit_logs']['Row']
export type Challenge = Database['public']['Tables']['challenges']['Row']
export type ChallengeWeek = Database['public']['Tables']['challenge_weeks']['Row']
export type AiChatLog = Database['public']['Tables']['ai_chat_logs']['Row']
export type PersonalRecord = Database['public']['Tables']['personal_records']['Row']
export type FitnessGoal = Database['public']['Tables']['fitness_goals']['Row']

export interface RankInfo {
  label: string
  next: string | null
  nextXp: number | null
}

export function getRank(xp: number): RankInfo {
  if (xp >= 10000) return { label: 'Legend', next: null, nextXp: null }
  if (xp >= 4000) return { label: 'Beast', next: 'Legend', nextXp: 10000 }
  if (xp >= 1500) return { label: 'Consistent', next: 'Beast', nextXp: 4000 }
  if (xp >= 500) return { label: 'Regular', next: 'Consistent', nextXp: 1500 }
  return { label: 'Newbie', next: 'Regular', nextXp: 500 }
}

export function today(): string {
  return new Date().toISOString().split('T')[0]
}

export function startOfWeek(): string {
  const d = new Date()
  const day = d.getDay()
  const diff = (day === 0 ? -6 : 1) - day
  d.setDate(d.getDate() + diff)
  return d.toISOString().split('T')[0]
}
