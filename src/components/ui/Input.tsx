import { type InputHTMLAttributes, forwardRef } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

const Input = forwardRef<HTMLInputElement, Props>(({ label, error, className = '', onFocus, ...props }, ref) => (
  <div className="flex flex-col gap-1">
    {label && <label className="text-xs text-zinc-400 uppercase tracking-wide">{label}</label>}
    <input
      ref={ref}
      className={`bg-zinc-800 border ${error ? 'border-red-500' : 'border-zinc-700'} rounded-lg px-3 py-2.5 text-white placeholder-zinc-500 focus:outline-none focus:border-green-500 min-h-[44px] ${className}`}
      onFocus={(e) => { e.target.select(); onFocus?.(e) }}
      {...props}
    />
    {error && <span className="text-xs text-red-400">{error}</span>}
  </div>
))

Input.displayName = 'Input'
export default Input
