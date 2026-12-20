import { cp, mkdir, readFile, readdir, rm, unlink, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeShareImages } from './share-images.mjs'
import { sitemap } from '../src/seo.mjs'
import { notFound, pageMetadata, publicSite, routes } from '../src/pages.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = path.join(root, 'dist')
await mkdir(output, { recursive: true })
await cp(path.join(root, 'public'), output, { recursive: true })
execFileSync(process.execPath, [
  path.join(root, 'node_modules', '@tailwindcss', 'cli', 'dist', 'index.mjs'),
  '-i', 'src/ui.css', '-o', 'dist/assets/ui.css', '--minify',
], { cwd: root, stdio: 'inherit' })
for (const [route, html] of routes) {
  const folder = path.join(output, route)
  await mkdir(folder, { recursive: true })
  await writeFile(path.join(folder, 'index.html'), html)
}
// Remove former routes from incremental builds of this generated directory.
const currentPages = new Set([...routes.keys()].map(route => path.join(output, route, 'index.html')))
for (const entry of await readdir(output, { recursive:true })) {
  const filename = path.join(output, entry)
  if (path.basename(entry) === 'index.html' && !currentPages.has(filename)) await unlink(filename)
}
await writeFile(path.join(output, '404.html'), notFound)
await writeShareImages(pageMetadata.values(),root,output)
const sitemapPath = path.join(output,'sitemap.xml')
let robots = 'User-agent: *\nAllow: /\n'
if (publicSite.indexable) {
  await writeFile(sitemapPath, sitemap(routes.keys(),publicSite.origin))
  robots += 'Sitemap: ' + publicSite.origin + '/sitemap.xml\n'
} else {
  // Leave preview pages crawlable so robots can read the noindex directive.
  await rm(sitemapPath, {force:true})
}
await writeFile(path.join(output,'robots.txt'),robots)
const version = createHash('sha256')
for (const directory of ['assets', 'engine']) {
  for (const file of (await readdir(path.join(output, directory))).sort()) {
    version.update(file)
    version.update(await readFile(path.join(output, directory, file)))
  }
}
version.update(routes.get('/playground/'))
const swPath = path.join(output, 'sw.js')
const worker = await readFile(swPath, 'utf8')
await writeFile(swPath, worker.replace(/turaco-playground-v\d+/, 'turaco-playground-' + version.digest('hex').slice(0, 12)))
console.log(`Built ${routes.size} pages in dist/`)
