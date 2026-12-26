# Architecture

```
content/      Source URLs copied from the bot, plus the fallback host
data/         Holiday snapshot and the empty override file from the bot
shared/       Dates, holiday parsing and source allow-list
scripts/      Fetch, SQL, B2 snapshot, D1 helper
migrations/   D1 tables
api/          Hono Worker: /api/v1, /llms.txt, /mcp, daily refresh
web/          React pages
tests/        Vitest: parsing (Node), API (workerd), web (jsdom)
```

**Sync.** `pnpm sync` tries Kemendesa, then the secondary host, then rust.am. If a year cannot be fetched, it reads the B2 snapshot, then `data/holidays.json`. A deploy writes the result to D1. The Worker only reads, except the daily cron, which repeats the same sync.

**Days.** National holidays and joint leave come from the snapshot. Sunday is added when the date is read. An override can replace the provider marks for one date. Sunday still counts.

**Routes.** `/`, `/tahun`, `/tahun/:year`, `/hari/:date`, `/panduan`.
