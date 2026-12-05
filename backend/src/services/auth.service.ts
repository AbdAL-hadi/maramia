import {randomBytes,randomUUID,scryptSync,timingSafeEqual,createHash} from 'node:crypto'
import {z} from 'zod'
export const credentials=z.object({email:z.string().trim().email().max(254).transform(v=>v.toLowerCase()),password:z.string().min(12).max(128)}).strict()
type Credentials=z.infer<typeof credentials>
type User={id:string,email:string,salt:string,hash:string}
const digest=(s:string)=>createHash('sha256').update(s).digest('hex')
export function createAuthService(){
 const users=new Map<string,User>()
 const sessions=new Map<string,{userId:string,expires:number}>()
 const dummySalt=randomBytes(16).toString('hex')
 const publicUser=(u:User)=>({id:u.id,email:u.email,role:'customer' as const})
 function issue(user:User){
  for(const [key,session] of sessions)if(session.expires<=Date.now())sessions.delete(key)
  if(sessions.size>=20000)throw new Error('CAPACITY')
  const token=randomBytes(32).toString('hex')
  sessions.set(digest(token),{userId:user.id,expires:Date.now()+8*60*60*1000})
  return {user:publicUser(user),token,expiresIn:28800}
 }
 return {
 register(input:Credentials){
  if(users.has(input.email)||users.size>=10000)throw new Error('REGISTRATION_FAILED')
  const salt=randomBytes(16).toString('hex')
  const user={id:randomUUID(),email:input.email,salt,hash:scryptSync(input.password,salt,64).toString('hex')}
  users.set(user.email,user);return issue(user)
 },
 login(input:Credentials){
  const user=users.get(input.email)
  const candidate=scryptSync(input.password,user?.salt??dummySalt,64)
  if(!user||!timingSafeEqual(candidate,Buffer.from(user.hash,'hex')))return undefined
  return issue(user)
 },
 me(token:string){const session=sessions.get(digest(token));if(!session||session.expires<=Date.now())return undefined;const user=[...users.values()].find(u=>u.id===session.userId);return user&&publicUser(user)},
 logout(token:string){sessions.delete(digest(token))}
 }
}
