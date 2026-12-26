-- Regions and the local days added on top of the national calendar.
CREATE TABLE region (
  code TEXT PRIMARY KEY,
  parent TEXT,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  zone TEXT NOT NULL
);
CREATE INDEX region_parent ON region (parent, name);
CREATE TABLE regional_holiday (
  code TEXT NOT NULL,
  date TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  year INTEGER NOT NULL,
  source TEXT NOT NULL,
  source_url TEXT NOT NULL,
  PRIMARY KEY (code, date, kind)
);
CREATE INDEX regional_holiday_year ON regional_holiday (year, code, date);
