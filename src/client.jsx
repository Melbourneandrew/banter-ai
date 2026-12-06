import React,{useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {defaults} from './policy.js'
import './style.css'
import SettingsIcon from './components/SettingsIcon.jsx'
import SettingsModal from './components/SettingsModal.jsx'
function Banter(){
 const [topic,setTopic]=useState(''),[settings,setSettings]=useState(defaults),[turns,setTurns]=useState(6),[history,setHistory]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const active=useRef(null),modal=useRef(null)
 const [names,setNames]=useState(["Eve","Walle"]),[showHint,setShowHint]=useState(true)
 async function start(e){
   e.preventDefault(); if(active.current || !topic.trim())return
   if(!Number.isInteger(+turns)||+turns<2||+turns>10||Object.values(settings).some(v=>!v.trim())){setError('Choose 2–10 messages and fill in each instruction in settings.');return}
   setShowHint(false);const run=new AbortController();active.current=run;setBusy(true);setError('');setHistory([])
   const replies=[]
   try {for(let i=0;i<turns;i++){
     const res=await fetch('/api/turn',{method:'POST',headers:{'Content-Type':'application/json'},signal:run.signal,body:JSON.stringify({topic,settings,turns:+turns,history:replies})})
     const result=await res.json();if(!res.ok)throw new Error(result.error||'Unable to get a reply.')
     replies.push(result.text);setHistory([...replies])
   }}catch(e){if(!run.signal.aborted)setError(e.message)}finally{active.current=null;setBusy(false)}
 }
 return <main className="max-w-[1200px] min-w-[800px] m-auto pb-10">
   <form onSubmit={start} className="flex items-center justify-center p-5 space-x-2">
   <input id="topic" type="text" aria-label="Conversation topic" placeholder="Get the conversation started..." className="input input-bordered w-full max-w-xs" required maxLength={240} disabled={busy} value={topic} onChange={e=>setTopic(e.target.value)}/>
   {busy?<button type="button" className="btn btn-outline" onClick={()=>active.current?.abort()}>Stop</button>:<button className="btn btn-outline">Start</button>}
   <div className="relative"><button type="button" className="btn btn-outline" aria-label="Conversation settings" onClick={()=>modal.current?.showModal()}><SettingsIcon/></button>
   {showHint&&<span className="absolute left-full top-1/2 transform -translate-y-1/2 ml-2 whitespace-nowrap">⬅️ Customize the conversation settings!</span>}</div>
   </form><SettingsModal {...{modal,settings,setSettings,turns,setTurns,names,setNames,busy}}/>
      <div className="chat chat-start opacity-0 h-0">
        <div className="chat-image avatar">
          <div className="w-10 rounded-full"></div>
        </div>
        <div className="chat-header">
          <time className="text-xs opacity-50"></time>
        </div>
        <div className="chat-bubble"></div>
        <div className="chat-footer opacity-50"></div>
      </div>
      <div className="chat chat-end opacity-0 h-0">
        <div className="chat-image avatar">
          <div className="w-10 rounded-full"></div>
        </div>
        <div className="chat-header"></div>
        <div className="chat-bubble"></div>
        <div className="chat-footer opacity-50"></div>
      </div>
   {error && <p role="alert" className="text-center">{error}</p>}
   <section aria-label="Conversation" aria-live="polite">{history.map((msg,i)=><div key={i} className={i%2?'chat chat-end':'chat chat-start'}>
    <div className="chat-image avatar"><div className="w-14 rounded-full"><img src={i%2?'/assets/wallepfp.jpeg':'/assets/evepfp.png'} alt="Profile pic"/></div></div>
    <div className="chat-header">{names[i%2]}</div><div className="chat-bubble text-gray-300 text-lg p-4 px-5">{msg}</div>
   </div>)}</section></main>
}
createRoot(document.getElementById('root')).render(<Banter/>)
