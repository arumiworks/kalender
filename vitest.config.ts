import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'
import { readFileSync } from 'node:fs'
import { buildSql } from './scripts/sql.ts'
import { parseOverrides, parseSnapshot } from './shared/holiday.ts'
import { parseRegional, parseRegions } from './shared/regions.ts'
import { parseSchool } from './shared/school.ts'

const read = (name: string) => JSON.parse(readFileSync(`data/${name}.json`, 'utf8'))
const regions = parseRegions(read('regions'))

export default defineConfig(async () => ({
  test: {
    projects: [
      {
        plugins: [cloudflareTest({ remoteBindings: false, wrangler: { configPath: './wrangler.jsonc' }, miniflare: { bindings: { TEST_MIGRATIONS: await readD1Migrations('migrations'), TEST_SYNC: buildSql(parseSnapshot(read('holidays')), parseOverrides(read('holiday-overrides')), regions, parseRegional(read('regional'), regions), parseSchool(read('school'), regions)) } } })],
        test: { name: 'api', include: ['tests/api.test.ts'], setupFiles: ['tests/setup-api.ts'] },
      },
      { test: { name: 'content', include: ['tests/content.test.ts'] } },
      { test: { name: 'web', environment: 'jsdom', include: ['tests/web.test.tsx'] } },
    ],
  },
}))
