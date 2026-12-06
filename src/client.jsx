import React,{useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {defaults} from './policy.js'
import './style.css'
function Banter(){
 const [topic,setTopic]=useState(''),[settings,setSettings]=useState(defaults),[turns,setTurns]=useState(6),[history,setHistory]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const active=useRef(null)
 async function start(e){
   e.preventDefault(); if(active.current || !topic.trim())return
   const run=new AbortController();active.current=run;setBusy(true);setError('');setHistory([])
   const replies=[]
   try {for(let i=0;i<turns;i++){
     const res=await fetch('/api/turn',{method:'POST',headers:{'Content-Type':'application/json'},signal:run.signal,body:JSON.stringify({topic,settings,turns,history:replies})})
     const result=await res.json();if(!res.ok)throw new Error(result.error||'Unable to get a reply.')
     replies.push(result.text);setHistory([...replies])
   }}catch(e){if(!run.signal.aborted)setError(e.message)}finally{active.current=null;setBusy(false)}
 }
 return <main><header><img width="70" height="70" src="/assets/banter-ai-logo.png" alt=""/><div><h1>Banter AI</h1><p>Give Eve and Walle something to talk about.</p></div></header>
 <form onSubmit={start}><label htmlFor="topic">Conversation topic</label><div className="row"><input id="topic" required maxLength={240} disabled={busy} value={topic} onChange={e=>setTopic(e.target.value)} placeholder="What makes a garden thrive?"/>{busy?<button type="button" onClick={()=>active.current?.abort()}>Stop</button>:<button>Start</button>}</div>
 <details><summary>Conversation settings</summary><fieldset disabled={busy}><label>Number of turns <input type="number" required min="2" max="10" value={turns} onChange={e=>setTurns(Number(e.target.value))}/></label>
 {Object.entries({eve:'Eve’s personality',walle:'Walle’s personality',first:'Opening instruction',middle:'Conversation instruction',last:'Closing instruction'}).map(([key,label])=><label key={key}>{label}<textarea required maxLength={300} value={settings[key]} onChange={e=>setSettings({...settings,[key]:e.target.value})}/></label>)}</fieldset></details></form>
 <p role="status">{error || (busy?'Conversation in progress…':'')}</p>
 <ol aria-label="Conversation">{history.map((msg,i)=><li key={i} className={i%2?'right':''}><img width="50" height="50" src={i%2?'/assets/wallepfp.jpeg':'/assets/evepfp.png'} alt=""/><div><strong>{i%2?'Walle':'Eve'}</strong><p>{msg}</p></div></li>)}</ol></main>
}
createRoot(document.getElementById('root')).render(<Banter/>)
