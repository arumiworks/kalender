# API for agents and other sites

Read-only, no key, CORS open, cached for five minutes. The live `/llms.txt` lists these addresses with the right host.

| Address | Gives |
|---|---|
| `GET /api/v1/meta` | Years, sources, counts. |
| `GET /api/v1/holidays?year=&month=&kind=` | Holiday rows. `kind` is `libur_nasional`, `cuti_bersama` or `minggu`. |
| `GET /api/v1/day?date=` | One date. `date` is `YYYY-MM-DD`. Sunday is a holiday. |
| `GET /api/v1/month?year=&month=` | Every day of one month. |
| `POST /mcp` | MCP over streamable HTTP, without sessions. Tools: `get_day`, `list_holidays`, `get_month`, `get_meta`. |

Errors are JSON with a `message` in Indonesian and a 400, 404 or 500 status.

Dates follow Asia/Jakarta. A day can carry more than one mark, for example a national holiday that falls on Sunday.
