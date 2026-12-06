import { generateText } from 'ai'
import { createAI } from 'agents/models/ai-sdk'
import { buildPrompt, MODEL, DAILY_LIMIT } from './policy.js'
const json = (data,status=200) => Response.json(data,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}})
export class Budget {
  constructor(ctx) { this.db=ctx.storage.sql; this.db.exec('CREATE TABLE IF NOT EXISTS budget (id INTEGER PRIMARY KEY, day TEXT, used INTEGER)') }
  async fetch() {
    const day=new Date().toISOString().slice(0,10)
    const row=this.db.exec('INSERT INTO budget VALUES (1,?,1) ON CONFLICT(id) DO UPDATE SET day=excluded.day,used=CASE WHEN budget.day=excluded.day THEN budget.used+1 ELSE 1 END WHERE budget.day<>excluded.day OR budget.used<? RETURNING used',day,DAILY_LIMIT).toArray()
    return new Response(null,{status:row.length?204:429})
  }
}
export default {async fetch(req,env) {
  const url = new URL(req.url)
  if(url.pathname!='/api/turn') return json({error:'Unknown endpoint'},404)
  if(req.method!=='POST') return json({error:'POST required'},405)
  if(req.headers.get('Origin')!==url.origin) return json({error:'Origin mismatch'},403)
  if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json') return json({error:'JSON required'},415)
  if(Number(req.headers.get('Content-Length'))>16384) return json({error:'Payload too large'},413)
  let prompt
  try {
    const reader=req.body.getReader(), decoder=new TextDecoder(); let total=0,body=''
    while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>16384){await reader.cancel();return json({error:'Payload too large'},413)}body+=decoder.decode(value,{stream:true})}
    prompt=buildPrompt(JSON.parse(body+decoder.decode()))
  } catch {return json({error:'Invalid JSON'},400)}
  if(!prompt) return json({error:'Invalid topic, settings or conversation'},400)
  const limited=await env.LIMITER.limit({key:req.headers.get('CF-Connecting-IP')??'unknown'})
  if(!limited.success) return json({error:'Too many turns. Try again in a minute.'},429)
  const reservation=await env.BUDGET.get(env.BUDGET.idFromName('global')).fetch('https://budget/reserve')
  if(!reservation.ok) return json({error:'Daily conversation allowance reached.'},429)
  try {
    const {text}=await generateText({model:createAI({binding:env.AI}).languageModel(MODEL,{chatTemplateKwargs:{enable_thinking:false}}),...prompt,maxOutputTokens:100,maxRetries:0,abortSignal:AbortSignal.timeout(30000)})
    if(!text.trim()) throw new Error('empty')
    return json({text:text.trim().slice(0,750)})
  } catch {return json({error:'The model could not respond. Try again shortly.'},503)}
}}
