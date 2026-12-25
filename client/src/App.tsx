import { useEffect, useState } from 'react'
import { HealthResponseSchema, type HealthResponse } from '@cv-tailor/shared'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchHealth() {
      try {
        const res = await fetch(`${API_URL}/api/health`)
        const data: unknown = await res.json()
        setHealth(HealthResponseSchema.parse(data))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to reach API')
      }
    }

    void fetchHealth()
  }, [])

  return (
    <main className="min-h-screen bg-slate-50 p-8 text-slate-900">
      <div className="mx-auto max-w-xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight">CV-Tailor</h1>
        <p className="mt-1 text-sm text-slate-600">System Health Check</p>

        <div className="mt-4 text-sm">
          {error && <p className="text-red-600">Error: {error}</p>}
          {!error && !health && (
            <p className="text-slate-500">Checking API...</p>
          )}
          {health && (
            <p
              className={
                health.status === 'ok' ? 'text-emerald-700' : 'text-amber-700'
              }
            >
              API: <strong>{health.status}</strong> · DB:{' '}
              <strong>{health.db}</strong>
            </p>
          )}
        </div>
      </div>
    </main>
  )
}
