import { wav } from '../engine/wav.js'
import { preparePlayback } from '../engine/playback.js'
import { downloadBytes } from '../engine/assets.js'
import { mountPlayer, peaksFromPCM } from './wave-player.js'

for (const player of document.querySelectorAll('[data-player]')) mountPlayer(player)

const panel = document.querySelector('[data-playground]')
const form = panel.querySelector('form')
const preset = form.elements.preset
const prompt = form.elements.text
const generate = form.querySelector('[data-generate]')
const stop = form.querySelector('[data-stop]')
const example = form.querySelector('[data-example]')
const status = form.querySelector('[data-status]')
const progress = form.querySelector('progress')
const save = panel.querySelector('[data-save]')
const samples = JSON.parse(panel.querySelector('[data-samples]').textContent)
const player = mountPlayer(panel.querySelector('[data-player]'))
const quiet = Array(80).fill(0)
let worker
let active
let previewAssets
let sampleIndex = 0
let loadedText = samples[0].text
let audioUrl

function say(text, error = false) {
  status.textContent = text
  status.dataset.error = String(error)
}

function setBusy(busy) {
  preset.disabled = prompt.disabled = generate.disabled = example.disabled = busy
  stop.hidden = !busy
  panel.classList.toggle('is-preparing', busy)
  if (!busy) progress.hidden = true
}

function clearGeneratedFile() {
  if (audioUrl) URL.revokeObjectURL(audioUrl)
  audioUrl = undefined
  save.hidden = true
  save.removeAttribute('href')
}

function usePrompt() {
  const value = prompt.value.trim()
  const item = samples.find(entry => entry.text === value)
  const sample = preset.value === 'nano' ? item : preset.value === 'fako-01' ? item?.fako : undefined
  say('')
  if (loadedText === value) return
  clearGeneratedFile()
  if (sample) {
    sampleIndex = samples.indexOf(item)
    player.setSource('/assets/' + sample.file, sample.peaks, sample.seconds, 'Model sample')
    loadedText = value
  } else {
    if (loadedText !== undefined) player.setSource('', quiet, 0, 'Ready for your voice line')
    loadedText = undefined
  }
}

async function hasPreviewAssets() {
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return false
  try {
    const probe = await fetch('/__nano/browser/config.json', { method:'HEAD', signal:AbortSignal.timeout(1500) })
    try { localStorage.setItem('turaco-local-preview-assets', String(probe.ok)) } catch {}
    return probe.ok
  } catch {
    try { return localStorage.getItem('turaco-local-preview-assets') === 'true' } catch { return false }
  }
}

function finishJob() {
  active = undefined
  setBusy(false)
}

function bindWorker(source) {
  source.onmessage = ({ data }) => {
    if (source !== worker || !active) return
    if (data.type === 'progress') {
      const percent = Math.min(100, Math.floor(data.loaded / downloadBytes(preset.value) * 100))
      if (progress.hidden || progress.value !== percent) say(`Preparing model files · ${percent}%`)
      progress.hidden = false
      progress.value = percent
    } else if (data.type === 'preparing' || data.type === 'generating') {
      progress.hidden = true
      say(data.type === 'preparing' ? 'Loading voice…' : 'Voicing your line on this device…')
    } else if (data.type === 'audio') {
      clearGeneratedFile()
      audioUrl = URL.createObjectURL(wav(data.pcm, data.sampleRate))
      player.setSource(audioUrl, peaksFromPCM(data.pcm), data.pcm.length / data.sampleRate, 'Your voice line')
      loadedText = active.text
      save.href = audioUrl
      save.download = 'turaco-' + preset.value + '.wav'
      save.hidden = false
      finishJob()
      say('Your audio is ready.')
      void player.play()
    } else if (data.type === 'error') {
      finishJob()
      say(data.message, true)
    }
  }
  source.onerror = () => {
    if (source !== worker) return
    worker.terminate()
    worker = undefined
    finishJob()
    say('The speech runtime could not start on this device. Try a sample or retry.', true)
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  if (active) return
  const text = prompt.value.trim()
  if (!text) {
    say('Write a line to hear it.', true)
    prompt.focus()
    return
  }
  usePrompt()
  if (loadedText === text) {
    player.audio.currentTime = 0
    await player.play()
    return
  }
  // Unlock audio on browsers that require a gesture before asynchronous synthesis.
  preparePlayback(player.audio)
  const job = { text }
  active = job
  setBusy(true)
  say('Preparing voice…')
  progress.value = 0
  try {
    previewAssets ??= await hasPreviewAssets()
    if (active !== job) return
    if (!worker) {
      worker = new Worker(new URL('../engine/speech.worker.js', import.meta.url), {type:'module'})
      bindWorker(worker)
    }
    worker.postMessage({text, preset:preset.value, seed:42, localPreview:previewAssets})
    navigator.storage?.persist?.().catch(() => {})
  } catch {
    if (active !== job) return
    finishJob()
    say('Local generation could not start. Try a sample or retry.', true)
  }
})
preset.addEventListener('change', () => {
  worker?.terminate()
  worker = undefined
  loadedText = null
  usePrompt()
})
prompt.addEventListener('input', usePrompt)
example.addEventListener('click', () => {
  sampleIndex = (sampleIndex + 1) % samples.length
  prompt.value = samples[sampleIndex].text
  usePrompt()
})
stop.addEventListener('click', () => {
  worker?.terminate()
  worker = undefined
  finishJob()
  say('Generation canceled.')
  generate.focus()
})

if ('serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js', { updateViaCache:'none' }).catch(() => {})
}
