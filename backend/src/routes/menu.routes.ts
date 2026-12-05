import { Router } from 'express'
import { createMenuController } from '../controllers/menu.controller'
export function menuRouter() {
  const router = Router()
  const controller = createMenuController()
  router.get('/', controller.list)
  router.get('/categories', controller.listCategories)
  router.get('/:id', controller.detail)
  return router
}
