import { waveform } from './waveform.js'
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const players = new Map()
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}.${Math.floor(seconds * 10) % 10}`

export function peaksFromPCM(pcm, count = 80) {
  const values = Array(count).fill(0)
  let loudest = 0
  for (let i = 0; i < pcm.length; i++) {
    const index = Math.floor(i * count / pcm.length)
    values[index] = Math.max(values[index], Math.abs(pcm[i]))
    loudest = Math.max(loudest, values[index])
  }
  return values.map(value => Math.round(value * 100 / (loudest || 1)))
}

export function mountPlayer(root) {
  if (players.has(root)) return players.get(root)
  const audio = root.querySelector('audio')
  const ui = root.querySelector('.wave-interface')
  const toggle = ui.querySelector('.wave-toggle')
  const seek = ui.querySelector('.wave-seek')
  const time = ui.querySelector('[data-time]')
  const durationLabel = ui.querySelector('[data-duration]')
  const state = ui.querySelector('[data-wave-state]')
  const scope = ui.querySelector('[data-scope]')
  const tooltip = scope.querySelector('.wave-hover span')
  const wave = waveform(scope.querySelector('canvas'))
  const label = root.getAttribute('aria-label')
  let idle = state.textContent
  let duration = Number(root.dataset.duration)
  let frame
  let lastTime = -1
  let waitingSeek

  function paint() {
    const position = audio.currentTime || 0
    wave.position(position)
    const fraction = Math.min(1, position / (duration || 1))
    root.style.setProperty('--played', (fraction * 100).toFixed(2) + '%')
    seek.value = String(Math.round(fraction * 1000))
    if (lastTime !== Math.floor(position * 10)) {
      lastTime = Math.floor(position * 10)
      time.textContent = clock(position)
      seek.setAttribute('aria-valuetext', clock(position) + ' of ' + clock(duration))
    }
  }
  function tick() {
    paint()
    if (!audio.paused && !audio.ended && !document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(tick)
  }
  function refresh() {
    cancelAnimationFrame(frame)
    const playing = !audio.paused && !audio.ended
    root.dataset.playing = String(playing)
    toggle.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + label)
    state.textContent = playing ? 'Playing' : audio.ended ? 'Replay' : audio.currentTime > 0 ? 'Paused' : idle
    tick()
  }
  function setDuration(value) {
    duration = Number.isFinite(value) ? value : 0
    durationLabel.textContent = clock(duration)
    lastTime = -1
  }
  async function play() {
    if (toggle.disabled) return
    for (const other of players.values()) if (other.audio !== audio) other.audio.pause()
    try { await audio.play() }
    catch (error) {
      if (error.name === 'AbortError') return
      state.textContent = error.name === 'NotAllowedError' ? 'Press play to listen' : 'Audio unavailable'
    }
  }
  function setSource(url, peaks, seconds, caption) {
    audio.pause()
    waitingSeek = undefined
    if (url) audio.src = url
    else audio.removeAttribute('src')
    audio.load()
    setDuration(seconds)
    idle = caption
    wave.setPeaks(peaks)
    seek.disabled = toggle.disabled = !url
    root.classList.toggle('no-audio', !url)
    refresh()
  }
  audio.addEventListener('play', refresh)
  audio.addEventListener('pause', refresh)
  audio.addEventListener('ended', refresh)
  audio.addEventListener('timeupdate', paint)
  audio.addEventListener('error', () => { if (audio.hasAttribute('src')) state.textContent = 'Audio unavailable' })
  audio.addEventListener('loadedmetadata', () => {
    setDuration(audio.duration)
    if (waitingSeek !== undefined) { audio.currentTime = waitingSeek * duration; waitingSeek = undefined }
    paint()
  })
  toggle.addEventListener('click', () => audio.paused ? void play() : audio.pause())
  function moveTo(fraction) {
    if (audio.readyState < 1) {
      waitingSeek = fraction
      audio.preload = 'metadata'
      audio.load()
    } else audio.currentTime = fraction * duration
    paint()
  }
  seek.addEventListener('input', () => moveTo(Number(seek.value) / 1000))
  seek.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(event.key)) return
    event.preventDefault()
    const delta = ['ArrowLeft','ArrowDown'].includes(event.key) ? -1 : 1
    moveTo(Math.max(0, Math.min(1, audio.currentTime / (duration || 1) + delta * .05)))
  })
  scope.addEventListener('pointermove', event => {
    const box = scope.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width))
    wave.focus(ratio)
    scope.style.setProperty('--at', ratio * 100 + '%')
    tooltip.textContent = (ratio * duration).toFixed(1) + 's'
  })
  scope.addEventListener('pointerleave', () => wave.focus(undefined))
  document.addEventListener('visibilitychange', refresh)
  reducedMotion.addEventListener('change', refresh)
  ui.hidden = false
  setDuration(duration)
  paint()
  audio.controls = false
  audio.hidden = true
  const controller = { audio, setSource, play }
  players.set(root, controller)
  return controller
}
