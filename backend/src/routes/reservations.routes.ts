import {Router} from 'express'
import {z} from 'zod'
import {createReservationService,visitInput,bookingInput} from '../services/reservations.service'
import {requireStaff} from '../middlewares/admin'
import {requireCustomer} from '../middlewares/customer'
import {createAuthService} from '../services/auth.service'
export function reservationRouter(auth:ReturnType<typeof createAuthService>,service=createReservationService()){
 const router=Router()
 const customer=requireCustomer(auth)
 const requireAdmin=requireStaff(auth,'manager','host')
 router.get('/tables',(_req,res)=>{res.json(service.tables())})
 router.get('/tables/availability',(req,res)=>{
 const parsed=z.object({date:z.string(),time:z.string().regex(/^\d+$/).transform(Number),guests:z.string().regex(/^\d+$/).transform(Number)}).strict().pipe(visitInput).safeParse(req.query)
 if(!parsed.success){res.status(400).json({error:'INVALID_QUERY'});return}
 try{res.json(service.available(parsed.data))}catch{res.status(400).json({error:'INVALID_VISIT'})}})
 router.get('/reservations',requireAdmin,(_req,res)=>{res.json(service.list())})
 router.post('/reservations',customer,(req,res)=>{const p=bookingInput.safeParse(req.body);if(!p.success){res.status(400).json({error:'INVALID_BOOKING'});return}try{res.status(201).json(service.create(p.data,res.locals.userId))}catch(e){res.status(409).json({error:e instanceof Error?e.message:'BOOKING_FAILED'})}})
 router.get('/reservations/mine',customer,(_req,res)=>{res.json(service.list().filter(x=>x.ownerId===res.locals.userId))})
 router.get('/reservations/:id',customer,(req,res)=>{const b=service.get(String(req.params.id));if(!b || b.ownerId!==res.locals.userId){res.status(404).json({error:'NOT_FOUND'});return}res.json(b)})
 router.patch('/reservations/:id',customer,(req,res)=>{if(service.get(String(req.params.id))?.ownerId!==res.locals.userId){res.status(404).json({error:'NOT_FOUND'});return}const p=bookingInput.safeParse(req.body);if(!p.success){res.status(400).json({error:'INVALID_BOOKING'});return}try{const b=service.update(String(req.params.id),p.data);if(!b){res.status(404).json({error:'NOT_FOUND'});return}res.json(b)}catch(e){res.status(409).json({error:e instanceof Error?e.message:'BOOKING_FAILED'})}})
 router.delete('/reservations/:id',customer,(req,res)=>{if(service.get(String(req.params.id))?.ownerId!==res.locals.userId){res.status(404).json({error:'NOT_FOUND'});return}try{const b=service.cancel(String(req.params.id));if(!b){res.status(404).json({error:'NOT_FOUND'});return}res.json(b)}catch{res.status(409).json({error:'NOT_MANAGEABLE'})}})
 return router
}
