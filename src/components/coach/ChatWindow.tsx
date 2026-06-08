import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  chatWithCoach,
  buildCoachSystemPrompt,
  type CoachContext,
  type ToolCallResult,
  type ApiMessage,
} from '../../lib/openrouter'
import { today } from '../../types/database'
import { detectAndSavePRs } from '../../lib/prDetection'
import type { AiChatLog } from '../../types/database'

interface Props {
  coachContext: CoachContext
  onDataChange?: () => void
}

async function executeToolCall(tc: ToolCallResult, userId: string): Promise<string> {
  try {
    switch (tc.name) {
      case 'add_meal': {
        const { error } = await supabase.from('meal_logs').insert({
          user_id: userId,
          name: tc.args.name,
          meal_type: tc.args.meal_type,
          calories: tc.args.calories ?? 0,
          protein_g: tc.args.protein_g ?? 0,
          carbs_g: tc.args.carbs_g ?? 0,
          fat_g: tc.args.fat_g ?? 0,
          source: 'manual',
          logged_date: today(),
        })
        if (error) return JSON.stringify({ success: false, error: error.message })
        await supabase.rpc('update_streak', { p_user_id: userId })
        return JSON.stringify({ success: true })
      }

      case 'update_meal': {
        const { meal_id, ...fields } = tc.args
        const { error } = await supabase
          .from('meal_logs')
          .update(fields)
          .eq('id', meal_id as string)
          .eq('user_id', userId)
        if (error) return JSON.stringify({ success: false, error: error.message })
        return JSON.stringify({ success: true })
      }

      case 'delete_meal': {
        const { error } = await supabase
          .from('meal_logs')
          .delete()
          .eq('id', tc.args.meal_id as string)
          .eq('user_id', userId)
        if (error) return JSON.stringify({ success: false, error: error.message })
        return JSON.stringify({ success: true })
      }

      case 'add_workout': {
        const exercises = (tc.args.exercises as Array<{ name: string; sets: number; reps: number; weight_kg: number }>) ?? []
        const { error } = await supabase.from('workout_logs').insert({
          user_id: userId,
          name: tc.args.name,
          split_type: tc.args.split_type ?? null,
          exercises,
          duration_min: tc.args.duration_min ?? null,
          logged_date: today(),
        })
        if (error) return JSON.stringify({ success: false, error: error.message })
        await supabase.rpc('update_streak', { p_user_id: userId })
        if (exercises.length > 0) await detectAndSavePRs(userId, exercises, today())
        return JSON.stringify({ success: true })
      }

      case 'update_workout': {
        const { workout_id, ...fields } = tc.args
        const { error } = await supabase
          .from('workout_logs')
          .update(fields)
          .eq('id', workout_id as string)
          .eq('user_id', userId)
        if (error) return JSON.stringify({ success: false, error: error.message })
        return JSON.stringify({ success: true })
      }

      case 'delete_workout': {
        const { error } = await supabase
          .from('workout_logs')
          .delete()
          .eq('id', tc.args.workout_id as string)
          .eq('user_id', userId)
        if (error) return JSON.stringify({ success: false, error: error.message })
        return JSON.stringify({ success: true })
      }

      case 'log_body': {
        const { error } = await supabase.from('body_logs').insert({
          user_id: userId,
          weight_kg: tc.args.weight_kg ?? null,
          body_fat_pct: tc.args.body_fat_pct ?? null,
          logged_date: today(),
        })
        if (error) return JSON.stringify({ success: false, error: error.message })
        if (tc.args.weight_kg) {
          await supabase.from('profiles').update({ weight_kg: tc.args.weight_kg }).eq('id', userId)
        }
        await supabase.rpc('update_streak', { p_user_id: userId })
        return JSON.stringify({ success: true })
      }

      default:
        return JSON.stringify({ success: false, error: 'Unknown tool' })
    }
  } catch (e) {
    return JSON.stringify({ success: false, error: String(e) })
  }
}

export default function ChatWindow({ coachContext, onDataChange }: Props) {
  const [messages, setMessages] = useState<AiChatLog[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function loadHistory() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('ai_chat_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true })
        .limit(50)
      setMessages((data as AiChatLog[]) ?? [])
      setLoaded(true)
    }
    loadHistory()
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend() {
    const text = input.trim()
    if (!text || sending) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    setInput('')
    setSending(true)

    const userLog: AiChatLog = {
      id: crypto.randomUUID(),
      user_id: user.id,
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, userLog])
    await supabase.from('ai_chat_logs').insert({ user_id: user.id, role: 'user', content: text })

    // Build text-only history for the API (tool call mechanics are transient, not persisted)
    const apiMessages: ApiMessage[] = [...messages.slice(-9), userLog].map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }))
    const systemPrompt = buildCoachSystemPrompt(coachContext)

    try {
      let result = await chatWithCoach(apiMessages, systemPrompt)

      if (result.toolCalls.length > 0) {
        // Execute all tool calls in parallel
        const toolResults = await Promise.all(
          result.toolCalls.map(async (tc) => ({
            role: 'tool' as const,
            content: await executeToolCall(tc, user.id),
            tool_call_id: tc.id,
          })),
        )

        // Second call: get the AI's text confirmation after seeing tool results
        const messagesWithTools = [...apiMessages, result.rawAssistantMessage, ...toolResults]
        result = await chatWithCoach(messagesWithTools, systemPrompt, false)

        onDataChange?.()
      }

      const finalText = result.text ?? 'Done.'
      const assistantLog: AiChatLog = {
        id: crypto.randomUUID(),
        user_id: user.id,
        role: 'assistant',
        content: finalText,
        created_at: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, assistantLog])
      await supabase.from('ai_chat_logs').insert({ user_id: user.id, role: 'assistant', content: finalText })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      console.error('Coach error:', msg)
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          user_id: user.id,
          role: 'assistant',
          content: `Something went wrong. Try again.`,
          created_at: new Date().toISOString(),
        },
      ])
    } finally {
      setSending(false)
    }
  }

  if (!loaded) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto space-y-3 pb-2 min-h-[300px] max-h-[60vh]">
        {messages.length === 0 && (
          <p className="text-zinc-500 text-sm text-center py-8">
            Hey {coachContext.username}! Ask me anything, or tell me to log a meal, workout, or body data.
          </p>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                msg.role === 'user'
                  ? 'bg-green-500 text-black font-medium rounded-br-sm'
                  : 'bg-zinc-800 text-zinc-100 rounded-bl-sm'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-zinc-800 rounded-2xl rounded-bl-sm px-4 py-2.5">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2 mt-3 pt-3 border-t border-zinc-800">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
          placeholder="Ask your coach or log anything…"
          disabled={sending}
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-green-500 min-h-[44px]"
        />
        <button
          onClick={handleSend}
          disabled={sending || !input.trim()}
          className="bg-green-500 text-black rounded-xl px-4 font-bold text-sm hover:bg-green-400 disabled:opacity-50 transition-colors min-h-[44px] min-w-[44px]"
        >
          ↑
        </button>
      </div>
    </div>
  )
}
