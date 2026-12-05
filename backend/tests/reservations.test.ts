import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createReservationService,bookingInput} from '../src/services/reservations.service'
test('overlaps are rejected and cancellation releases table',()=>{
 const s=createReservationService(()=>new Date('2026-12-01T00:00:00Z'))
 const input=bookingInput.parse({date:'2026-12-02',time:720,guests:2,tableId:'T01'})
 const b=s.create(input);assert.throws(()=>s.create(input));assert.equal(s.update(b.id,input)?.id,b.id);assert.equal(s.cancel(b.id)?.status,'cancelled');assert(s.create(input))
})
test('invalid dates and capacity are rejected',()=>{const s=createReservationService(()=>new Date('2026-12-01T00:00:00Z'));const b=bookingInput.parse({date:'2026-12-02',time:720,guests:12,tableId:'T01'});assert.throws(()=>s.create(b));assert.throws(()=>s.available({...b,date:'2026-12-99'}))})
