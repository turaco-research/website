const sizes = [2361136, 2705200, 2852656, 2311984, 2410288, 3000112, 2803504, 2606896, 2557744, 2361136, 2410288, 3147568, 3295024, 2705200, 2508592, 2803504]
export const presets = sizes.map((_, i) => 'fako-' + String(i + 1).padStart(2, '0'))
export function assetsFor(id = 'fako-01') {
  const nano = id === 'nano'
  const index = presets.indexOf(id)
  if (!nano && index < 0) throw new Error('Unknown voice')
  const revision = nano ? '5b7d7e710f2c68a1cfbce92c1256f905ac340947' : 'cd9aee50f3a07f450d7e9304896cb39615e8837b'
  const repo = nano ? 'turaco-nano-tts-wes' : 'turaco-fako-tts-wes'
  const hf = `https://huggingface.co/turaco-research/${repo}/resolve/${revision}`
  return {
    weights: { url: `${hf}/browser/model.q8.gguf`, bytes: 177252320 },
    tokenizer: { url: `${hf}/tokenizer.json`, bytes: 245020 },
    config: { url: `${hf}/browser/config.json`, bytes: 1210 },
    voice: { url: index > 0 ? `${hf}/voices/${id}.safetensors` : `${hf}/voice.safetensors`, bytes: sizes[Math.max(index, 0)] },
  }
}

export function modelAssets(localPreview, id = 'fako-01') {
  const files = Object.values(assetsFor(id))
  if (!localPreview || id !== 'nano') return files
  return files.map(({url, bytes}) => ({url: '/__nano/' + url.split('/resolve/')[1].slice(41), bytes}))
}
export function downloadBytes(id) {
  return modelAssets(false, id).reduce((total, asset) => total + asset.bytes, 0)
}
