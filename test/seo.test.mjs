import test from 'node:test'
import assert from 'node:assert/strict'
import { pageMetadata, routes } from '../src/pages.mjs'
import { deployment, previewPath, renderHead, sitemap } from '../src/seo.mjs'

const origin = 'https://turaco.example'
const production = deployment({ VERCEL_ENV:'production', VERCEL_PROJECT_PRODUCTION_URL:'turaco.example', VERCEL_URL:'build-42.example' })

test('canonicals use the production hostname or an explicitly configured origin', () => {
  assert.deepEqual(production, {origin, indexable:true})
  const custom = deployment({ SITE_URL:'https://research.example/', VERCEL_PROJECT_PRODUCTION_URL:'old.example' })
  assert.equal(custom.origin, 'https://research.example')
  assert.throws(() => deployment({ SITE_URL:'https://research.example/subdir/' }))
})

test('all indexable routes have unique search snippets, social images and matching structured data', () => {
  assert.deepEqual([...pageMetadata.keys()].sort(), [...routes.keys()].sort())
  for (const field of ['title','description']) {
    assert.equal(new Set([...pageMetadata.values()].map(page => page[field])).size,routes.size)
  }
  const xml = sitemap(routes.keys(),origin)
  for (const page of pageMetadata.values()) {
    const url = origin + page.path
    const html = renderHead(page,production)
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`))
    assert.ok(html.includes(`property="og:image" content="${origin + previewPath(page.path)}"`))
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'))
    assert.ok(xml.includes('<loc>' + url + '</loc>'))
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph']
    assert.ok(graph.some(node => node['@id'] === url + '#page'))
    if (page.article) assert.ok(graph.some(node => node['@type'] === 'BlogPosting'))
    if (page.model) assert.ok(graph.some(node => node.name === page.model.name && node.url.endsWith(page.model.id)))
  }
  assert.ok(!xml.includes('404.html'))
})

test('previews and errors stay out of search, and local builds never invent a production domain', () => {
  const page = pageMetadata.get('/playground/')
  const preview = deployment({VERCEL_ENV:'preview', VERCEL_PROJECT_PRODUCTION_URL:'turaco.example'})
  assert.ok(renderHead(page,preview).includes('content="noindex, follow"'))
  assert.ok(renderHead(page,preview).includes(`rel="canonical" href="${origin}/playground/"`))
  const local = renderHead(page,deployment({}))
  assert.ok(!local.includes('rel="canonical"'))
  assert.ok(!local.includes('localhost'))
  assert.ok(renderHead({...page, path:'/404.html'},production).includes('content="noindex, follow"'))
})
