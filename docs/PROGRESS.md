# Progress

## 27 Dec 2026: first version

- Public month calendar, year list, day page, and API guide.
- Read-only API, `llms.txt`, and MCP tools.
- 2026 and 2027 are stored in the repo, checked against the SKB pages on setneg.go.id.
- Sundays are holidays. Joint leave is marked apart from national holidays.
- An agent updates a year with the `update-calendar` skill. The site does not fetch holiday APIs.
- 38 provinces and 514 kabupaten or kota each have a calendar. Bali carries the 2026 and 2027 Hindu holiday and dispensation days from the governor circulars. Kabupaten Gunungkidul carries the 2026 Hindu fakultatif days from its bupati circular. Other regions still follow the national days until their own decision is stored. A fakultatif day is shown, and it does not by itself make the date a holiday.
- Visitor screens drop repeated lead text and kind badges. Holiday kind is named in plain text. List rows are fully clickable. Error messages say what happened and what to do.

## Known limits

- 2028 is not stored yet. Add it when the official SKB is published.
- Most regions do not yet have a stored local decision. Their calendar is the national one, in the local time zone.
