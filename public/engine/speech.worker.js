import init, { Model } from './phonon_tts.js'
import { synthesize } from './synthesize.js'
import { modelAssets } from './assets.js'
import { openModelCache, readModelAsset } from './model-cache.js'

let model
let voice
let busy = false

async function loadModel(localPreview, preset) {
  let loaded = 0
  const cache = await openModelCache()
  const progress = update => {
    loaded += update.bytes
    self.postMessage({ type: 'progress', loaded })
  }
  const files = await Promise.all(modelAssets(localPreview, preset).map(asset =>
    readModelAsset(asset, progress, { cache, fetch }),
  ))
  const [weights, tokenizer, config, speaker] = files.map(file => file.bytes)
  self.postMessage({ type: 'preparing' })
  await init({ module_or_path: new URL('./phonon_tts_simd_bg.wasm', import.meta.url) })
  const loadedModel = await Model.load(weights, tokenizer, config, 'q8', 'none', 'none', undefined, 'cpu')
  try {
    voice = loadedModel.add_voice(speaker)
    model = loadedModel
  } catch (error) {
    loadedModel.free()
    throw error
  }
}


self.onmessage = async ({ data }) => {
  if (busy) return
  busy = true
  try {
    if (!model) await loadModel(data.localPreview, data.preset)
    self.postMessage({ type: 'generating' })
    const { pcm, sampleRate } = await synthesize(model, voice, data.text, data.seed)
    self.postMessage({ type: 'audio', pcm, sampleRate }, [pcm.buffer])
  } catch (error) {
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : String(error) })
  } finally {
    busy = false
  }
}
