import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { extname, join } from 'node:path'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
}

export async function serve(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  const url = req.url.split('?')[0]
  const file = url === '/' ? 'index.html' : url.slice(1)
  const type = types[extname(file)]
  if (!type || !/^(?:fonts\/)?[\w-]+\.[\w]+$/.test(file)) {
    res.writeHead(404).end()
    return
  }
  try {
    const data = await readFile(join(root, file))
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length,
      'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
    res.end(req.method === 'HEAD' ? undefined : data)
  } catch (err) {
    res.writeHead(err.code === 'ENOENT' ? 404 : 500).end()
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = createServer(serve)
  const listen = port => server.listen(port, '127.0.0.1')
  let fallback = false
  server.on('error', err => {
    if (err.code === 'EADDRINUSE' && !process.env.PORT && !fallback) {
      fallback = true
      listen(0)
      return
    }
    console.error(err.message)
    process.exitCode = 1
  })
  server.on('listening', () => {
    const url = 'http://127.0.0.1:' + server.address().port + '/'
    console.log('Real US Wages  ' + url + '\nRefresh after edits. Press Control-C to stop.')
    if (process.platform === 'darwin' && !process.argv.includes('--no-open')) {
      execFile('/usr/bin/open', [url], err => {
        if (err) console.log('Open ' + url + ' in your browser.')
      })
    }
  })
  listen(Number(process.env.PORT || 8399))
}
