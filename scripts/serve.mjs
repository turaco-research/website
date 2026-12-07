import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const modelDir = process.env.TURACO_NANO_ASSETS || fileURLToPath(new URL(
  '../../../pocket-tts-training/browser-runtime/model-assets', import.meta.url,
))
const modelFiles = new Map([
  ['/__nano/browser/model.q8.gguf', 'turaco-nano-tts-wes-q8_0.gguf'],
  ['/__nano/browser/config.json', 'config.json'],
  ['/__nano/tokenizer.json', 'tokenizer.json'],
  ['/__nano/voice.safetensors', 'voice.safetensors'],
])
const types = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.xml':'application/xml; charset=utf-8', '.jpg':'image/jpeg', '.json':'application/json', '.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png', '.mp3':'audio/mpeg',
  '.woff2':'font/woff2', '.wasm':'application/wasm', '.txt':'text/plain; charset=utf-8',
  '.md':'text/plain; charset=utf-8',
}
const port = Number(process.env.PORT ?? 4173)
const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow:'GET, HEAD' }).end()
    return
  }
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) }
  catch { res.writeHead(400).end(); return }
  const staticFile = path.resolve(dist, '.' + pathname)
  if (staticFile !== dist && !staticFile.startsWith(dist + path.sep)) {
    res.writeHead(403).end()
    return
  }
  let filename = modelFiles.has(pathname) ? path.join(modelDir, modelFiles.get(pathname)) : staticFile
  let code = 200
  let fileInfo
  try {
    fileInfo = await stat(filename)
    if (fileInfo.isDirectory()) {
      if (!pathname.endsWith('/')) {
        const url = new URL(req.url, 'http://localhost')
        res.writeHead(308, { Location: url.pathname + '/' + url.search }).end()
        return
      }
      filename = path.join(filename, 'index.html')
      fileInfo = await stat(filename)
    }
    if (!fileInfo.isFile()) throw new Error('Unsupported file')
  } catch {
    filename = path.join(dist, '404.html')
    fileInfo = await stat(filename)
    code = 404
  }
  const headers = { 'Content-Type': types[path.extname(filename)] || 'application/octet-stream',
    'Content-Length': fileInfo.size, 'Cache-Control': 'no-cache', 'X-Content-Type-Options':'nosniff' }
  res.writeHead(code, headers)
  if (req.method === 'HEAD') res.end()
  else createReadStream(filename).on('error', () => res.destroy()).pipe(res)
})
server.listen(port, '127.0.0.1', () => console.log(`Turaco Research is available at http://127.0.0.1:${port}/`))
