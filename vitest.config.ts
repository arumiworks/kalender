import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'
import { readFileSync } from 'node:fs'
import { buildSql } from './scripts/sql.ts'
import { parseOverrides, parseSnapshot } from './shared/holiday.ts'
import { parseRegional, parseRegions } from './shared/regions.ts'

export default defineConfig(async () => ({
  test: {
    projects: [
      {
        plugins: [cloudflareTest({ remoteBindings: false, wrangler: { configPath: './wrangler.jsonc' }, miniflare: { bindings: { TEST_MIGRATIONS: await readD1Migrations('migrations'), TEST_SYNC: buildSql(parseSnapshot(JSON.parse(readFileSync('data/holidays.json', 'utf8'))), parseOverrides(JSON.parse(readFileSync('data/holiday-overrides.json', 'utf8'))), parseRegions(JSON.parse(readFileSync('data/regions.json', 'utf8'))), parseRegional(JSON.parse(readFileSync('data/regional.json', 'utf8')), parseRegions(JSON.parse(readFileSync('data/regions.json', 'utf8'))))) } } })],
        test: { name: 'api', include: ['tests/api.test.ts'], setupFiles: ['tests/setup-api.ts'] },
      },
      { test: { name: 'content', include: ['tests/content.test.ts'] } },
      { test: { name: 'web', environment: 'jsdom', include: ['tests/web.test.tsx'] } },
    ],
  },
}))
