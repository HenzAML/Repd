interface Props {
  habit: string
  label: string
  emoji: string
  checked: boolean
  onToggle: (habit: string) => void
}

export default function HabitRow({ habit, label, emoji, checked, onToggle }: Props) {
  return (
    <button
      onClick={() => onToggle(habit)}
      className={`flex items-center gap-3 w-full p-3 rounded-xl border transition-colors min-h-[44px] ${
        checked
          ? 'bg-green-500/10 border-green-500/30 text-green-400'
          : 'bg-zinc-800/50 border-zinc-800 text-zinc-400 hover:border-zinc-700'
      }`}
    >
      <span className="text-xl">{emoji}</span>
      <span className="text-sm font-medium">{label}</span>
      <div className={`ml-auto w-5 h-5 rounded-full border-2 flex items-center justify-center ${
        checked ? 'border-green-500 bg-green-500' : 'border-zinc-600'
      }`}>
        {checked && (
          <svg className="w-3 h-3 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
    </button>
  )
}
