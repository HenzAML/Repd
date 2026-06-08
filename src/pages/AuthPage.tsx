import { Auth } from '@supabase/auth-ui-react'
import { ThemeSupa } from '@supabase/auth-ui-shared'
import { supabase } from '../lib/supabase'

export default function AuthPage() {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-4xl font-black text-green-400 tracking-tight">Repd</h1>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 uppercase tracking-wide self-end mb-1">
              Alpha
            </span>
          </div>
          <p className="text-zinc-400 mt-1 text-sm">Train. Track. Win.</p>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <Auth
            supabaseClient={supabase}
            appearance={{
              theme: ThemeSupa,
              variables: {
                default: {
                  colors: {
                    brand: '#4ade80',
                    brandAccent: '#22c55e',
                    inputBackground: '#18181b',
                    inputBorder: '#3f3f46',
                    inputText: '#f4f4f5',
                    inputPlaceholder: '#71717a',
                  },
                },
              },
              style: {
                button: {
                  borderRadius: '0.5rem',
                  fontWeight: '600',
                },
                input: {
                  borderRadius: '0.5rem',
                },
                anchor: {
                  color: '#4ade80',
                },
              },
            }}
            providers={[]}
            redirectTo={window.location.origin}
          />
        </div>
      </div>
    </div>
  )
}
