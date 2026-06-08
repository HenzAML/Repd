import { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import AppShell from '../components/layout/AppShell'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import { useProfile } from '../hooks/useProfile'

interface FeedbackRow {
  id: string
  user_id: string
  content: string
  created_at: string
  profiles: { username: string | null } | null
}

function timeAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const MAX_CHARS = 500

export default function FeedbackPage() {
  const { profile } = useProfile()
  const [feedbacks, setFeedbacks] = useState<FeedbackRow[]>([])
  const [loading, setLoading] = useState(true)
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setCurrentUserId(user?.id ?? null)
    })
    loadFeedbacks()
  }, [])

  async function loadFeedbacks() {
    const { data, error } = await supabase
      .from('feedbacks')
      .select('id, user_id, content, created_at')
      .order('created_at', { ascending: false })

    const rows = data as Array<{ id: string; user_id: string; content: string; created_at: string }> | null

    if (error || !rows?.length) {
      setFeedbacks([])
      setLoading(false)
      return
    }

    const userIds = [...new Set(rows.map((f) => f.user_id))]
    const { data: profileData } = await supabase
      .from('profiles')
      .select('id, username')
      .in('id', userIds)

    const nameMap: Record<string, string | null> = {}
    for (const p of (profileData ?? []) as Array<{ id: string; username: string | null }>) {
      nameMap[p.id] = p.username
    }

    setFeedbacks(
      rows.map((f) => ({ ...f, profiles: { username: nameMap[f.user_id] ?? null } }))
    )
    setLoading(false)
  }

  async function handleSubmit() {
    const text = content.trim()
    if (!text || submitting) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setSubmitting(true)
    setSubmitError('')
    const { error } = await supabase.from('feedbacks').insert({
      user_id: user.id,
      content: text,
    })
    if (error) {
      setSubmitError(error.message)
    } else {
      setContent('')
      await loadFeedbacks()
      textareaRef.current?.blur()
    }
    setSubmitting(false)
  }

  async function handleDelete(id: string) {
    await supabase.from('feedbacks').delete().eq('id', id)
    setFeedbacks((prev) => prev.filter((f) => f.id !== id))
  }

  return (
    <AppShell title="Feedback" streak={profile?.streak_days} xp={profile?.xp_total}>
      <div className="space-y-4">
        {/* Compose */}
        <Card className="space-y-3">
          <p className="text-xs text-zinc-400 uppercase tracking-wide">Share feedback</p>
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value.slice(0, MAX_CHARS))}
            placeholder="What do you think? Suggestions, bugs, ideas…"
            rows={3}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-green-500 resize-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit()
            }}
          />
          <div className="flex items-center justify-between">
            <span className={`text-xs ${content.length >= MAX_CHARS ? 'text-rose-400' : 'text-zinc-600'}`}>
              {content.length}/{MAX_CHARS}
            </span>
            <Button size="sm" onClick={handleSubmit} disabled={submitting || !content.trim()}>
              {submitting ? 'Posting…' : 'Post'}
            </Button>
          </div>
          {submitError && <p className="text-red-400 text-xs">{submitError}</p>}
        </Card>

        {/* Feed */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : feedbacks.length === 0 ? (
          <p className="text-zinc-500 text-sm text-center py-8">No feedback yet. Be the first!</p>
        ) : (
          <div className="space-y-2">
            {feedbacks.map((fb) => (
              <Card key={fb.id}>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-zinc-700 border border-zinc-600 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-zinc-300">
                      {(fb.profiles?.username ?? '?')[0].toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-white">
                        {fb.profiles?.username ?? 'Unknown'}
                      </span>
                      <span className="text-xs text-zinc-500">{timeAgo(fb.created_at)}</span>
                    </div>
                    <p className="text-sm text-zinc-300 whitespace-pre-wrap break-words">{fb.content}</p>
                  </div>
                  {fb.user_id === currentUserId && (
                    <button
                      onClick={() => handleDelete(fb.id)}
                      className="text-zinc-600 hover:text-rose-400 transition-colors p-1 shrink-0"
                      aria-label="Delete"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}
