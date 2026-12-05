import express, { type ErrorRequestHandler } from 'express'
import cors from 'cors'
import { readConfig } from './config'
import { menuRouter } from './routes/menu.routes'
import { ordersRouter } from './routes/orders.routes'
import { reservationRouter } from './routes/reservations.routes'
import { authRouter } from './routes/auth.routes'
import { featuresRouter } from './routes/features.routes'
import { createAuthService } from './services/auth.service'
import {createMenuRepository} from './repositories/menu.repository'
import {createOrderService} from './services/orders.service'
import {createLoyaltyService} from './services/loyalty.service'
import {createReservationService} from './services/reservations.service'
import {adminRouter} from './routes/admin.routes'
import {securityHeaders,apiRateLimit} from './middlewares/security'
import {docsRouter} from './routes/docs.routes'
export function createApp(config = readConfig()) {
  const app = express()
  const auth = createAuthService()
  const menu = createMenuRepository()
  const loyalty = createLoyaltyService()
  const orders = createOrderService(menu,loyalty)
  const reservations = createReservationService()
  app.disable('x-powered-by')
  app.use(securityHeaders())
  app.use('/api',apiRateLimit())
  app.use('/api/docs',docsRouter())
  app.use('/api/admin',adminRouter(auth))
  app.use(cors({ origin: config.origins }))
  app.use(express.json({ limit: '32kb' }))
  app.get('/api/health', (_req, res) => { res.json({ status: 'ok', service: 'maramia-backend' }) })
  app.use('/api/menu', menuRouter(auth,menu))
  app.use('/api/auth', authRouter(auth))
  app.use('/api/orders', ordersRouter(auth,orders))
  app.use('/api', reservationRouter(auth,reservations))
  app.use('/api', featuresRouter(auth,loyalty,orders,reservations))
  app.use((_req, res) => { res.status(404).json({ error: 'NOT_FOUND' }) })
  const handleError: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) { next(err); return }
    const status = err?.status === 400 ? 400 : err?.status === 413 ? 413 : 500
    res.status(status).json({ error: status === 400 ? 'BAD_REQUEST' : status === 413 ? 'PAYLOAD_TOO_LARGE' : 'INTERNAL_ERROR' })
  }
  app.use(handleError)
  return app
}
