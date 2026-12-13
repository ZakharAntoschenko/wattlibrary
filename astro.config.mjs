import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync } from 'node:fs';

// Explicit, shallow-clone-safe lastmod dates. Relying on `git log` breaks on
// Cloudflare Pages shallow clones (depth=1), causing every deploy to stamp
// every URL with the build timestamp — which trains Google to ignore lastmod.
// Data-driven pages inherit the database `updated` date; individual static and
// guide pages record when their content actually changed.
const db = JSON.parse(readFileSync(new URL('./src/data/power_stations.json', import.meta.url), 'utf8'));
const pairs = JSON.parse(readFileSync(new URL('./src/data/compare_pairs.json', import.meta.url), 'utf8')).pairs;

const DATA_UPDATED = `${db.updated}T00:00:00.000Z`;

const BATCH_2026_12_10 = '2026-12-10T00:00:00.000Z';
const BATCH_2026_12_13 = '2026-12-13T00:00:00.000Z';

const PAIR_LASTMOD = Object.fromEntries(
  pairs
    .filter((p) => p.index === true && p.updated)
    .map((p) => [`/compare/${p.a}-vs-${p.b}/`, `${p.updated}T00:00:00.000Z`])
);

const ROUTE_LASTMOD = {
  '/': BATCH_2026_12_13,
  '/about/': '2026-11-26T00:00:00.000Z',
  '/calculator/': DATA_UPDATED,
  '/power-stations/': DATA_UPDATED,
  '/brands/': DATA_UPDATED,
  '/compare/': BATCH_2026_12_13,
  '/guides/': BATCH_2026_12_13,
  '/guides/power-station-for-cpap/': DATA_UPDATED,
  '/guides/power-station-for-refrigerator/': DATA_UPDATED,
  '/guides/power-station-for-starlink/': DATA_UPDATED,
  '/guides/power-station-for-home-office-ups/': DATA_UPDATED,
  '/guides/power-station-for-space-heater/': DATA_UPDATED,
  '/guides/solar-panel-compatibility/': DATA_UPDATED,
  '/guides/inverter-efficiency-and-idle-drain/': BATCH_2026_12_10,
  '/guides/power-station-charging-times/': BATCH_2026_12_10,
  '/guides/power-station-runtime-by-wattage/': BATCH_2026_12_13,
  '/guides/240v-home-backup-and-expansion/': BATCH_2026_12_13,
};

const MODEL_PAGE_UPDATED = '2026-12-02T00:00:00.000Z';

function lastmodFor(url) {
  const path = new URL(url).pathname;
  if (ROUTE_LASTMOD[path]) return ROUTE_LASTMOD[path];
  if (PAIR_LASTMOD[path]) return PAIR_LASTMOD[path];
  if (path.startsWith('/brands/') && path !== '/brands/') return BATCH_2026_12_13;
  if (path.startsWith('/power-stations/') && path !== '/power-stations/') return MODEL_PAGE_UPDATED;
  return DATA_UPDATED;
}

// Secondary comparison pairs carry noindex, follow; filter them out of the
// sitemap so Google and Bing never see mixed sitemap + noindex signals.
const NOINDEX_PATHS = new Set(
  pairs.filter((p) => p.index !== true).map((p) => `/compare/${p.a}-vs-${p.b}/`)
);

export default defineConfig({
  site: 'https://wattlibrary.com',
  integrations: [
    sitemap({
      filter: (page) => !NOINDEX_PATHS.has(new URL(page).pathname),
      serialize(item) {
        item.lastmod = lastmodFor(item.url);
        return item;
      },
    }),
  ],
  trailingSlash: 'always',
});
