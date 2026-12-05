import {Router} from 'express'
import {z} from 'zod'
import {credentials,type createAuthService} from '../services/auth.service'
import {requireBootstrap,requireStaff} from '../middlewares/admin'
export function adminRouter(auth:ReturnType<typeof createAuthService>){
 const router=Router()
 // Credentials are validated separately because the public schema rejects extra fields.
 const staffInput=z.object({email:z.string(),password:z.string(),role:z.enum(['manager','kitchen','host','marketing'])}).strict()
 router.post('/staff',requireBootstrap,(req,res)=>{
  const raw=staffInput.safeParse(req.body)
  if(!raw.success){res.status(400).json({error:'INVALID_STAFF'});return}
  const p=credentials.safeParse({email:raw.data.email,password:raw.data.password})
  if(!p.success){res.status(400).json({error:'INVALID_STAFF'});return}
  try{const session=auth.register(p.data,raw.data.role);auth.logout(session.token);res.status(201).json(session.user)}catch{res.status(409).json({error:'REGISTRATION_FAILED'})}
 })
 router.get('/staff',requireStaff(auth,'manager'),(_req,res)=>{res.json(auth.staff())})
 router.delete('/staff/:id',requireBootstrap,(req,res)=>{if(!auth.disableStaff(String(req.params.id))){res.status(404).json({error:'NOT_FOUND'});return}res.sendStatus(204)})
 return router
}
