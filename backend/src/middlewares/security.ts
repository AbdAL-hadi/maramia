import type {RequestHandler} from 'express'
export function securityHeaders():RequestHandler {
 return (_req,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"});next()}
}
export function apiRateLimit(max=180,windowMs=60000):RequestHandler{
 const hits=new Map<string,{count:number;until:number}>()
 return (req,res,next)=>{
  const now=Date.now()
  for(const [key,v] of hits)if(v.until<=now)hits.delete(key)
  const key=req.ip??'unknown', entry=hits.get(key)??{count:0,until:now+windowMs}
  if(entry.count>=max||(!hits.has(key)&&hits.size>=10000)){res.set('Retry-After',String(Math.max(1,Math.ceil((entry.until-now)/1000))));res.status(429).json({error:'RATE_LIMIT'});return}
  entry.count++;hits.set(key,entry);next()
 }
}
