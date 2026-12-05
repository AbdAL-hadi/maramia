import 'dotenv/config'
import { createApp } from './app'
import { readConfig } from './config'
const config = readConfig()
const server = createApp(config).listen(config.port, () => {
  console.log('Maramia API listening on port ' + config.port)
})
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => { server.close(err => { process.exitCode = err ? 1 : 0 }) })
}
