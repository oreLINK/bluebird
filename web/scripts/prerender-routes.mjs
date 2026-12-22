// Give every address of the site its own index.html after `vite build`
// (`npm run build` runs it). GitHub Pages only serves files, so without them a
// shared link or a refresh on /stations/pyrenees/cauterets/ would answer 404.
// Each copy is the built index.html with its own <title> and description;
// the app reads the path (src/lib/routes.ts) and shows the right view.
//
//   dist/kpi/index.html, dist/stations/index.html, dist/search/index.html,
//   dist/menu/index.html
//                                                 the views of the bottom bar
//   dist/stations/<massif>/<station>/index.html   every station of an enabled massif
//   dist/stations/<massif>/<area>/index.html      every ski area (ski_areas), its
//   dist/stations/<massif>/<area>/<station>/…     stations under it
//   dist/<page>/index.html                        every page of config/pages.yaml
//   dist/<doc>/index.html                         every doc of config/pages.yaml (`docs`)
//   dist/404.html                                 any other path: the app sends it home
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const configDir = fileURLToPath(new URL('../../config/', import.meta.url));
const distDir = fileURLToPath(new URL('../dist/', import.meta.url));

const readYaml = async (name) => yaml.load(await readFile(configDir + name, 'utf8'));
const escape = (text) =>
  String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** The built page with another title and description (French: the default language). */
function withHead(html, title, description) {
  const out = html
    .replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${escape(description)}$2`);
  if (!out.includes(`<title>${escape(title)}</title>`)) throw new Error('index.html has no <title>');
  return out;
}

async function write(path, html) {
  await mkdir(distDir + path, { recursive: true });
  await writeFile(`${distDir}${path}/index.html`, html);
}

const index = await readFile(distDir + 'index.html', 'utf8');
const { massifs } = await readYaml('massifs.yaml');
const { pages, docs = [] } = await readYaml('pages.yaml');
let count = 0;

for (const massif of massifs.filter((m) => m.enabled !== false)) {
  const { stations, ski_areas: areas = [] } = await readYaml(`stations/${massif.id}.yaml`);
  const enabled = stations.filter((s) => s.enabled !== false);
  for (const area of areas) {
    if (!enabled.some((s) => s.ski_area === area.id)) continue;
    await write(
      `stations/${massif.id}/${area.id}`,
      withHead(
        index,
        `${area.short_name ?? area.name} · Bluebird`,
        `Domaine ${area.name} : neige, soleil, vent et risque d'avalanche, aujourd'hui et demain.`,
      ),
    );
    count++;
  }
  for (const station of enabled) {
    const name = station.short_name ?? station.name;
    // A station of a ski area lives under its area (src/lib/config.ts `placeRoute`).
    const folder = station.ski_area ? `${station.ski_area}/${station.id}` : station.id;
    await write(
      `stations/${massif.id}/${folder}`,
      withHead(
        index,
        `${name} · Bluebird`,
        `${station.name} : neige, soleil, vent et risque d'avalanche, aujourd'hui et demain.`,
      ),
    );
    count++;
  }
}

const VIEWS = [
  ['kpi', 'KPI', 'Le classement des stations, indicateur par indicateur, aujourd\'hui et demain.'],
  ['stations', 'Stations', 'Toutes les stations de ski, massif par massif.'],
  ['favorites', 'Favoris', 'Vos stations favorites.'],
  ['search', 'Rechercher', 'Rechercher une station, un KPI, une page ou un réglage.'],
  ['menu', 'Menu', 'Réglages et pages de Bluebird.'],
];
for (const [path, title, description] of VIEWS) {
  await write(path, withHead(index, `${title} · Bluebird`, description));
  count++;
}

for (const page of [...pages, ...docs]) {
  await write(page.id, withHead(index, `${page.title.fr} · Bluebird`, page.title.fr));
  count++;
}

await writeFile(distDir + '404.html', index);
console.log(`prerender-routes: ${count} pages + 404.html`);
