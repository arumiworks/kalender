import { Column, Grid } from '@carbon/react'
import { useTitle } from '../lib/api.ts'

const ROWS = [
  ['GET /api/v1/meta', 'Tahun yang tersedia, sumber, dan jumlah libur nasional serta cuti bersama.'],
  ['GET /api/v1/regions', 'Daftar provinsi dan kabupaten atau kota, beserta zona waktunya.'],
  ['GET /api/v1/holidays?year=2026&month=6&wilayah=51.03', 'Daftar libur. Isi wilayah dengan kode provinsi atau kabupaten atau kota. Isi kind jika hanya ingin satu jenis libur.'],
  ['GET /api/v1/day?date=2026-06-17&wilayah=51', 'Satu tanggal di satu daerah, termasuk hari Minggu.'],
  ['GET /api/v1/month?year=2026&month=6&wilayah=51.03', 'Semua hari dalam satu bulan untuk satu daerah.'],
  ['GET /api/v1/school-calendars', 'Daftar provinsi dan tahun ajaran yang punya kalender pendidikan resmi.'],
  ['GET /api/v1/school-year?tahun_ajaran=2026/2027&wilayah=33.11&hari_sekolah=5', 'Jumlah hari efektif sekolah per bulan dan per semester, beserta libur sekolah dan sumbernya. Isi hari_sekolah dengan 5 atau 6.'],
  ['GET /api/v1/school-month?year=2026&month=12&wilayah=33.11&hari_sekolah=6', 'Semua hari dalam satu bulan, dengan keterangan hari efektif atau alasan liburnya.'],
  ['GET /api/v1/school-day?date=2026-12-10&wilayah=33.11&hari_sekolah=6', 'Satu tanggal: hari efektif sekolah atau bukan.'],
  ['POST /mcp', 'Alat untuk program: get_day, list_holidays, get_month, get_meta, list_regions, list_school_calendars, get_school_year, get_school_month, get_school_day.'],
] as const

export default function Guide() {
  useTitle('API')
  return (
    <Grid className="page">
      <Column sm={4} md={8} lg={12}>
        <h1 className="type-page">API kalender</h1>
        <p className="type-lead mt-4 text-secondary">API ini hanya dibaca, tanpa kunci, dan boleh dipanggil dari situs lain. Jawaban disimpan lima menit.</p>
        <ul className="mt-8 divide-y divide-line">{ROWS.map(([path, text]) => <li key={path} className="py-4"><p className="type-item mono">{path}</p><p className="type-body mt-1 text-secondary">{text}</p></li>)}</ul>
        <p className="type-body mt-8"><a className="cds--link" href="/llms.txt">Buka panduan untuk program</a></p>
      </Column>
    </Grid>
  )
}
