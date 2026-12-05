import { Router } from 'express'
import { z } from 'zod'
import { createOrderService, orderInput, stages } from '../services/orders.service'
import { requireStaff } from '../middlewares/admin'
import {requireCustomer} from '../middlewares/customer'
import {createAuthService} from '../services/auth.service'
export function ordersRouter(auth:ReturnType<typeof createAuthService>,service=createOrderService()){
 const router=Router()
 const customer=requireCustomer(auth)
 const requireAdmin=requireStaff(auth,'manager','kitchen')
 router.post('/quote',(req,res)=>{const input=orderInput.safeParse(req.body);if(!input.success){res.status(400).json({error:'INVALID_ORDER'});return}try{res.json(service.quote(input.data))}catch(e){res.status(400).json({error:e instanceof Error?e.message:'INVALID_ORDER'})}})
 router.post('/',customer,(req,res)=>{const input=orderInput.safeParse(req.body);if(!input.success){res.status(400).json({error:'INVALID_ORDER'});return}try{res.status(201).json(service.create(input.data,res.locals.userId))}catch(e){res.status(400).json({error:e instanceof Error?e.message:'INVALID_ORDER'})}})
 router.get('/',requireAdmin,(_req,res)=>{res.json(service.list())})
 router.get('/mine',customer,(_req,res)=>{res.json(service.list().filter(x=>x.ownerId===res.locals.userId))})
 router.get('/:id',customer,(req,res)=>{const item=service.get(String(req.params.id));if(!item || item.ownerId!==res.locals.userId){res.status(404).json({error:'NOT_FOUND'});return}res.json(item)})
 router.patch('/:id/status',requireAdmin,(req,res)=>{const input=z.object({status:z.enum(stages)}).strict().safeParse(req.body);if(!input.success){res.status(400).json({error:'INVALID_STATUS'});return}try{const item=service.transition(String(req.params.id),input.data.status);if(!item){res.status(404).json({error:'NOT_FOUND'});return}res.json(item)}catch{res.status(409).json({error:'INVALID_TRANSITION'})}})
 router.patch('/:id/cancel',customer,(req,res)=>{if(service.get(String(req.params.id))?.ownerId!==res.locals.userId){res.status(404).json({error:'NOT_FOUND'});return}try{const item=service.transition(String(req.params.id),'cancelled');if(!item){res.status(404).json({error:'NOT_FOUND'});return}res.json(item)}catch{res.status(409).json({error:'INVALID_TRANSITION'})}})
 return router
}
