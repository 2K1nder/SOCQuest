import React,{useState as state,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {LayoutDashboard,Shield,Layers,Files,Mic,Trophy,Clock3,Play,ChevronRight,ArrowRight,UserRound,Mail,Terminal,Users,CloudUpload,LockKeyhole,Zap,Target,CheckCheck,Medal,Crosshair,Activity,Download,BookOpen,Radio,ArrowLeft,Search,ShieldCheck,Check,Menu,X} from 'lucide-react'
import './style.css'
import './lab.css'
import {Hunt,Triage,Skills,ShiftSetup,Notes} from './lab.jsx'

const pages=['Dashboard','Missions','Shift simulator','Incident reports','Interview mode','ATT&CK library','Achievements',null,null,'Threat hunt','Alert triage','Skill analytics']
const icons=[LayoutDashboard,Layers,Clock3,Files,Mic,BookOpen,Trophy,null,null,Search,Target,Activity]
const symbols={login:UserRound,phish:Mail,shell:Terminal,insider:Users,egress:CloudUpload,ransom:LockKeyhole}
const read=k=>JSON.parse(localStorage.getItem(k)||'null')
const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v))
const pad=n=>String(n).padStart(2,'0')
const nums=a=>a.map(n=>'#'+(n+1)).join(', ')||'None'
async function api(path,body){
 const res=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 if(!res.ok)throw Error('Request failed ('+res.status+'). Check the server and retry.')
 return res.json()
}
function Radar(){
 return <div className="sky"><div className="radar"><div className="sweep"/>
 <svg viewBox="-160 -160 320 320" width="100%">
 {[36,69,103,134,152].map(r=><circle key={r} r={r} fill="none" stroke="#aea1ff" strokeOpacity=".32" strokeDasharray={r===152?'1 5':''}/>)}
 {Array.from({length:48},(_,i)=><path key={i} d={i%6?'M0 -129V-134':'M0 0V-145'} stroke="#ac99ff" opacity=".34" transform={'rotate('+i*7.5+')'}/>)}
 {[[0,0],[-78,44],[59,-66],[89,25],[-34,-45],[29,109],[-113,-19]].map(([x,y],i)=><g key={i} transform={'translate('+x+' '+y+')'}><circle r="10" fill="#aa87ff" opacity=".24"/><circle r="4" fill={i%2?'#60f5db':'#d9caff'} style={{filter:'drop-shadow(0 0 5px #ab95ff)'}}/></g>)}
 </svg></div></div>
}
function App(){
 const [search,Query]=state(''),[status,Status]=state('All statuses')
 const [data,set]=state(),[page,P]=state(0),[item,I]=state(),[filter,F]=state('All'),[err,E]=state(''),[shift,S]=state(read('shift')),[now,N]=state(Date.now()),[menu,M]=state(false)
 useEffect(()=>{api('state').then(set).catch(e=>E(e.message));const t=setInterval(()=>N(Date.now()),1000);return()=>clearInterval(t)},[])
 if(!data)return <main>{err||'Loading workspace…'}</main>
 const {reports:R,missions:A,techniques:T}=data
 const best=m=>Math.max(0,...R.filter(r=>r.mission===m.id).map(r=>r.score))
 const done=A.filter(m=>best(m)>=70).length,xp=R.reduce((s,r)=>s+r.earned,0),level=1+Math.floor(xp/500)
 const badges=[[ShieldCheck,'First response','Pass a mission',done>0],[Crosshair,'Precision','Score 100%',R.some(r=>r.score===100)],[Medal,'Veteran','Pass every mission',done===A.length],[Search,'Investigator','Submit five reports',R.length>=5],[Target,'Specialist','Pass a hard mission',A.some(m=>m.difficulty==='Hard'&&best(m)>=70)],[Zap,'High voltage','Earn 1,000 XP',xp>=1000],[CheckCheck,'Comeback','Pass after a failed attempt',R.some(r=>r.score>=70&&R.some(t=>t.id<r.id&&t.mission===r.mission&&t.score<70))]]
 const left=shift?Math.max(0,Math.ceil((shift.end-now)/1000)):0
 const active=left>0&&shift.results.length<shift.queue.length
 const current=active&&A.find(m=>m.id===shift.queue[shift.results.length])
 function go(p,v){P(p);I(v);F('All');Query('');Status('All statuses');M(false);window.scrollTo(0,0)}
 function update(s){S(s);save('shift',s)}
 function start(pool=A,count=3,minutes=15,random=false){
 const order=[...pool]
 if(random){for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}}
 else order.sort((a,b)=>best(a)-best(b))
 const ids=order.slice(0,count).map(m=>m.id)
 update({queue:ids,end:Date.now()+minutes*60000,results:[]});go(7,A.find(m=>m.id===ids[0]))
 }
 async function submit(body){
 const {id}=await api('reports/'+item.id,body)
 const d=await api('state');set(d)
 const r=d.reports.find(v=>v.id===id)
 if(current?.id===item.id&&Date.now()<=shift.end)update({...shift,results:[...shift.results,r.score]})
 go(8,r)
 }
 const timer=pad(Math.floor(left/60))+':'+pad(left%60)
 const queue=<section className="panel queue"><div className="row"><h2>Mission queue</h2><select aria-label="Difficulty" value={filter} onChange={e=>F(e.target.value)}>{['All','Easy','Medium','Hard'].map(v=><option key={v} value={v}>{v==='All'?'All difficulties':v}</option>)}</select></div>
 {page===1&&<div className="tools pad"><input placeholder="Search by name or host" value={search} onChange={e=>Query(e.target.value)}/><select aria-label="Mission status" value={status} onChange={e=>Status(e.target.value)}>{['All statuses','Passed','Not passed','Drafts'].map(x=><option key={x}>{x}</option>)}</select></div>}
 <div className="mission header"><span>Mission</span><span>Difficulty</span><span>Reward</span><span>Status</span></div>
 {A.filter(m=>(filter==='All'||m.difficulty===filter)&&(m.name+' '+m.host).toLowerCase().includes(search.toLowerCase())&&(status==='All statuses'||(status==='Passed'?best(m)>=70:status==='Drafts'?read('draft'+m.id):best(m)<70))).map(m=>{
 const Icon=symbols[m.id]||Shield,b=best(m)
 return <button key={m.id} className="mission" onClick={()=>go(7,m)}><strong><i className={m.id}><Icon/></i>{m.name}</strong><span><small className={m.difficulty}>{m.difficulty}</small></span><b className="xp"><Zap/>{m.xp} XP</b><span className={'status '+(b>=70?'green':'')}>{b>=70?'Passed':read('draft'+m.id)?'In progress':R.some(r=>r.mission===m.id)?'Retry':'Open'}</span><ChevronRight/></button>})}</section>
 const awards=<section className="panel"><div className="row"><h2>Achievements</h2><span>{badges.filter(b=>b[3]).length} / {badges.length}</span></div>
 {badges.map(([Icon,title,desc,won])=><div className="badge" key={title}><i className={won?'won':''}><Icon/></i><div><strong>{title}</strong><div className="muted">{desc}</div></div>{won?<Check className="green"/>:<LockKeyhole/>}</div>)}</section>
 return <><aside className={menu?'show':''}><div className="brand"><div className="logo"><Shield/><Zap/></div>SOC<span>Quest</span><button className="mobile" onClick={()=>M(false)}><X/></button></div>
 {[0,1,2,3,9,4,10,5,6,11].map(i=>{const Icon=icons[i],name=pages[i];return <React.Fragment key={name}>{[0,4,6].includes(i)&&<label>{i===0?'Workspace':i===4?'Training':'Progress'}</label>}<button className={(page===i||page===7&&i===1||page===8&&i===3)?'nav active':'nav'} onClick={()=>go(i)}><Icon/>{name}</button></React.Fragment>})}
 <div className="profile"><i>SA</i><div><strong>Analyst</strong><div className="muted">Level {level} · SOC Analyst</div></div></div></aside>
 <main><header><button className="mobile" onClick={()=>M(true)}><Menu/></button><span>Workspace</span><ChevronRight/>{pages[page]||item.name}<div className="push"/>{active&&<button onClick={()=>go(2)} className="green"><Clock3/>{timer}</button>}<b className="online">Local lab</b><b className="xp"><Zap/>{xp.toLocaleString('en-US')} XP</b></header>
 <article><h1>{pages[page]||item.name}</h1>
 {page===0&&<><p>Welcome back, analyst. Here’s your training overview.</p>
 <div className="hero"><Radar/><div className="front"><b className="eyebrow"><Radio/> SHIFT SIMULATOR</b><h3>{active?'Shift in progress':shift?'Shift complete':'Ready for your shift?'}</h3>
 <div>{active?timer+' left · '+shift.results.length+' submitted':shift?'Review your results and prepare for another shift.':'Triage alerts, investigate incidents and file reports.'}</div>
 <button className="primary" onClick={()=>shift?go(2):start()}><Play fill="currentColor"/>{active?'Resume shift':shift?'View results':'Start shift'}</button>{!shift&&<span><Clock3/>15 min <em>·</em> {Math.min(A.length,3)} missions</span>}</div></div></>}
 {(page===0||page===1)&&<div className={page===0?'grid':''}>{queue}{page===0&&<div className="stack"><section className="panel"><div className="row"><h2>Your progress</h2><Activity/></div>
 <div className="progress"><div className="ring" style={{'--p':done/A.length*360+'deg'}}><strong>{Math.round(done/A.length*100)}%</strong></div><div><h2>Level {level}</h2><p>{done} of {A.length} missions passed</p></div></div>
 <div className="line"><div style={{width:xp%500/5+'%'}}/></div><div className="between"><span>{xp%500} / 500 XP</span>Level {level+1}</div></section>{awards}</div>}</div>}
 {page===2&&<section className="panel pad"><h2>{active?timer+' remaining':shift?'Shift debrief':'Configure your shift'}</h2><p>Work through the assigned missions in order. The timer continues when you leave this page. Submit before time runs out. Unfinished cases count as zero for the shift. Practice remains available afterward.</p>
 {shift&&shift.queue.map((id,i)=><div className="row" key={id}>{A.find(m=>m.id===id)?.name||id}<strong>{shift.results[i]!==undefined?shift.results[i]+'%':active?'Pending':'Missed'}</strong></div>)}
 {shift&&!active&&<h2>Shift score · {Math.round(shift.results.reduce((a,b)=>a+b,0)/shift.queue.length)}%</h2>}
 <div className="labspace">{current?<button className="primary" onClick={()=>go(7,current)}>Resume shift<ArrowRight/></button>:<ShiftSetup cases={A} start={start}/>}</div></section>}
 {page===3&&<section className="panel">{!R.length&&<div className="pad">Submitted reports will appear here.<button className="primary" onClick={()=>go(1)}>Browse missions</button></div>}{R.map(r=><button className="row" key={r.id} onClick={()=>go(8,r)}>{r.name} · {new Date(r.created).toLocaleString()}<b>{r.score}% · +{r.earned} XP</b><ChevronRight/></button>)}</section>}
 {page===4&&<Interview cases={A}/>}
 {page===5&&<section className="panel">{Object.entries(T).map(([id,name])=><a className="row" key={id} href={'https://attack.mitre.org/techniques/'+id.replace('.','/')+'/'} target="_blank" rel="noreferrer">{id} · {name}<ArrowRight/></a>)}</section>}
 {page===6&&awards}
 {page===9&&<Hunt cases={A} open={(m,time)=>go(7,{...m,focusTime:time})}/>}
 {page===10&&<Triage/>}
 {page===11&&<Skills cases={A} reports={R} open={m=>go(7,m)}/>}
 {page===7&&<Case key={item.id} m={item} tech={T} submit={submit} back={()=>go(1)} timed={current?.id===item.id}/>}
 {page===8&&<Result r={item} next={()=>current?go(7,current):go(shift?2:1)} label={current?'Next shift case':shift?'Shift debrief':'Mission queue'}/>}
 </article></main></>
}

