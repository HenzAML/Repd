import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { chatWithCoach, buildCoachSystemPrompt, type CoachContext } from '../../lib/openrouter'
import type { AiChatLog } from '../../types/database'

interface Props {
  coachContext: CoachContext
}

export default function ChatWindow({ coachContext }: Props) {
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

    const history = [...messages.slice(-9), userLog].map((m) => ({ role: m.role, content: m.content }))
    const systemPrompt = buildCoachSystemPrompt(coachContext)

    try {
      const reply = await chatWithCoach(history, systemPrompt)
      const assistantLog: AiChatLog = {
        id: crypto.randomUUID(),
        user_id: user.id,
        role: 'assistant',
        content: reply,
        created_at: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, assistantLog])
      await supabase.from('ai_chat_logs').insert({ user_id: user.id, role: 'assistant', content: reply })
    } catch {
      setMessages((prev) => [...prev, {
        id: crypto.randomUUID(),
        user_id: user.id,
        role: 'assistant',
        content: 'Sorry, something went wrong. Try again.',
        created_at: new Date().toISOString(),
      }])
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
            Hey {coachContext.username}! Ask me anything about your training or nutrition.
          </p>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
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
          placeholder="Ask your coach…"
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
