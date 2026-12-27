import { createApp } from './app'

const app = createApp()

const server = Bun.serve({
  hostname: '0.0.0.0',
  port: Number(process.env.PORT ?? 8080),
  fetch: app.fetch,
})

console.log(`[server] listening on ${server.hostname}:${server.port}`)
