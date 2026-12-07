const revision = '5b7d7e710f2c68a1cfbce92c1256f905ac340947'
const hosted = `https://huggingface.co/turaco-research/turaco-nano-tts-wes/resolve/${revision}/`
const files = [
  ['browser/model.q8.gguf', 177252320],
  ['tokenizer.json', 245020],
  ['browser/config.json', 1210],
  ['voice.safetensors', 2361136],
]

export const downloadBytes = files.reduce((total, [, bytes]) => total + bytes, 0)
export function modelAssets(localPreview) {
  const directory = localPreview ? '/__nano/' : hosted
  return files.map(([path, bytes]) => ({ url: directory + path, bytes }))
}
