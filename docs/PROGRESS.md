# Progress

## 27 Dec 2026: first version

- Public month calendar, year list, day page, and API guide.
- Read-only API, `llms.txt`, and MCP tools.
- 2026 and 2027 are stored in the repo, checked against the SKB pages on setneg.go.id.
- Sundays are holidays. Joint leave is marked apart from national holidays.
- An agent updates a year with the `update-calendar` skill. The site does not fetch holiday APIs.
- 38 provinces and 514 kabupaten or kota each have a calendar. Bali carries the 2026 and 2027 Hindu holiday and dispensation days from the governor circulars. Kabupaten Gunungkidul carries the 2026 Hindu fakultatif days from its bupati circular. Other regions still follow the national days until their own decision is stored. A fakultatif day is shown, and it does not by itself make the date a holiday.
- Visitor screens drop repeated lead text and kind badges. Holiday kind is named in plain text. List rows are fully clickable. Error messages say what happened and what to do.

## 27 Dec 2026: more regional days

- Local days for 2026 were added from official decisions for Aceh, Papua, Papua Tengah, Kabupaten Timor Tengah Utara and Kabupaten Sabu Raijua. `docs/REGIONS.md` records every region searched.
- The 2026 and 2027 national days and joint leave were compared again with the setneg.go.id pages. All dates match.
- A region with two decisions in one year now lists both sources.

## 27 Dec 2026: Jawa Tengah

- All 35 kabupaten and kota were searched. Sukoharjo has one local day in 2026. The governor circulars and ten circulars of eight kabupaten are stored as sources, even where they add no day.

## 27 Dec 2026: school days

- Effective school days for five and six school days in Jawa Tengah, on `/sekolah`, in the API and in MCP. Choices and sources are in `docs/SCHOOL.md`.

## Known limits

- Only Jawa Tengah has a school calendar. The one for 2027/2028 is not published yet.
- 2028 is not stored yet. Add it when the official SKB is published.
- Most regions do not yet have a stored local decision. Their calendar is the national one, in the local time zone. Papua Barat, Papua Selatan and Papua Barat Daya are known to have local days that are not stored, see `docs/REGIONS.md`.
- The calendar does not show a Saturday that replaces a day off, such as 6 June 2026 for civil servants in Aceh.
