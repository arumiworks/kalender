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

## Regional days

Every province and kabupaten or kota already has a calendar. It starts from the national days and the province time zone in `data/regions.json`.

1. Add a local day only from an official regional decision: a governor, bupati or wali kota circular, or a kemenag letter that the region adopts.
2. Put it in `data/regional.json`. `code` is the Kemendagri code. A province entry is inherited by every kabupaten and kota in that province. `kind` is `libur_daerah` when the regional decision makes the day a holiday or dispensation for that region, or `libur_fakultatif` when the decision leaves it to each office. When the decision adds no local day, store it with an empty `holidays` list, so the site shows its source.
   - A joint leave day that only the region adds is `libur_daerah`, with "Cuti Bersama" in the name.
   - When the decision covers civil servants only, say so in the name, for example "Libur Kamis Putih untuk ASN".
   - Leave out the national days that the regional decision repeats.
3. `sourceUrl` must be an official `https` page on a `go.id` host.
4. Run `pnpm check:content`. Do not invent a hari jadi or a local holiday that the official page does not list. A kabupaten circular stays on that kabupaten. Do not copy it to the whole province unless a governor decision says so.
5. Check that the weekday printed in the decision matches the date. Look for a later circular that changes it.
6. Record the region in `docs/REGIONS.md`, also when it has no local day or its page cannot be opened.
