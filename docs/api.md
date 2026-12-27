# API for agents and other sites

Read-only, no key, CORS open, cached for five minutes. The live `/llms.txt` lists these addresses with the right host.

| Address | Gives |
|---|---|
| `GET /api/v1/meta` | Years, sources, counts. |
| `GET /api/v1/regions` | Every province and kabupaten or kota, with the time zone. |
| `GET /api/v1/holidays?year=&month=&kind=&wilayah=` | Holiday rows. `wilayah` is a province code such as `51`, or a kabupaten code such as `51.03`. `kind` is `libur_nasional`, `cuti_bersama`, `libur_daerah`, `libur_fakultatif` or `minggu`. |
| `GET /api/v1/day?date=&wilayah=` | One date. `date` is `YYYY-MM-DD`. Sunday is a holiday. |
| `GET /api/v1/month?year=&month=&wilayah=` | Every day of one month. `localSources` lists the regional decisions, `localDays` counts the local days of that year. |
| `GET /api/v1/school-calendars` | Provinces and school years with an official school calendar, and who chooses the school week. |
| `GET /api/v1/school-year?tahun_ajaran=&wilayah=&hari_sekolah=` | Effective school days per month and semester, breaks, activities and sources. `tahun_ajaran` is `2026/2027` or `2026-2027`. |
| `GET /api/v1/school-month?year=&month=&wilayah=&hari_sekolah=` | Every day of one month with `status`, `isEffective` and `reasons`. |
| `GET /api/v1/school-day?date=&wilayah=&hari_sekolah=` | One date. |
| `POST /mcp` | MCP over streamable HTTP, without sessions. Tools: `get_day`, `list_holidays`, `get_month`, `get_meta`, `list_regions`, `list_school_calendars`, `get_school_year`, `get_school_month`, `get_school_day`. |

Errors are JSON with a `message` in Indonesian and a 400, 404 or 500 status.

Without `wilayah`, the calendar is the national one and dates follow Asia/Jakarta. With `wilayah`, the calendar is the national days plus the local days of that province and, for a kabupaten or kota, its own days. The time zone follows the province.

A day can carry more than one mark, for example a national holiday that falls on Sunday.

## School days

`hari_sekolah` is required: `5` is Monday to Friday, `6` is Monday to Saturday. The school chooses, so the API never guesses. `wilayah` is required too. A region without a school calendar answers 404.

`status` is one of:

| Status | Means |
|---|---|
| `efektif` | A school day. |
| `libur` | A national holiday, joint leave or local day. |
| `libur_sekolah` | A school break. `isEstimate` is true when the government has yet to fix the date. |
| `akhir_pekan` | Sunday, and Saturday for five school days. |
| `belum_ada` | No school calendar covers this date yet. |

A holiday wins over a weekend, and a weekend wins over a school break.
