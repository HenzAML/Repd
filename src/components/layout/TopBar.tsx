import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

interface Props {
  title: string
  streak?: number
  xp?: number
  showSignOut?: boolean
}

export default function TopBar({ title, streak, xp, showSignOut }: Props) {
  const navigate = useNavigate()

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/auth', { replace: true })
  }

  return (
    <header className="sticky top-0 bg-zinc-950/90 backdrop-blur border-b border-zinc-800 z-40">
      <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <h1 className="text-lg font-bold text-white">{title}</h1>
          {title === 'Repd' && (
            <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 uppercase tracking-wide">
              Alpha
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {streak !== undefined && streak > 0 && (
            <span className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold px-2 py-1 rounded-full">
              🔥 {streak}
            </span>
          )}
          {xp !== undefined && (
            <span className="bg-zinc-800 text-zinc-300 text-xs font-mono px-2 py-1 rounded-full">
              {xp} XP
            </span>
          )}
          {showSignOut && (
            <button
              onClick={signOut}
              className="text-zinc-500 hover:text-zinc-300 p-1"
              aria-label="Sign out"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
