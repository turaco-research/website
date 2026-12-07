import { readFileSync } from 'node:fs'

export const sampleWaves = JSON.parse(readFileSync(new URL('./sample-waveforms.json', import.meta.url)))
const playIcon = '<svg aria-hidden="true" viewBox="0 0 24 24"><path class="play-glyph" d="M7.5 4.7a.8.8 0 0 1 1.2-.7l12 7.3a.8.8 0 0 1 0 1.4l-12 7.3a.8.8 0 0 1-1.2-.7z"/><path class="pause-glyph" d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>'

export function audioPlayer(file, label, { large = false } = {}) {
  const { peaks, seconds } = sampleWaves[file]
  return `<div class="wave-player${large ? ' wave-large' : ''}" data-player data-duration="${seconds}" data-playing="false" aria-label="${label}" role="group">
    <audio preload="none" controls src="/assets/${file}" aria-label="${label}"></audio>
    <div class="wave-interface" hidden>
      <div class="wave-scope" data-scope>
        <div class="wave-track" aria-hidden="true"><canvas data-envelope="${peaks.join(',')}"></canvas><i class="wave-needle"></i><i class="wave-hover"><span></span></i></div>
        <input type="range" min="0" max="1000" step="1" value="0" aria-label="Seek through ${label}" aria-valuetext="0 seconds" class="wave-seek">
      </div>
      <div class="wave-transport"><button type="button" class="wave-toggle" aria-label="Play ${label}">${playIcon}</button><span data-wave-state>${large ? 'Model sample' : 'Play sample'}</span><span class="wave-clock"><span data-time>0:00</span><i>/</i><span data-duration>0:${String(Math.floor(seconds)).padStart(2,'0')}</span></span></div>
    </div>
  </div>`
}
