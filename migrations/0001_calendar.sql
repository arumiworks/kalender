-- A read model of the holiday snapshot. It is rewritten on every deploy, so never edit rows by hand.
CREATE TABLE holiday (
  date TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  year INTEGER NOT NULL,
  PRIMARY KEY (date, kind)
);
CREATE INDEX holiday_year ON holiday (year, date);
CREATE TABLE year_info (
  year INTEGER PRIMARY KEY,
  source TEXT NOT NULL,
  source_url TEXT NOT NULL,
  legal TEXT NOT NULL,
  legal_url TEXT NOT NULL
);
CREATE TABLE override (
  date TEXT PRIMARY KEY,
  is_holiday INTEGER NOT NULL,
  name TEXT,
  is_cuti_bersama INTEGER NOT NULL
);
CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
