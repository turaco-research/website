const hub = 'https://huggingface.co'
const author = 'turaco-research'
const modelId = /^turaco-research\/[\w.-]+$/
const nextPage = /<([^>]+)>\s*;\s*rel="next"/

export async function fetchPublicModels(request = fetch, signal) {
  const seen = new Set()
  const models = new Map()
  let url = hub + '/api/models?author=' + author + '&limit=100'
  while (url) {
    if (seen.has(url)) throw new Error('Repeated Hub results page.')
    seen.add(url)
    const response = await request(url, { credentials: 'omit', signal })
    if (!response.ok) throw new Error('Hub request failed.')
    const page = await response.json()
    if (!Array.isArray(page)) throw new Error('Unexpected Hub response.')
    for (const model of page) {
      if (!modelId.test(model.id) || model.private) continue
      if (!Number.isSafeInteger(model.downloads) || model.downloads < 0) {
        throw new Error('Hub returned an incomplete download count.')
      }
      models.set(model.id.split('/')[1], model)
    }
    const next = response.headers.get('Link')?.match(nextPage)?.[1]
    if (!next) break
    const parsed = new URL(next, url)
    if (parsed.origin !== hub || parsed.pathname !== '/api/models' || parsed.searchParams.get('author') !== author) {
      throw new Error('Unexpected Hub pagination URL.')
    }
    url = parsed.href
  }
  if (!models.size) throw new Error('No public models returned.')
  return models
}
