# API for agents and other sites

Read-only, no key, CORS open, cached for five minutes. The live `/llms.txt` lists these addresses with the right host.

| Address | Gives |
|---|---|
| `GET /api/v1/meta` | Years, sources, counts. |
| `GET /api/v1/regions` | Every province and kabupaten or kota, with the time zone. |
| `GET /api/v1/holidays?year=&month=&kind=&wilayah=` | Holiday rows. `wilayah` is a province code such as `51`, or a kabupaten code such as `51.03`. `kind` is `libur_nasional`, `cuti_bersama`, `libur_daerah`, `libur_fakultatif` or `minggu`. |
| `GET /api/v1/day?date=&wilayah=` | One date. `date` is `YYYY-MM-DD`. Sunday is a holiday. |
| `GET /api/v1/month?year=&month=&wilayah=` | Every day of one month. `localSources` lists the regional decisions, `localDays` counts the local days of that year. |
| `POST /mcp` | MCP over streamable HTTP, without sessions. Tools: `get_day`, `list_holidays`, `get_month`, `get_meta`, `list_regions`. |

Errors are JSON with a `message` in Indonesian and a 400, 404 or 500 status.

Without `wilayah`, the calendar is the national one and dates follow Asia/Jakarta. With `wilayah`, the calendar is the national days plus the local days of that province and, for a kabupaten or kota, its own days. The time zone follows the province.

A day can carry more than one mark, for example a national holiday that falls on Sunday.
