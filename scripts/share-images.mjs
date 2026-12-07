import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { previewPath } from '../src/seo.mjs'

const width = 1200
const height = 630
const ink = '#f2f4ec'
const sage = '#bfdaa8'

// Break model identifiers at their existing hyphens, retaining the release spelling.
function wrap(ctx, text, maxWidth) {
  const tokens = text.match(/[^\s-]+-?\s*|-\s*/gu) || []
  const lines = []
  let line = ''
  for (const token of tokens) {
    if (line && ctx.measureText((line + token).trimEnd()).width > maxWidth) {
      lines.push(line.trimEnd())
      line = ''
    }
    line += token
  }
  if (line) lines.push(line.trimEnd())
  return lines
}

function drawThreads(ctx, art) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(660, 0, width - 660, height)
  ctx.clip()
  const glow = ctx.createRadialGradient(997, 314, 20, 997, 314, 415)
  glow.addColorStop(0, '#294637')
  glow.addColorStop(1, '#101510')
  ctx.fillStyle = glow
  ctx.fillRect(660, 0, 540, height)
  ctx.strokeStyle = '#bfdaa817'
  ctx.lineWidth = 1
  for (let x = 686; x < width; x += 43) {
    ctx.beginPath(); ctx.moveTo(x, 94); ctx.lineTo(x, 542); ctx.stroke()
  }
  for (let y = 110; y < 543; y += 43) {
    ctx.beginPath(); ctx.moveTo(660,y); ctx.lineTo(width,y); ctx.stroke()
  }
  const colors = ctx.createLinearGradient(650, 200, 1170, 360)
  colors.addColorStop(0, '#558a7b')
  colors.addColorStop(.55, '#a3d8a6')
  colors.addColorStop(1, '#e1d893')
  ctx.strokeStyle = colors
  if (art === 'mt' || art === 'lm') {
    for (let i = 0; i < 19; i++) {
      ctx.lineWidth = i % 4 === 0 ? 2.5 : 1.1
      ctx.beginPath()
      ctx.ellipse(950 + (i-9)*11, 315, 100+i*2, 173-i*2.7, -.75 + i*.04, 0, Math.PI*2)
      ctx.stroke()
    }
  } else {
    for (let strand = 0; strand < 17; strand++) {
      ctx.beginPath()
      ctx.lineWidth = strand % 4 === 0 ? 2.7 : 1.15
      for (let i = 0; i <= 295; i++) {
        const t = i / 295
        const amp = 14 + 98*Math.exp(-((t-.36)**2)/.013) + 77*Math.exp(-((t-.67)**2)/.006)
        const y = 323 + amp*Math.sin(t*16 + strand*.34) + 19*Math.sin(t*5)
        const x = 630 + t*650
        if (!i) ctx.moveTo(x,y)
        else ctx.lineTo(x,y)
      }
      ctx.stroke()
    }
  }
  ctx.restore()
}

function drawCard(page, bird) {
  const canvas = createCanvas(width,height)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#101510'
  ctx.fillRect(0,0,width,height)
  if (page.art === 'bird') {
    const photoWidth = height * bird.width / bird.height
    ctx.drawImage(bird, width - photoWidth + 123, 0, photoWidth, height)
  } else drawThreads(ctx, page.art)
  const fade = ctx.createLinearGradient(480,0,885,0)
  fade.addColorStop(0,'#101510'); fade.addColorStop(.45,'#101510f0'); fade.addColorStop(1,'#10151000')
  ctx.fillStyle = '#101510'; ctx.fillRect(0,0,480,height)
  ctx.fillStyle = fade; ctx.fillRect(480,0,405,height)
  ctx.strokeStyle = '#a4b49f72'; ctx.lineWidth = 1
  ctx.strokeRect(25.5, 25.5, 1149, 579)
  for (const x of [25.5,1174.5]) {
    for (const y of [25.5,604.5]) {
      ctx.beginPath(); ctx.moveTo(x-7,y); ctx.lineTo(x+7,y); ctx.moveTo(x,y-7); ctx.lineTo(x,y+7); ctx.stroke()
    }
  }
  ctx.save()
  ctx.translate(73,80)
  for (let i=0; i<3; i++) {
    ctx.fillStyle = ['#688966','#94b487',sage][i]
    ctx.beginPath();ctx.ellipse(i*6, -i*3, 3.8, 11+i, .78, 0, Math.PI*2);ctx.fill()
  }
  ctx.restore()
  ctx.fillStyle = ink; ctx.font = '600 31px TuracoGeist'
  ctx.fillText('Turaco Research',106,89)
  ctx.fillStyle = sage; ctx.font = '500 19px TuracoMono'
  ctx.fillText(page.category.toUpperCase(),67,184)
  let size = 72
  let lines
  do {
    ctx.font = '700 ' + size + 'px TuracoGeist'
    lines = wrap(ctx,page.cardTitle,680)
    if (lines.length <= 3 && lines.every(line => ctx.measureText(line).width <= 680)) break
    size -= 2
  } while (size >= 32)
  lines.forEach((line,i) => {
    ctx.fillStyle = page.path === '/' && i === lines.length-1 ? sage : ink
    ctx.fillText(line,64,270+i*size*1.07)
  })
  const foot = page.model && page.model.language !== 'See repository' ? page.model.language : 'Speech  /  Translation  /  On-device AI'
  ctx.fillStyle = '#b7c1b2'; ctx.font = '400 20px TuracoMono'
  ctx.fillText(foot,67,555)
  return canvas.toBuffer('image/jpeg', 88)
}

export async function writeShareImages(pages, root, output) {
  const assets = path.join(root,'public','assets')
  for (const [file,name] of [['geist-latin.woff2','TuracoGeist'],['jetbrains-mono.woff2','TuracoMono']]) {
    if (!GlobalFonts.registerFromPath(path.join(assets,file),name)) throw new Error('Cannot load social card font: ' + file)
  }
  const bird = await loadImage(path.join(assets,'forest-turaco.webp'))
  await mkdir(path.join(output,'share'),{recursive:true})
  for (const page of pages) await writeFile(path.join(output,previewPath(page.path)),drawCard(page,bird))
}
