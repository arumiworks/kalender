import { Button, Column, Grid, Select, SelectItem, Tag } from '@carbon/react'
import { Link, useSearchParams } from 'react-router'
import { MONTHS, WEEKDAYS, todayInJakarta } from '../../shared/dates.ts'
import { kindLabel, kindShort } from '../../shared/holiday.ts'
import { useApi, useTitle } from '../lib/api.ts'
import type { Meta, Month } from '../lib/api.ts'

export default function Home() {
  const today = todayInJakarta()
  const [params, setParams] = useSearchParams()
  const year = Number(params.get('tahun') ?? today.slice(0, 4))
  const month = Number(params.get('bulan') ?? today.slice(5, 7))
  const meta = useApi<Meta>('/meta')
  const data = useApi<Month>(Number.isInteger(year) && Number.isInteger(month) ? `/month?year=${year}&month=${month}` : null)
  useTitle(MONTHS[month - 1] ? `${MONTHS[month - 1]} ${year}` : undefined)
  const years = meta.data?.years.map((y) => y.year) ?? [year]
  const set = (y: number, m: number) => setParams({ tahun: String(y), bulan: String(m) })
  const first = data.data?.days[0]
  const pad = first ? WEEKDAYS.indexOf(first.weekday as typeof WEEKDAYS[number]) : 0
  const holidays = data.data?.days.filter((d) => d.marks.some((m) => m.kind !== 'minggu')) ?? []

  return (
    <Grid className="page">
      <Column sm={4} md={8} lg={10}>
        <h1 className="type-page">Kalender libur</h1>
        <p className="type-lead mt-4 text-secondary">Libur nasional, cuti bersama, dan setiap hari Minggu. Tanggal mengikuti waktu Indonesia Barat.</p>
      </Column>
      <Column sm={4} md={8} lg={16} className="mt-8">
        <div className="flex flex-wrap items-end gap-4">
          <Select id="tahun" labelText="Tahun" value={String(year)} onChange={(e) => set(Number(e.target.value), month)}>
            {years.map((y) => <SelectItem key={y} value={String(y)} text={String(y)} />)}
          </Select>
          <Select id="bulan" labelText="Bulan" value={String(month)} onChange={(e) => set(year, Number(e.target.value))}>
            {MONTHS.map((name, i) => <SelectItem key={name} value={String(i + 1)} text={name} />)}
          </Select>
          <Button kind="tertiary" onClick={() => { const d = new Date(Date.UTC(year, month - 2, 1)); set(d.getUTCFullYear(), d.getUTCMonth() + 1) }}>Bulan sebelumnya</Button>
          <Button kind="tertiary" onClick={() => { const d = new Date(Date.UTC(year, month, 1)); set(d.getUTCFullYear(), d.getUTCMonth() + 1) }}>Bulan berikutnya</Button>
        </div>
      </Column>
      <Column sm={4} md={8} lg={16} className="mt-8">
        {data.error ? <div><p className="type-lead mb-4">{data.error.message}</p><Button kind="tertiary" onClick={data.retry}>Coba lagi</Button></div>
          : !data.data ? <p className="type-body text-secondary">Memuat kalender</p>
          : (
            <>
              <div className="cal" role="grid" aria-label={`${MONTHS[month - 1]} ${year}`}>
                {WEEKDAYS.map((d) => <div key={d} className="type-help bg-muted px-2 py-2">{d}</div>)}
                {Array.from({ length: pad }, (_, i) => <div key={`p${i}`} />)}
                {data.data.days.map((day) => (
                  <Link key={day.date} to={`/hari/${day.date}`} aria-current={day.date === today ? 'date' : undefined} className={day.isHoliday ? 'off' : undefined}>
                    <span className="tnum type-item">{Number(day.date.slice(8))}</span>
                    {day.marks.filter((m) => m.kind !== 'minggu').map((m) => <span key={m.kind} className="cal-mark type-help text-secondary" title={m.name}><span className="mark-full">{m.name}</span><span className="mark-short">{kindShort(m.kind)}</span></span>)}
                    {day.isSunday && !day.marks.some((m) => m.kind !== 'minggu') && <span className="cal-mark type-help text-secondary"><span className="mark-full">Hari Minggu</span><span className="mark-short">{kindShort('minggu')}</span></span>}
                  </Link>
                ))}
              </div>
              <h2 className="type-section mt-10">Libur nasional dan cuti bersama bulan ini</h2>
              {holidays.length === 0 ? <p className="type-lead mt-4 text-secondary">Tidak ada libur nasional atau cuti bersama di bulan ini. Hari Minggu tetap libur.</p>
                : <ul className="mt-4 divide-y divide-line">{holidays.map((day) => (
                  <li key={day.date} className="py-3">
                    <Link className="cds--link" to={`/hari/${day.date}`}>{Number(day.date.slice(8))} {MONTHS[month - 1]} {year}</Link>
                    <span className="ml-3 type-body">{day.marks.filter((m) => m.kind !== 'minggu').map((m) => m.name).join(', ')}</span>
                    <span className="ml-3">{day.marks.filter((m) => m.kind !== 'minggu').map((m) => <Tag key={m.kind} type={m.kind === 'cuti_bersama' ? 'cool-gray' : 'blue'} size="sm">{kindLabel(m.kind)}</Tag>)}</span>
                  </li>
                ))}</ul>}
            </>
          )}
      </Column>
    </Grid>
  )
}
