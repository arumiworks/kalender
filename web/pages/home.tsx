import { Button, Column, Grid, Select, SelectItem } from '@carbon/react'
import { Link, useSearchParams } from 'react-router'
import { MONTHS, WEEKDAYS, shiftMonth, todayIn } from '../../shared/dates.ts'
import { kindLabel, kindShort } from '../../shared/holiday.ts'
import { useApi, useTitle } from '../lib/api.ts'
import type { Meta, Month, RegionList } from '../lib/api.ts'

export default function Home() {
  const [params, setParams] = useSearchParams()
  const wilayah = params.get('wilayah') ?? ''
  const regions = useApi<RegionList>('/regions')
  const provinceCode = wilayah.slice(0, 2)
  const province = regions.data?.provinces.find((p) => p.code === provinceCode)
  const place = wilayah.includes('.') ? province?.children.find((c) => c.code === wilayah) : province
  const today = todayIn(province?.zone ?? 'Asia/Jakarta')
  const year = Number(params.get('tahun') ?? today.slice(0, 4))
  const month = Number(params.get('bulan') ?? today.slice(5, 7))
  const meta = useApi<Meta>('/meta')
  const query = `year=${year}&month=${month}${wilayah ? `&wilayah=${wilayah}` : ''}`
  const data = useApi<Month>(Number.isInteger(year) && Number.isInteger(month) ? `/month?${query}` : null)
  useTitle(MONTHS[month - 1] ? `${MONTHS[month - 1]} ${year}` : undefined)
  const stored = meta.data?.years.map((y) => y.year)
  const missing = stored !== undefined && !stored.includes(year)
  const years = missing ? [...stored, year].sort((a, b) => a - b) : stored ?? [year]
  const step = (delta: number) => { const to = shiftMonth(year, month, delta); return { disabled: stored !== undefined && !stored.includes(to.year), onClick: () => set({ tahun: String(to.year), bulan: String(to.month) }) } }
  const set = (next: Record<string, string>) => setParams((prev) => { const n = new URLSearchParams(prev); for (const [k, v] of Object.entries(next)) { if (v) n.set(k, v); else n.delete(k) } return n })
  const dayTo = (date: string) => `/hari/${date}${wilayah ? `?wilayah=${wilayah}` : ''}`
  const first = data.data?.days[0]
  const pad = first ? WEEKDAYS.indexOf(first.weekday as typeof WEEKDAYS[number]) : 0
  const holidays = data.data?.days.filter((d) => d.marks.some((m) => m.kind !== 'minggu')) ?? []

  return (
    <Grid className="page">
      <Column sm={4} md={8} lg={10}>
        <h1 className="type-page">Kalender libur</h1>
        <p className="type-lead mt-4 text-secondary">{place ? `${place.name}. ` : ''}Waktu {data.data?.zoneLabel ?? 'WIB'}.</p>
      </Column>
      <Column sm={4} md={8} lg={16} className="mt-8">
        <div className="flex flex-wrap items-end gap-4">
          <Select id="provinsi" labelText="Provinsi" value={provinceCode} onChange={(e) => set({ wilayah: e.target.value })}>
            <SelectItem value="" text="Indonesia" />
            {(regions.data?.provinces ?? []).map((p) => <SelectItem key={p.code} value={p.code} text={p.name} />)}
          </Select>
          <Select id="kabupaten" labelText="Kabupaten atau kota" value={wilayah.includes('.') ? wilayah : ''} disabled={!province} onChange={(e) => set({ wilayah: e.target.value || provinceCode })}>
            <SelectItem value="" text={province ? `Seluruh ${province.name}` : 'Pilih provinsi lebih dulu'} />
            {(province?.children ?? []).map((c) => <SelectItem key={c.code} value={c.code} text={c.name} />)}
          </Select>
          <Select id="tahun" labelText="Tahun" value={String(year)} onChange={(e) => set({ tahun: e.target.value })}>
            {years.map((y) => <SelectItem key={y} value={String(y)} text={String(y)} />)}
          </Select>
          <Select id="bulan" labelText="Bulan" value={String(month)} onChange={(e) => set({ bulan: e.target.value })}>
            {MONTHS.map((name, i) => <SelectItem key={name} value={String(i + 1)} text={name} />)}
          </Select>
          <Button kind="tertiary" {...step(-1)}>Bulan sebelumnya</Button>
          <Button kind="tertiary" {...step(1)}>Bulan berikutnya</Button>
        </div>
      </Column>
      <Column sm={4} md={8} lg={16} className="mt-8">
        {missing ? <p className="type-lead">Kalender {year} belum tersedia. Pilih tahun lain.</p>
          : data.error ? <div><p className="type-lead mb-4">{data.error.message}</p><Button kind="tertiary" onClick={data.retry}>Coba lagi</Button></div>
          : !data.data ? (
            <div className="cal" aria-busy="true" aria-label="Memuat kalender">
              {WEEKDAYS.map((d) => <div key={d} className="type-help bg-muted px-2 py-2">{d}</div>)}
              {Array.from({ length: 35 }, (_, i) => <div key={i} className="cal-skel" />)}
            </div>
          ) : (
            <>
              <div className="cal" role="grid" aria-label={`${MONTHS[month - 1]} ${year}`}>
                {WEEKDAYS.map((d) => <div key={d} className="type-help bg-muted px-2 py-2">{d}</div>)}
                {Array.from({ length: pad }, (_, i) => <div key={`p${i}`} />)}
                {data.data.days.map((day) => (
                  <Link key={day.date} to={dayTo(day.date)} aria-current={day.date === today ? 'date' : undefined} className={day.isHoliday ? 'off' : undefined}>
                    <span className="tnum type-item">{Number(day.date.slice(8))}</span>
                    {day.marks.filter((m) => m.kind !== 'minggu').map((m) => <span key={m.kind} className="cal-mark type-help text-secondary" title={m.name}><span className="mark-full">{m.name}</span><span className="mark-short">{kindShort(m.kind)}</span></span>)}
                    {day.isSunday && !day.marks.some((m) => m.kind !== 'minggu') && <span className="cal-mark type-help text-secondary"><span className="mark-full">Hari Minggu</span><span className="mark-short">{kindShort('minggu')}</span></span>}
                  </Link>
                ))}
              </div>
              <h2 className="type-section mt-10">Libur bulan ini</h2>
              {wilayah && data.data.localDays === 0 && <p className="type-body mt-4 text-secondary">{data.data.localSources.length ? 'Sumber daerah di bawah tidak menambah hari libur.' : 'Tahun ini belum ada libur daerah yang tercatat.'} Kalender mengikuti libur nasional dan cuti bersama.</p>}
              {data.data.localSources.map((s) => <p key={s.sourceUrl} className="type-body mt-4 text-secondary">Sumber daerah: <a className="cds--link" href={s.sourceUrl}>{s.source}</a></p>)}
              {holidays.length === 0 ? <p className="type-lead mt-4 text-secondary">Bulan ini tidak ada libur nasional, cuti bersama, atau libur daerah.</p>
                : <ul className="mt-4 divide-y divide-line">{holidays.map((day) => {
                  const marks = day.marks.filter((m) => m.kind !== 'minggu')
                  return (
                    <li key={day.date}>
                      <Link className="row-link" to={dayTo(day.date)}>
                        <span className="cds--link tnum">{Number(day.date.slice(8))} {MONTHS[month - 1]} {year}</span>
                        <span className="type-body">{marks.map((m) => m.name).join(', ')}</span>
                        <span className="type-help text-secondary">{marks.map((m) => kindLabel(m.kind)).join(', ')}</span>
                      </Link>
                    </li>
                  )
                })}</ul>}
            </>
          )}
      </Column>
    </Grid>
  )
}
