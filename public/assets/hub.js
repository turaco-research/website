const hub = 'https://huggingface.co'
const author = 'turaco-research'
const modelId = /^turaco-research\/[\w-][\w.-]*$/
const nextPage = /<([^>]+)>\s*;\s*rel="next"/

const tasks = new Map([
  ['automatic-speech-recognition', ['Speech recognition', 'asr']],
  ['text-to-speech', ['Text to speech', 'tts']],
  ['translation', ['Translation', 'mt']],
  ['text-generation', ['Language model', 'lm']],
])

// Keep the full timestamp for ordering multiple releases on the same day.
export function publicReleases(models) {
  return Array.from(models, ([id, model]) => {
    const tags = Array.isArray(model.tags) ? model.tags : []
    const task = tasks.get(model.pipeline_tag) ?? tasks.get(tags.find(tag => tasks.has(tag)))
    const [type, art] = task ?? ['Other', 'lm']
    const created = Date.parse(model.createdAt)
    const pidgin = tags.includes('wes') || tags.includes('cameroon-pidgin')
    const pitch = pidgin && art === 'asr' ? 'Transcribes spoken Cameroon Pidgin.'
      : pidgin && art === 'tts' ? 'Reads Cameroon Pidgin text aloud.'
      : 'Explore the model card and files on Hugging Face.'
    return {
      id, name:id, href:hub + '/' + author + '/' + id, type, art, pitch,
      downloads:model.downloads, timestamp:Number.isFinite(created) ? created : 0,
      date:Number.isFinite(created) ? new Date(created).toISOString().slice(0,10) : null,
    }
  }).sort((a,b) => b.timestamp - a.timestamp)
}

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
      if (typeof model?.id !== 'string' || !modelId.test(model.id) || model.private) continue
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
