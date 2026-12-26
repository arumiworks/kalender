---
name: update-calendar
description: Refresh the holiday years in this repo from an official SKB. Use when a new year is published, a date changes, or the owner asks to update the calendar.
---

# Update the calendar

The site serves only `data/holidays.json`. Do not make the Worker or the deploy fetch a holiday API.

1. Search the official announcement for the year. Prefer `setneg.go.id`, then `kemenag.go.id` or `kemenkopmk.go.id`. The SKB 3 Menteri is the authority.
2. The URLs in `content/sources.json` are only clues. If a clue disagrees with the official list, keep the official list.
3. Write one year file with `year`, `source`, `sourceUrl`, `legal`, `legalUrl` and `holidays`. Each holiday is `{ date, name, kind }` where `kind` is `libur_nasional` or `cuti_bersama`. `sourceUrl` and `legalUrl` must be official `https` pages.
4. Run `pnpm calendar:year <file>` and `pnpm check:content`.
5. Add a line to `docs/PROGRESS.md` with the year and the official URL.
6. Open a pull request. Do not change a year that the official page does not change.

Sunday is not stored. The app adds every Sunday when a date is read.
