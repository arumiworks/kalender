import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '../web/app.tsx'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('pages', () => {
  it('shows the month calendar from the API', async () => {
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      if (url.includes('/api/v1/meta')) return Response.json({ updatedAt: '2026-12-26T00:00:00Z', zone: 'Asia/Jakarta', years: [{ year: 2026, source: 'SKB 3 Menteri', sourceUrl: 'https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2026', legal: 'SKB', legalUrl: 'https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2026', liburNasional: 17, cutiBersama: 8 }] })
      if (url.includes('/api/v1/regions')) return Response.json({ provinces: [{ code: '51', name: 'Bali', zone: 'Asia/Makassar', zoneLabel: 'WITA', children: [{ code: '51.03', name: 'Kabupaten Badung', kind: 'kabupaten' }] }] })
      if (url.includes('/api/v1/month')) {
        return Response.json({
          year: 2026, month: 12, id: '2026-12', source: 'SKB 3 Menteri', wilayah: null, zoneLabel: 'WIB', localSources: [],
          days: [
            { date: '2026-12-25', weekday: 'Jumat', isSunday: false, isHoliday: true, marks: [{ kind: 'libur_nasional', name: 'Kelahiran Yesus Kristus' }] },
            { date: '2026-12-27', weekday: 'Minggu', isSunday: true, isHoliday: true, marks: [{ kind: 'minggu', name: 'Hari Minggu' }] },
          ],
        })
      }
      return new Response('missing', { status: 404 })
    })
    render(<MemoryRouter initialEntries={['/?tahun=2026&bulan=12']}><App /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: 'Kalender libur' })).toBeTruthy()
    expect((await screen.findAllByText('Kelahiran Yesus Kristus')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Hari Minggu').length).toBeGreaterThan(0)
    expect(screen.getByText('Libur nasional')).toBeTruthy()
    expect(screen.queryByText('Libur nasional, cuti bersama, libur daerah, dan setiap hari Minggu. Waktu WIB.')).toBeNull()
  })
})
