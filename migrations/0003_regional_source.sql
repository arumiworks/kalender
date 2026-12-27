-- Every regional decision on file, including one that adds no local day.
CREATE TABLE regional_source (
  code TEXT NOT NULL,
  year INTEGER NOT NULL,
  source TEXT NOT NULL,
  source_url TEXT NOT NULL,
  PRIMARY KEY (code, year, source_url)
);
