import { type ReactNode } from 'react'
import BottomNav from './BottomNav'
import TopBar from './TopBar'

interface Props {
  title: string
  streak?: number
  xp?: number
  showSignOut?: boolean
  children: ReactNode
}

export default function AppShell({ title, streak, xp, showSignOut, children }: Props) {
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      <TopBar title={title} streak={streak} xp={xp} showSignOut={showSignOut} />
      <main className="flex-1 max-w-lg mx-auto w-full px-4 pb-24 pt-4">
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
