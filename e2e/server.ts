import { createReadStream, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import { createServer as createViteServer } from 'vite'

const types = new Map(
  Object.entries({
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.json': 'application/json',
  }),
)

if (!existsSync('docs/.vitepress/dist/guide/playground.html')) {
  throw new Error('Run pnpm run docs:build first')
}

/**
 * Serve the H5 and Angular examples alongside the built documentation.
 */
const examples = await Promise.all(
  ['examples/h5', 'examples/angular'].map(root =>
    createViteServer({
      root,
      server: {
        middlewareMode: true,
        ws: false,
      },
    }),
  ),
)

const server = createServer((req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost')

  const vite = examples.find(example =>
    pathname.startsWith(example.config.base),
  )

  if (vite) {
    vite.middlewares(req, res)

    return
  }

  const route = pathname.endsWith('/') ? `${pathname}index.html` : pathname
  const file = `docs/.vitepress/dist${route}${extname(route) ? '' : '.html'}`
  const type = types.get(extname(file))

  if (type === undefined) {
    res.writeHead(404).end()

    return
  }

  res.setHeader('Content-Type', type)
  createReadStream(file)
    .on('error', () => res.writeHead(404).end())
    .pipe(res)
})

// Let the OS reserve a free loopback port for the lifetime of this server.
server.listen(0, '127.0.0.1', () => {
  const address = server.address()

  if (address !== null && typeof address === 'object') {
    console.log(`Serving http://127.0.0.1:${address.port}`)
  }
})
