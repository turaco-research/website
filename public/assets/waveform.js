// The outline follows the recording's peak amplitudes. Interior traces move
// with audio time, so seeking to the same syllable recreates its shape.
export function waveform(canvas) {
  const ctx = canvas.getContext('2d')
  let peaks = canvas.dataset.envelope.split(',').map(Number)
  let width = 0
  let height = 0
  let phase = 0
  let hover
  let ink
  let activeInk
  let outline
  let amplitude = new Float32Array(0)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  function rebuildEnvelope() {
    const steps = Math.max(2, Math.ceil(width / 2.5))
    amplitude = new Float32Array(steps + 1)
    for (let i = 0; i <= steps; i++) {
      const sample = i / steps * (peaks.length - 1)
      const low = Math.floor(sample)
      const t = sample - low
      const blend = t*t*(3 - 2*t)
      const level = peaks[low] + ((peaks[low + 1] ?? peaks[low]) - peaks[low])*blend
      amplitude[i] = Math.sqrt(level / 100) * height * .37
    }
  }

  function colors() {
    const style = getComputedStyle(canvas)
    const color = key => style.getPropertyValue(key).trim()
    ink = ctx.createLinearGradient(0, 0, width, height*.7)
    ink.addColorStop(0, color('--thread-c'))
    ink.addColorStop(.55, color('--thread-a'))
    ink.addColorStop(1, color('--thread-b'))
    activeInk = color('--wave-needle')
    outline = color('--wave-idle')
  }

  function draw() {
    if (!width || !height) return
    const steps = amplitude.length - 1
    const center = height / 2
    const travel = reduced.matches ? 0 : phase * 3.2
    ctx.clearRect(0,0,width,height)
    ctx.lineWidth = 1
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath()
      for (let i = 0; i <= steps; i++) {
        const x = width * i / steps
        const y = center + side * amplitude[i]
        if (i === 0) ctx.moveTo(x,y)
        else ctx.lineTo(x,y)
      }
      ctx.strokeStyle = outline
      ctx.globalAlpha = .46
      ctx.stroke()
      ctx.lineTo(width,center)
      ctx.lineTo(0,center)
      ctx.closePath()
      ctx.fillStyle = ink
      ctx.globalAlpha = .085
      ctx.fill()
    }
    const strands = 10
    for (let strand = 0; strand < strands; strand++) {
      const offset = strand * Math.PI * 2 / strands
      ctx.beginPath()
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const x = width * t
        const focus = hover === undefined || reduced.matches ? 0 : Math.max(0, 1 - Math.abs(t-hover)*5)
        const angle = 13*t + 1.6*Math.sin(t*7 - travel*.27) + travel + offset + focus*.8
        const y = center + amplitude[i] * (.78*Math.sin(angle) + .21*Math.sin(angle*.66 + t*8 + offset*.3))
        if (i === 0) ctx.moveTo(x,y)
        else ctx.lineTo(x,y)
      }
      ctx.lineWidth = strand % 3 === 0 ? 1.45 : .95
      ctx.globalAlpha = strand % 3 === 0 ? .9 : .5
      ctx.strokeStyle = strand === 2 ? activeInk : ink
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  function resize() {
    const rect = canvas.getBoundingClientRect()
    width = Math.round(rect.width)
    height = Math.round(rect.height)
    if (!width || !height) return
    const scale = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(scale,0,0,scale,0,0)
    colors()
    rebuildEnvelope()
    draw()
  }
  new ResizeObserver(resize).observe(canvas)
  new MutationObserver(() => { if (width) { colors(); draw() } })
    .observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] })
  resize()
  return {
    setPeaks(values) { peaks = values; rebuildEnvelope(); draw() },
    position(time) { if (time !== phase) { phase = time; draw() } },
    focus(position) { hover = position; draw() },
  }
}
