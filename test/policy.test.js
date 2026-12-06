import test from 'node:test'
import assert from 'node:assert/strict'
import {buildPrompt,defaults} from '../src/policy.js'
const request={topic:'Gardens',history:[],turns:3}
test('opening, alternating and closing turns',()=>{
 assert.match(buildPrompt(request).system,/Eve.*Introduce/)
 assert.match(buildPrompt({...request,history:['Hello']}).system,/Walle.*previous speaker/)
 assert.match(buildPrompt({...request,history:['a','b']}).system,/Eve.*Conclude/)
})
test('invalid data and large histories rejected',()=>{
 for (const extra of [{turns:11},{topic:' '},{history:['a','b','c']},{history:[{}]},{settings:{...defaults,eve:'a'.repeat(301)}},{history:['a'.repeat(751)]}])assert.equal(buildPrompt({...request,...extra}),null)
})
test('budget reservations are bounded across a UTC date and reset on the next date', async()=>{
 const {DatabaseSync}=await import('node:sqlite')
 const {Budget}=await import('../src/worker.js')
 const db=new DatabaseSync(':memory:')
 const sql={exec(q,...params){const rows=db.prepare(q).all(...params); return {toArray:()=>rows}}}
 const budget=new Budget({storage:{sql}})
 for(let i=0;i<300;i++)assert.equal((await budget.fetch()).status,204)
 assert.equal((await budget.fetch()).status,429)
 db.exec("UPDATE budget SET day='2000-01-01'")
 assert.equal((await budget.fetch()).status,204)
})
