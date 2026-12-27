-- School calendars per province. A kabupaten or kota inherits the one of its province.
CREATE TABLE school_calendar (
  code TEXT NOT NULL,
  school_year TEXT NOT NULL,
  from_date TEXT NOT NULL,
  until_date TEXT NOT NULL,
  applies TEXT NOT NULL,
  note TEXT,
  PRIMARY KEY (code, school_year)
);
-- A break, or an activity on a school day. week is 5 or 6 when only that school week has it.
CREATE TABLE school_period (
  code TEXT NOT NULL,
  school_year TEXT NOT NULL,
  kind TEXT NOT NULL,
  from_date TEXT NOT NULL,
  until_date TEXT NOT NULL,
  name TEXT NOT NULL,
  week INTEGER,
  estimate INTEGER NOT NULL
);
CREATE INDEX school_period_calendar ON school_period (code, school_year, from_date);
-- region is the province, or the one kabupaten or kota whose own decision this is.
CREATE TABLE school_source (
  code TEXT NOT NULL,
  school_year TEXT NOT NULL,
  region TEXT NOT NULL,
  source TEXT NOT NULL,
  source_url TEXT NOT NULL,
  PRIMARY KEY (code, school_year, source_url)
);
