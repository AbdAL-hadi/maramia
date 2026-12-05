import {randomUUID} from 'node:crypto'
import {z} from 'zod'
import {diningTables,reservationSettings,occasions,experiences} from '../../../src/data/reservations'
import {availableAt,isValidVisit,canManageBooking} from '../../../src/data/reservationAvailability'
import type {Booking} from '../../../src/types/reservation'
import {MemoryRepository} from '../repositories/memory'
export const visitInput=z.object({date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),time:z.number().int().min(0).max(1439),guests:z.number().int().min(1).max(12)})
export const bookingInput=visitInput.extend({tableId:z.string().max(10),occasion:z.enum(occasions).default('casual'),experiences:z.array(z.enum(experiences)).max(5).default([])}).strict()
type Input=z.infer<typeof bookingInput>
export function createReservationService(now=()=>new Date()){
 const repo=new MemoryRepository<Booking & {ownerId:string}>()
 function available(input:z.infer<typeof visitInput>,ignoreId?:string){
  if(!isValidVisit(input.date,input.time,now()))throw new Error('INVALID_VISIT')
  return availableAt(input.date,input.time,input.guests,repo.list(),ignoreId)
 }
 function save(input:Input,id:string,ownerId:string){
  if(!available(input,id).some(t=>t.id===input.tableId))throw new Error('TABLE_UNAVAILABLE')
  return repo.save({...input,id,ownerId,duration:reservationSettings.durationMinutes,status:'active'})
 }
 return {tables:()=>structuredClone(diningTables),available,get:(id:string)=>repo.get(id),list:()=>repo.list(),
 create(input:Input,ownerId='test'){if(repo.size>=10000)throw new Error('CAPACITY');return save(input,randomUUID(),ownerId)},
 update(id:string,input:Input){const b=repo.get(id);if(!b)return undefined;if(!canManageBooking(b,now()))throw new Error('NOT_MANAGEABLE');return save(input,id,b.ownerId)},
 cancel(id:string){const b=repo.get(id);if(!b)return undefined;if(!canManageBooking(b,now()))throw new Error('NOT_MANAGEABLE');return repo.save({...b,status:'cancelled'})}}
}
