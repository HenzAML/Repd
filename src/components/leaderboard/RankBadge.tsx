import { getRank } from '../../types/database'

interface Props {
  xp: number
}

const RANK_COLORS: Record<string, string> = {
  Newbie: 'bg-zinc-700 text-zinc-300',
  Regular: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
  Consistent: 'bg-green-500/20 text-green-400 border border-green-500/30',
  Beast: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
  Legend: 'bg-purple-500/20 text-purple-400 border border-purple-500/30',
}

export default function RankBadge({ xp }: Props) {
  const rank = getRank(xp)
  return (
    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${RANK_COLORS[rank.label] ?? ''}`}>
      {rank.label}
    </span>
  )
}
