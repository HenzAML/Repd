import { type ReactNode } from 'react'

interface Props {
  children: ReactNode
  color?: 'green' | 'amber' | 'zinc' | 'blue' | 'red'
  className?: string
}

const colors = {
  green: 'bg-green-500/10 border-green-500/30 text-green-400',
  amber: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
  zinc: 'bg-zinc-800 border-zinc-700 text-zinc-300',
  blue: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
  red: 'bg-red-500/10 border-red-500/30 text-red-400',
}

export default function Badge({ children, color = 'zinc', className = '' }: Props) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium border px-2 py-0.5 rounded-full ${colors[color]} ${className}`}>
      {children}
    </span>
  )
}
