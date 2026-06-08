import { useState } from 'react'
import AppShell from '../components/layout/AppShell'
import Card from '../components/ui/Card'
import BodyForm from '../components/logging/BodyForm'
import { useBodyLogs } from '../hooks/useBodyLogs'
import { useProfile } from '../hooks/useProfile'

export default function BodyPage() {
  const { profile } = useProfile()
  const { logs, refetch } = useBodyLogs()
  const [showForm, setShowForm] = useState(false)

  const latest = logs[0]

  async function handleSuccess() {
    setShowForm(false)
    await refetch()
  }

  return (
    <AppShell title="Body" streak={profile?.streak_days} xp={profile?.xp_total}>
      <div className="space-y-4">
        {/* Current weight */}
        {latest && (
          <Card>
            <p className="text-xs text-zinc-400 uppercase tracking-wide mb-1">Current weight</p>
            <div className="flex items-end gap-2">
              <span className="text-4xl font-black text-white">{latest.weight_kg}</span>
              <span className="text-zinc-400 mb-1">kg</span>
            </div>
            {latest.body_fat_pct && (
              <p className="text-sm text-zinc-400 mt-1">{latest.body_fat_pct}% body fat</p>
            )}
            <p className="text-xs text-zinc-500 mt-1">{latest.logged_date}</p>
          </Card>
        )}

        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="w-full py-4 border-2 border-dashed border-zinc-700 rounded-xl text-zinc-400 hover:border-green-500/50 hover:text-green-400 transition-colors text-sm font-medium"
          >
            + Log body
          </button>
        ) : (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-white">Log body</h2>
              <button onClick={() => setShowForm(false)} className="text-zinc-500 hover:text-zinc-300 text-sm">Cancel</button>
            </div>
            <BodyForm onSuccess={handleSuccess} />
          </Card>
        )}

        {logs.length > 1 && (
          <div>
            <p className="text-xs text-zinc-400 uppercase tracking-wide mb-2">History</p>
            <div className="space-y-2">
              {logs.slice(0, 10).map((log, i) => {
                const prev = logs[i + 1]
                const diff = prev?.weight_kg ? Number((log.weight_kg! - prev.weight_kg).toFixed(1)) : null
                return (
                  <Card key={log.id}>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-3">
                          {log.weight_kg && (
                            <p className="text-white font-semibold">{log.weight_kg} kg</p>
                          )}
                          {log.body_fat_pct && (
                            <p className="text-orange-400 font-semibold">{log.body_fat_pct}% BF</p>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500">{log.logged_date}</p>
                      </div>
                      {diff !== null && (
                        <span className={`text-sm font-bold ${diff > 0 ? 'text-red-400' : diff < 0 ? 'text-green-400' : 'text-zinc-400'}`}>
                          {diff > 0 ? '+' : ''}{diff} kg
                        </span>
                      )}
                    </div>
                  </Card>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
