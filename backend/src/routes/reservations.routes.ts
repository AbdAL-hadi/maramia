import {Router} from 'express'
import {z} from 'zod'
import {createReservationService,visitInput,bookingInput} from '../services/reservations.service'
import {requireAdmin} from '../middlewares/admin'
export function reservationRouter(service=createReservationService()){
 const router=Router()
 router.get('/tables',(_req,res)=>{res.json(service.tables())})
 router.get('/tables/availability',(req,res)=>{
 const parsed=z.object({date:z.string(),time:z.string().regex(/^\d+$/).transform(Number),guests:z.string().regex(/^\d+$/).transform(Number)}).strict().pipe(visitInput).safeParse(req.query)
 if(!parsed.success){res.status(400).json({error:'INVALID_QUERY'});return}
 try{res.json(service.available(parsed.data))}catch{res.status(400).json({error:'INVALID_VISIT'})}})
 router.get('/reservations',requireAdmin,(_req,res)=>{res.json(service.list())})
 router.post('/reservations',(req,res)=>{const p=bookingInput.safeParse(req.body);if(!p.success){res.status(400).json({error:'INVALID_BOOKING'});return}try{res.status(201).json(service.create(p.data))}catch(e){res.status(409).json({error:e instanceof Error?e.message:'BOOKING_FAILED'})}})
 router.get('/reservations/:id',(req,res)=>{const b=service.get(req.params.id);if(!b){res.status(404).json({error:'NOT_FOUND'});return}res.json(b)})
 router.patch('/reservations/:id',(req,res)=>{const p=bookingInput.safeParse(req.body);if(!p.success){res.status(400).json({error:'INVALID_BOOKING'});return}try{const b=service.update(req.params.id,p.data);if(!b){res.status(404).json({error:'NOT_FOUND'});return}res.json(b)}catch(e){res.status(409).json({error:e instanceof Error?e.message:'BOOKING_FAILED'})}})
 router.delete('/reservations/:id',(req,res)=>{try{const b=service.cancel(req.params.id);if(!b){res.status(404).json({error:'NOT_FOUND'});return}res.json(b)}catch{res.status(409).json({error:'NOT_MANAGEABLE'})}})
 return router
}