function Traffic({m,select}){
 const [sort,Order]=state('sent'),[query,Filter]=state('')
 const rows=m.flows.filter(f=>(f.peer+' '+f.protocol).toLowerCase().includes(query.toLowerCase())).sort((a,b)=>b[sort]-a[sort])
 const bytes=n=>new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}).format(n)+'B'
 const total=k=>rows.reduce((a,f)=>a+f[k],0)
 return <div className="pad"><input placeholder="Filter by peer or protocol" value={query} onChange={e=>Filter(e.target.value)}/>
 <p>{m.host} · {bytes(total('sent'))} sent · {bytes(total('received'))} received</p>
 <select aria-label="Sort network flows" value={sort} onChange={e=>Order(e.target.value)}><option value="sent">Most sent first</option><option value="received">Most received first</option></select>
 <p>Choose a connection to inspect the linked event.</p>
 {rows.map((f,i)=><button className="event" key={i} onClick={()=>select(f.event)}><strong>#{f.event+1}　{m.events[f.event][0]}　{f.protocol} · {f.peer}</strong>
 <code>↑ {bytes(f.sent)} sent　 ↓ {bytes(f.received)} received</code>
 <div className="line" style={{margin:'10px 0 0'}}><div style={{width:100*f[sort]/Math.max(1,rows[0][sort])+'%'}}/></div></button>)}</div>
}
function Case({m,tech,submit,back,timed}){
 const [network,Network]=state(false)
 const key='draft'+m.id
 const [d,D]=state(read(key)||{evidence:[],technique:'',answer:'',action:'',summary:''}),[q,Q]=state(m.focusTime||''),[busy,B]=state(false),[msg,M]=state('')
 function edit(k,v){let x={...d,[k]:v};D(x);save(key,x)}
 const field=k=>({required:true,value:d[k],onChange:e=>edit(k,e.target.value)})
 async function send(e){
 e.preventDefault();B(true)
 try{await submit({...d,action:Number(d.action)});localStorage.removeItem(key)}
 catch(err){M(err.message);B(false)}
 }
 return <><button onClick={back}><ArrowLeft/> Missions</button><p>{timed?'Timed shift':'Practice'} · {m.host} · {m.xp} XP</p><h2>{m.brief}</h2><Notes id={m.id} append={text=>edit("summary",[d.summary,text].filter(Boolean).join("\n").slice(0,3000))}/>
 <div className="grid investigation"><section className="panel"><div className="row"><h2>{network?"Network flows":"Event timeline"}</h2>{m.flows.length>0&&<button className="green" onClick={()=>{Network(!network);Q("")}}><Activity/>{network?"Event timeline":"Network flows"}</button>}</div>{network?<Traffic m={m} select={i=>{Q(m.events[i][0]);Network(false)}}/>:<div className="pad"><input placeholder="Search logs, IPs or processes" value={q} onChange={e=>Q(e.target.value)}/><p>{d.evidence.length} selected · Choose records supporting your finding. {q&&<button onClick={()=>Q("")}>Show all</button>}</p>
 {m.events.map(([time,source,detail],i)=>{
 const on=d.evidence.includes(i)
 return [time,source,detail].join(' ').toLowerCase().includes(q.toLowerCase())&&<button className={'event '+(on?'picked':'')} key={i} aria-pressed={on} onClick={()=>edit('evidence',on?d.evidence.filter(n=>n!==i):[...d.evidence,i])}><strong>#{i+1}　{time}　{source} {on?'✓':''}</strong><code>{detail}</code></button>})}</div>}</section>
 <form className="panel pad" onSubmit={send}><h2>Incident report</h2>
 <label>{m.question}<input {...field('answer')} maxLength="200"/></label>
 <label>MITRE ATT&CK<select {...field('technique')}><option value="">Select technique</option>{Object.entries(tech).map(([id,label])=><option key={id} value={id}>{id} · {label}</option>)}</select></label>
 <label>Recommended response<select {...field('action')}><option value="">Select response</option>{m.actions.map((a,i)=><option key={i} value={i}>{a}</option>)}</select></label>
 <label>Analyst summary<textarea rows="5" placeholder="Describe the evidence, scope and next steps…" {...field('summary')} maxLength="3000" minLength="20"/></label>
 <div className="muted">20+ characters · Saved locally · Summary is for review only</div>
 <button className="primary" disabled={busy||!d.evidence.length||d.summary.trim().length<20||!d.answer.trim()}>Submit report <ArrowRight/></button><p>{msg}</p></form></div></>
}
function Result({r,next,label}){
 const blob=new Blob([JSON.stringify(r,null,2)],{type:'application/json'})
 const url=React.useMemo(()=>URL.createObjectURL(blob),[r])
 useEffect(()=>()=>URL.revokeObjectURL(url),[url])
 return <section className="panel pad"><h2>{r.score}% · {r.score>=70?'Passed':'Needs review'} · +{r.earned} XP</h2><p>{r.reason}</p>
 {Object.entries(r.points).map(([name,n],i)=><div className="row" key={name}><div><strong>{name}</strong><p>Your answer · {[nums(r.evidence),r.answer,r.technique,r.selected][i]}<br/>Expected · {[nums(r.expected),r.finding,r.mapping,r.response][i]}</p></div><b>{n}/{i?20:40}</b></div>)}
 <h2>Analyst summary</h2><p style={{whiteSpace:'pre-wrap'}}>{r.summary}</p>{r.logs.map((l,i)=><code key={i}>{l.join(' · ')}</code>)}
 <p>70% to pass. Only improvements to your best passing result earn XP.</p>
 <a href={url} download={'SOCQuest-'+r.id+'.json'}><Download/> Export report</a>　<button onClick={()=>window.print()}>Print / PDF</button>　 <button className="primary" onClick={next}>{label}<ArrowRight/></button></section>
}
function Interview({cases}){
 const [n,N]=state(0),[answer,A]=state(''),[show,S]=state(false),[score,C]=state(0)
 if(n===cases.length)return <section className="panel pad"><h2>Self-assessment · {score} / {n} confident</h2><button className="primary" onClick={()=>{N(0);C(0)}}>Restart interview</button></section>
 return <section className="panel pad"><p>Question {n+1} of {cases.length} · {cases[n].name}</p><h2>{cases[n].interview[0]}</h2><textarea rows="6" placeholder="Answer in your own words…" value={answer} onChange={e=>A(e.target.value)}/>
 {show?<><p>{cases[n].interview[1]}</p>{['Needs practice','Confident'].map((s,i)=><button key={s} className="primary" onClick={()=>{C(score+i);N(n+1);A('');S(false)}}>{s}</button>)}</>:<button className="primary" disabled={!answer.trim()} onClick={()=>S(true)}>Reveal model answer</button>}</section>
}
createRoot(document.getElementById('root')).render(<App/>)
