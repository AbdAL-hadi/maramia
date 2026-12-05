import type {RequestHandler} from 'express'
import type {createAuthService} from '../services/auth.service'
export function requireCustomer(auth:ReturnType<typeof createAuthService>):RequestHandler {
 return (req,res,next)=>{
  const header=req.get('authorization')??''
  const user=header.startsWith('Bearer ')?auth.me(header.slice(7)):undefined
  res.set('Cache-Control','no-store')
  if(!user){res.status(401).json({error:'UNAUTHORIZED'});return}
  if(user.role!=='customer'){res.status(403).json({error:'FORBIDDEN'});return}
  res.locals.userId=user.id
  next()
 }
}
