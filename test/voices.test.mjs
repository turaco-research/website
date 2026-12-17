import test from 'node:test'
import assert from 'node:assert/strict'
import { assetsFor, presets } from '../public/engine/assets.js'

test('Fako shares weights across 16 selectable flavors and keeps Nano separate', () => {
  const first = assetsFor()
  assert.deepEqual(first, assetsFor('fako-01'))
  assert.match(first.weights.url, /turaco-fako-tts-wes/)
  assert.equal(presets.length, 16)
  const voices = presets.map(id => {
    const files = assetsFor(id)
    assert.deepEqual(files.weights, first.weights)
    assert.ok(files.voice.bytes > 0)
    assert.ok(files.voice.url.endsWith(id === 'fako-01' ? '/voice.safetensors' : '/voices/' + id + '.safetensors'))
    return files.voice.url
  })
  assert.equal(new Set(voices).size, 16)
  assert.match(assetsFor('nano').weights.url, /turaco-nano-tts-wes/)
  assert.throws(() => assetsFor('fako-17'))
})
