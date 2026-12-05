import { Router } from 'express'
import { z } from 'zod'
import { createOrderService, orderInput, stages } from '../services/orders.service'
import { requireAdmin } from '../middlewares/admin'
export function ordersRouter(service=createOrderService()){
 const router=Router()
 router.post('/quote',(req,res)=>{const input=orderInput.safeParse(req.body);if(!input.success){res.status(400).json({error:'INVALID_ORDER'});return}try{res.json(service.quote(input.data))}catch(e){res.status(400).json({error:e instanceof Error?e.message:'INVALID_ORDER'})}})
 router.post('/',(req,res)=>{const input=orderInput.safeParse(req.body);if(!input.success){res.status(400).json({error:'INVALID_ORDER'});return}try{res.status(201).json(service.create(input.data))}catch(e){res.status(400).json({error:e instanceof Error?e.message:'INVALID_ORDER'})}})
 router.get('/',requireAdmin,(_req,res)=>{res.json(service.list())})
 router.get('/:id',(req,res)=>{const item=service.get(req.params.id);if(!item){res.status(404).json({error:'NOT_FOUND'});return}res.json(item)})
 router.patch('/:id/status',requireAdmin,(req,res)=>{const input=z.object({status:z.enum(stages)}).strict().safeParse(req.body);if(!input.success){res.status(400).json({error:'INVALID_STATUS'});return}try{const item=service.transition(String(req.params.id),input.data.status);if(!item){res.status(404).json({error:'NOT_FOUND'});return}res.json(item)}catch{res.status(409).json({error:'INVALID_TRANSITION'})}})
 router.patch('/:id/cancel',(req,res)=>{try{const item=service.transition(req.params.id,'cancelled');if(!item){res.status(404).json({error:'NOT_FOUND'});return}res.json(item)}catch{res.status(409).json({error:'INVALID_TRANSITION'})}})
 return router
}
