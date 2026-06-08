import { type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import BottomNav from './BottomNav'
import TopBar from './TopBar'

interface Props {
  title: string
  streak?: number
  xp?: number
  showSignOut?: boolean
  children: ReactNode
}

const NAV = [
  {
    to: '/dashboard',
    label: 'Home',
    icon: (active: boolean) => (
      <svg className={`w-5 h-5 ${active ? 'text-green-400' : 'text-zinc-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    to: '/workout',
    label: 'Workout',
    icon: (active: boolean) => (
      <svg className={`w-5 h-5 ${active ? 'text-green-400' : 'text-zinc-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12h15m0 0l-6.75-6.75M19.5 12l-6.75 6.75" />
      </svg>
    ),
  },
  {
    to: '/meal',
    label: 'Meal',
    icon: (active: boolean) => (
      <svg className={`w-5 h-5 ${active ? 'text-green-400' : 'text-zinc-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m8.66-10H20M4 12H3.34M17.66 6.34l-.71.71M7.05 16.95l-.71.71M17.66 17.66l-.71-.71M7.05 7.05l-.71-.71" />
      </svg>
    ),
  },
  {
    to: '/group',
    label: 'Group',
    icon: (active: boolean) => (
      <svg className={`w-5 h-5 ${active ? 'text-green-400' : 'text-zinc-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    to: '/coach',
    label: 'Coach',
    icon: (active: boolean) => (
      <svg className={`w-5 h-5 ${active ? 'text-green-400' : 'text-zinc-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
      </svg>
    ),
  },
  {
    to: '/feedback',
    label: 'Feedback',
    icon: (active: boolean) => (
      <svg className={`w-5 h-5 ${active ? 'text-green-400' : 'text-zinc-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
      </svg>
    ),
  },
  {
    to: '/profile',
    label: 'Profile',
    icon: (active: boolean) => (
      <svg className={`w-5 h-5 ${active ? 'text-green-400' : 'text-zinc-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
  },
]

export default function AppShell({ title, streak, xp, showSignOut, children }: Props) {
  const navigate = useNavigate()

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/auth', { replace: true })
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-52 shrink-0 fixed top-0 left-0 h-screen bg-zinc-900 border-r border-zinc-800 z-40">
        <div className="px-5 h-14 flex items-center gap-2 border-b border-zinc-800">
          <span className="text-lg font-black text-white tracking-tight">Repd</span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 uppercase tracking-wide">
            Pre-Alpha
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {NAV.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-green-500/10 text-green-400'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {icon(isActive)}
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-zinc-800 space-y-2">
          {streak !== undefined && streak > 0 && (
            <div className="flex items-center gap-2 text-amber-400 text-sm font-bold">
              🔥 <span>{streak} day streak</span>
            </div>
          )}
          {xp !== undefined && (
            <div className="text-zinc-500 text-xs font-mono">{xp} XP total</div>
          )}
          <button
            onClick={signOut}
            className="flex items-center gap-2 text-zinc-500 hover:text-zinc-300 text-sm transition-colors mt-1"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Sign out
          </button>
        </div>
      </aside>

      {/* Content area */}
      <div className="flex-1 md:ml-52 flex flex-col min-h-screen">
        {/* Mobile top bar */}
        <div className="md:hidden">
          <TopBar title={title} streak={streak} xp={xp} showSignOut={showSignOut} />
        </div>

        <main className="flex-1 w-full max-w-4xl px-4 md:px-8 pb-24 md:pb-10 pt-4 md:pt-6">
          {/* Desktop page title */}
          <h1 className="hidden md:block text-2xl font-black text-white mb-6">{title}</h1>
          {children}
        </main>

        {/* Mobile bottom nav */}
        <div className="md:hidden">
          <BottomNav />
        </div>
      </div>
    </div>
  )
}
