import { Button, Column, Grid, Tag } from '@carbon/react'
import { Link, useParams } from 'react-router'
import { formatLong, isDate } from '../../shared/dates.ts'
import { kindLabel } from '../../shared/holiday.ts'
import type { Day as DayData } from '../../shared/holiday.ts'
import { Notice } from '../components/states.tsx'
import { useApi, useTitle } from '../lib/api.ts'

export default function Day() {
  const date = useParams().date ?? ''
  const valid = isDate(date)
  const day = useApi<DayData>(valid ? `/day?date=${date}` : null)
  useTitle(valid ? formatLong(date) : 'Tanggal')
  if (!valid) return <Notice title="Tanggal ini tidak sah" body="Pakai bentuk tahun-bulan-hari, misalnya 2026-12-27." action={{ label: 'Buka kalender', to: '/' }} />
  return (
    <Grid className="page">
      <Column sm={4} md={8} lg={10}>
        {day.error ? <div><h1 className="type-page">{formatLong(date)}</h1><p className="type-lead mt-4">{day.error.message}</p><Button className="mt-6" kind="tertiary" onClick={day.retry}>Coba lagi</Button></div>
          : !day.data ? <p className="type-body text-secondary">Memuat tanggal</p>
          : (
            <>
              <h1 className="type-page">{formatLong(day.data.date)}</h1>
              <p className="type-lead mt-4 text-secondary">{day.data.weekday}. {day.data.isHoliday ? 'Hari ini libur.' : 'Hari ini bukan hari libur.'}</p>
              {day.data.marks.length > 0 && <ul className="mt-6 space-y-3">{day.data.marks.map((m) => <li key={m.kind} className="flex flex-wrap items-center gap-3"><Tag type={m.kind === 'minggu' ? 'gray' : m.kind === 'cuti_bersama' ? 'cool-gray' : 'blue'} size="sm">{kindLabel(m.kind)}</Tag><span className="type-body">{m.name}</span></li>)}</ul>}
              <p className="mt-8"><Link className="cds--link" to={`/?tahun=${day.data.date.slice(0, 4)}&bulan=${Number(day.data.date.slice(5, 7))}`}>Kembali ke bulan ini</Link></p>
            </>
          )}
      </Column>
    </Grid>
  )
}
