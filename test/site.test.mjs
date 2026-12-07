import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { routes, snapshot } from '../src/pages.mjs'
import { releases } from '../src/content.mjs'
import { fetchPublicModels } from '../public/assets/hub.js'

test('each public checkpoint has a release page and dated download entry', () => {
  assert.deepEqual(new Set(releases.map(model => model.id)), new Set(Object.keys(snapshot.models)))
  for (const model of releases) {
    const page = routes.get('/models/' + model.id.toLowerCase() + '/')
    assert.ok(page.includes('https://huggingface.co/turaco-research/' + model.id))
    assert.ok(page.includes('<h1>' + model.name + '</h1>'))
  }
})

test('all generated internal links, anchors and assets resolve', () => {
  for (const [page, html] of routes) {
    assert.equal((html.match(/<h1(?:\s[^>]*)?>/g) ?? []).length, 1, page)
    for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"]*|#[^"]*)"/g)) {
      const [target, fragment] = href.split('#')
      const resolved = target || page
      if (routes.has(resolved)) {
        if (fragment) assert.ok(routes.get(resolved).includes('id="' + fragment + '"') || fragment === 'translation', page + ' → ' + href)
      } else {
        const isCompiledStylesheet = resolved === '/assets/ui.css'
        const source = isCompiledStylesheet ? '../src/ui.css' : '../public' + resolved
        assert.ok(existsSync(new URL(source, import.meta.url)), page + ' → ' + href)
      }
    }
  }
})

test('Hub counts are paginated, deduplicated and scoped to the organization', async () => {
  const request = async url => new URL(url).searchParams.has('cursor')
    ? Response.json([{id:'turaco-research/main',downloads:6},{id:'turaco-research/second',downloads:11}])
    : Response.json([{id:'turaco-research/main',downloads:5},{id:'someone-else/model',downloads:600}], {
      headers: {Link:'<https://huggingface.co/api/models?author=turaco-research&limit=100&cursor=next>; rel="next"'},
    })
  const results = await fetchPublicModels(request)
  assert.deepEqual([...results.values()].map(item => item.downloads), [6,11])
})

test('partial Hub counts are rejected so the snapshot stays usable', async () => {
  const request = async () => Response.json([{id:'turaco-research/something'}])
  await assert.rejects(() => fetchPublicModels(request), /incomplete download count/)
})
