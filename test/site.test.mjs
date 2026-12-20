import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { routes, snapshot } from '../src/pages.mjs'
import { releases } from '../src/content.mjs'
import { fetchPublicModels, publicReleases } from '../public/assets/hub.js'
import { modelCard, modelMenuLink } from '../public/assets/model-list.js'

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

test('new Hub releases use creation time, safe organization links and the existing catalog filters', async () => {
  const entries = [
    {id:'turaco-research/earlier', downloads:7, createdAt:'2026-01-03T08:00:00Z', pipeline_tag:'text-to-speech'},
    {id:'turaco-research/unlisted', downloads:2, private:true},
    {id:'turaco-research/..', downloads:1},
    {id:'turaco-research/<script>', downloads:1},
    {id:'turaco-research/unknown', downloads:1, createdAt:'invalid', pipeline_tag:'other'},
    {id:'turaco-research/new', downloads:0, createdAt:'2026-01-03T15:00:00Z', pipeline_tag:'automatic-speech-recognition', tags:['wes']},
  ]
  const results = publicReleases(await fetchPublicModels(async () => Response.json(entries)))
  assert.deepEqual(results.map(model => model.id), ['new','earlier','unknown'])
  const [latest, earlier, other] = results
  assert.equal(latest.type, 'Speech recognition')
  assert.equal(earlier.type, 'Text to speech')
  assert.equal(other.type, 'Other')
  assert.doesNotMatch(modelCard(other), /<time/)
  for (const html of [modelMenuLink(latest), modelCard(latest), modelCard(latest, false)]) {
    assert.ok(html.includes('href="https://huggingface.co/turaco-research/new"'))
    assert.ok(html.includes('data-model-id="new"'))
  }
  assert.match(modelCard(latest), /visual-asr/)
  assert.match(modelCard(latest), /data-type="Speech recognition"/)
  assert.match(modelCard(latest), /datetime="2026-01-03"/)
  assert.match(modelCard(latest), /0 downloads/)
  assert.doesNotMatch(modelCard(latest, false), /visual-asr/)
})

test('the offline menu, homepage and catalog include the same dated releases and keep local pages', () => {
  const expected = [...releases].sort((a,b) => snapshot.models[b.id].date.localeCompare(snapshot.models[a.id].date)).map(model => model.id)
  const ids = html => Array.from(html.matchAll(/data-model-id="([^"]+)"/g), match => match[1])
  for (const [path,html] of routes) {
    assert.deepEqual(ids(html.split('</nav>')[0]), expected, path)
    if (path === '/' || path === '/models/') assert.deepEqual(ids(html.split('</nav>')[1]), expected, path)
  }
  const kongossa = routes.get('/models/turaco-kongossa-asr-wes/')
  assert.match(kongossa, /<h1>Turaco Kongossa<\/h1>/)
  assert.match(kongossa, /automatic-speech-recognition/)
  assert.match(kongossa, /454 recordings/)
  assert.match(kongossa, /22\.10%/)
  assert.match(routes.get('/models/turaco-fako-tts-wes/'), /href="\/playground\/"[^>]*>Try in browser/)
})
