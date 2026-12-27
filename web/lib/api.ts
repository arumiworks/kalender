import { useEffect, useState } from 'react'
import type { Day, Kind } from '../../shared/holiday.ts'

export type Meta = { updatedAt: string | null; zone: string; years: { year: number; source: string; sourceUrl: string; legal: string; legalUrl: string; liburNasional: number; cutiBersama: number }[]; provinces: number; places: number }
export type RegionList = { provinces: { code: string; name: string; zone: string; zoneLabel: string; children: { code: string; name: string; kind: string }[] }[] }
export type Place = { code: string; name: string; kind: string; zone: string; parent: string | null }
export type Month = { year: number; month: number; id: string; source: string; wilayah: Place | null; zoneLabel: string; localSources: { source: string; sourceUrl: string }[]; localDays: number; days: Day[] }
export type HolidayList = { year: number; month: number | null; kind: Kind | null; total: number; items: { date: string; name: string; kind: Kind; label: string; weekday: string }[] }

export class ApiError extends Error { constructor(public status: number, message: string) { super(message) } }
const cache = new Map<string, unknown>()
export async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  if (cache.has(path)) return cache.get(path) as T
  const r = await fetch(`/api/v1${path}`, signal ? { signal } : {})
  const body = await r.json().catch(() => null) as { message?: string } | null
  if (!r.ok || !body) throw new ApiError(r.status, body?.message ?? 'Data belum bisa dimuat. Coba lagi.')
  cache.set(path, body)
  return body as T
}
export function useApi<T>(path: string | null) {
  const [state, set] = useState<{ path: string | null; data?: T; error?: ApiError }>({ path: null })
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!path) return
    const c = new AbortController()
    get<T>(path, c.signal).then((data) => set({ path, data }), (e) => { if (!c.signal.aborted) set({ path, error: e instanceof ApiError ? e : new ApiError(0, 'Sambungan terputus. Coba lagi.') }) })
    return () => c.abort()
  }, [path, n])
  const fresh = state.path === path
  return { data: state.data, error: fresh ? state.error : undefined, loading: !fresh, retry: () => { set({ path: null }); setN((x) => x + 1) } }
}
export const useTitle = (t?: string) => useEffect(() => { document.title = t ? `${t} | Kalender` : 'Kalender' }, [t])
