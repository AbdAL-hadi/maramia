import { z } from 'zod'
export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  const port = z.coerce.number().int().min(1).max(65535).parse(env.PORT ?? '8000')
  const origins = (env.CORS_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173').split(',').map(x => x.trim()).filter(Boolean)
  for (const origin of origins) {
    const parsed = new URL(origin)
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) throw new Error('Invalid CORS origin')
  }
  return { port, origins }
}
