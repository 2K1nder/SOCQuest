import React,{useState} from 'react'
import {Search,Bookmark,ArrowRight,Activity,Star,Timer,Target,CheckCircle2} from 'lucide-react'

function useLocal(key,initial){
 const [value,set]=useState(()=>JSON.parse(localStorage.getItem(key)||'null')??initial)
 return [value,v=>{localStorage.setItem(key,JSON.stringify(v));set(v)}]
}
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const percent=(n,d)=>d?Math.round(n/d*100)+'%':'—'
function Stats({values}){
 return <div className="stats">{values.map(([title,value])=><div key={title} className="panel"><span>{title}</span><h2>{value}</h2></div>)}</div>
}
export function Hunt({cases,open}){
 const [query,Q]=useLocal('hunt.query','')
 const [saved,S]=useLocal('hunt.saved',[])
 const [pinned,P]=useLocal('hunt.pins',[])
 const [only,O]=useState(false)
 const all=cases.flatMap(m=>m.events.map(([time,source,detail],i)=>{
 const flows=m.flows.filter(f=>f.event===i)
 return {m,i,id:m.id+'/'+i,time,source,detail,host:m.host,mission:m.name,peer:flows.map(f=>f.peer).join(' '),protocol:flows.map(f=>f.protocol).join(' '),sent:sum(flows.map(f=>f.sent)),received:sum(flows.map(f=>f.received))}
 }))
 const tokens=query.trim().toLowerCase().match(/(?:[^\s"]+|"[^"]*")+/g)||[]
 const rows=all.filter(r=>(!only||pinned.includes(r.id))&&tokens.every(t=>{
 const term=t.replaceAll('"','').replace(/^-/,'')
 const n=term.match(/^(sent|received)([<>])(\d+)$/)
 const field=term.match(/^(host|source|mission|peer|protocol|time|detail):(.+)$/)
 const ok=n?(n[2]==='>'?r[n[1]]>Number(n[3]):r[n[1]]<Number(n[3])):field?r[field[1]].toLowerCase().includes(field[2]):[r.time,r.source,r.detail,r.host,r.mission,r.peer,r.protocol].join(' ').toLowerCase().includes(term)
 return t.startsWith('-')?!ok:ok
 }))
 const term=query.trim()
 return <><p>Search across synthetic cases. Matching indicators in separate missions are leads, not proof of a shared incident.</p>
 <Stats values={[[ 'Events',rows.length+' / '+all.length],['Hosts',new Set(rows.map(r=>r.host)).size],['Linked flows',sum(rows.map(r=>r.m.flows.filter(f=>f.event===r.i).length))],['Pinned',pinned.length]]}/>
 <section className="panel pad"><div className="tools"><input aria-label="Hunt query" placeholder="Search all events…" value={query} onChange={e=>Q(e.target.value)}/><button disabled={!term||saved.includes(term)} onClick={()=>S([term,...saved])}><Bookmark/>Save search</button><button onClick={()=>{Q('');O(false)}}>Clear</button></div>
 <p>Combine terms with spaces. Use quotes for phrases and − to exclude. Flow sizes are bytes.</p>
 <div className="tools"><button aria-pressed={only} onClick={()=>O(!only)}><Star/>Pinned only</button>{['source:Sysmon -inventory','peer:relay.example','sent>1000000','host:FIN-07','source:"Cloud audit"'].map(x=><button key={x} onClick={()=>{Q(x);O(false)}}>{x}</button>)}</div>
 {saved.length>0&&<><p>Saved searches</p><div className="tools">{saved.map(x=><div key={x}><button onClick={()=>{Q(x);O(false)}}>{x}</button> <button aria-label={'Remove '+x} onClick={()=>S(saved.filter(v=>v!==x))}>×</button></div>)}</div></>}
 </section>
 <section className="panel labspace">{!rows.length&&<p className="pad">No matches. Clear your filters or try a different indicator.</p>}
 {rows.map(r=><div key={r.id} className="row hit"><button aria-label={'Pin '+r.id} aria-pressed={pinned.includes(r.id)} onClick={()=>P(pinned.includes(r.id)?pinned.filter(x=>x!==r.id):[...pinned,r.id])}><Star fill={pinned.includes(r.id)?'currentColor':'none'}/></button>
 <div><b>{r.time} · {r.host} · {r.source}</b><code>{r.detail}</code>{r.peer&&<p>{r.protocol} · {r.peer} · ↑ {r.sent.toLocaleString()} B　↓ {r.received.toLocaleString()} B</p>}</div>
 <button onClick={()=>open(r.m,r.time)}>{r.mission} #{r.i+1}<ArrowRight/></button></div>)}</section></>
}
const drills=[
 ['Identity','MFA prompts','A user denies six prompts and a new device just established an active session.',2,'A disputed active session warrants immediate containment and identity review.'],
 ['Endpoint','PowerShell at midnight','The signed inventory job matches its approved host, time, parent, file hash and internal destination. No deviations were found.',0,'The execution matches the approved baseline. Record the supporting change before closing.'],
 ['Network','Large upload','An unfamiliar device sent 850 MB to a vendor. The transfer completed, but neither file sensitivity nor vendor authorization is known.',1,'Identify the asset owner, classify the files and verify the agreement before deciding impact.'],
 ['Email','Message quarantine','A malicious link reached 23 inboxes. Two users report submitting credentials, and sessions are still active.',2,'Escalate the exposed identities, revoke affected sessions and scope delivery.'],
 ['Storage','Nightly purge','Expired test files were removed by the approved service within the exact retention window and scope. Production integrity checks passed.',0,'This is an expected policy action. Document the matching retention policy.'],
 ['Cloud','Unexpected permission','A production privilege change is listed as requested. The outcome and ticket reference are missing.',1,'Retrieve the final audit result and effective permissions before concluding a grant occurred.'],
 ['Endpoint','File changes','An employee sees a payment demand while a process continues rewriting shared documents. Independent checks confirm encryption.',2,'Active destructive impact requires urgent isolation and incident coordination.'],
 ['Network','Remote connection','A workstation contacts an approved support relay. The session owner and support ticket are unknown.',1,'Confirm authorization and interactive activity. A relay alone is inconclusive.'],
 ['Identity','Travel alert','Both sessions used the same managed device through two documented company VPN exits. The user and VPN logs confirm the switch.',0,'The exit change explains the location anomaly. Document the corroborating evidence.'],
 ['Data','Unapproved sharing','A public link is actively serving confidential customer records. The owner confirms the link was never authorized.',2,'Exposure is ongoing. Escalate, restrict the share and preserve access logs.'],
 ['Email','Invoice attachment','An unexpected invoice was delivered. The sender passes authentication but no attachment verdict or recipient context is available.',1,'Check the business relationship, attachment verdict and recipient actions. Authentication alone is insufficient.'],
 ['Cloud','Compute alarm','A rendering node used 99% GPU for an approved job. Scheduler, process and network logs match the ticket and activity stopped at completion.',0,'High utilization is expected for this authorized workload.']
]
const options=['Close as expected','Investigate further','Escalate immediately']
function round(){
 const order=drills.map((_,i)=>i)
 for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 return {order:order.slice(0,6),answers:[],review:false}
}
export function Triage(){
 const [run,R]=useLocal('triage.run',round())
 const [past,H]=useLocal('triage.history',[])
 const {answers,order,review}=run
 const i=answers.length-Number(review)
 const score=answers.filter((a,j)=>a===drills[order[j]][3]).length
 const end=i===order.length
 const [type,name,desc,correct,why]=drills[order[i]]||[]
 return <><p>Choose the next action under this lab policy. Close verified routine activity, investigate uncertain signals and escalate confirmed or ongoing harm.</p>
 <Stats values={[[ 'Round',past.length+1],['Decisions',answers.length+' / 6'],['Accuracy',percent(score,answers.length)],['Best round',past.length?Math.max(...past)+' / 6':'—']]}/>
 <section className="panel pad">{end?<><h2>Round complete · {score} / 6</h2>{order.map((k,j)=><div key={k} className="row"><strong>{drills[k][1]}</strong><span className={answers[j]===drills[k][3]?'green':''}>{options[answers[j]]} {answers[j]===drills[k][3]?'✓':'→ '+options[drills[k][3]]}</span></div>)}<button className="primary" onClick={()=>{H([...past,score]);R(round())}}>New round</button></>:<>
 <b className="eyebrow"><Activity/>{type} · ALERT {i+1}</b><h3>{name}</h3><p>{desc}</p>
 {options.map((opt,j)=><button key={opt} className={'event '+(answers[i]===j?'picked':'')} disabled={review} onClick={()=>R({...run,answers:[...answers,j],review:true})}>{opt}</button>)}
 {review&&<div className="feedback"><h2>{answers[i]===correct?'Correct':'Review'} · {options[correct]}</h2><p>{why}</p><button className="primary" onClick={()=>R({...run,review:false})}>{i===5?'Review round':'Next alert'}<ArrowRight/></button></div>}</>}</section></>
}

export function Skills({reports,cases,open}){
 const last=cases.map(m=>reports.find(r=>r.mission===m.id)).filter(Boolean)
 const skills=[['Evidence',40,'Select only corroborating events. Compare the required records with your submitted set.'],['Finding',20,'Check the exact requested field, such as a hostname versus a full mailbox.'],['ATT&CK',20,'Identify which stage the question asks you to map.'],['Response',20,'Match the scope and urgency of the action to the evidence.']]
 const weak=skills.map(([name,max,hint])=>({name,hint,rate:last.length?sum(last.map(r=>r.points[name]))/(last.length*max):0})).sort((a,b)=>a.rate-b.rate)
 const retry=last.filter(r=>r.score<100).sort((a,b)=>a.score-b.score)
 const untried=cases.filter(m=>!last.some(r=>r.mission===m.id))
 return <><p>Skill scores use your latest report per mission. XP keeps your best passing result.</p>
 <Stats values={[[ 'Reports',reports.length],['Attempted',last.length+' / '+cases.length],['Average',percent(sum(last.map(r=>r.score)),100*last.length)],['Perfect',last.filter(r=>r.score===100).length]]}/>
 <div className="grid investigation"><section className="panel pad"><h2>Skill breakdown</h2>{weak.map(s=><div key={s.name}><div className="row">{s.name}<b>{last.length?percent(s.rate,1):'—'}</b></div><div className="line"><div style={{width:s.rate*100+'%'}}/></div></div>)}
 <p>{!last.length?'Submit a report to unlock personalized recommendations.':weak[0].rate===1?'Full marks across your latest reports.':weak[0].hint}</p></section>
 <section className="panel pad"><h2>Practice plan</h2><p>Revisit low scores first, then try new cases.</p>{[...retry.map(r=>cases.find(m=>m.id===r.mission)),...untried].slice(0,5).map(m=><button key={m.id} className="row" onClick={()=>open(m)}>{m.name}<span>{retry.find(r=>r.mission===m.id)?.score??'New'} <ArrowRight/></span></button>)}{!retry.length&&!untried.length&&<p>All missions mastered.</p>}</section></div>
 <section className="panel labspace pad"><h2>Recent results</h2>{reports.length===0&&<p>No reports yet.</p>}{reports.slice(0,10).map(r=><div className="row" key={r.id}>{r.name}<span>{new Date(r.created).toLocaleDateString()} · {r.score}% · +{r.earned} XP</span></div>)}</section></>
}
export function ShiftSetup({cases,start}){
 const [level,L]=useState('All'),[count,C]=useState(3),[minutes,M]=useState(15),[mode,D]=useState('Lowest scores')
 const pool=cases.filter(m=>level==='All'||m.difficulty===level)
 const size=Math.min(count,pool.length)
 return <><div className="tools">{[['Difficulty',level,L,['All','Easy','Medium','Hard']],['Cases',count,C,[1,2,3,4,5,6]],['Minutes',minutes,M,[5,10,15,20,30,45]],['Order',mode,D,['Lowest scores','Random']]].map(([name,value,set,opts])=><label key={name}>{name}<select value={value} onChange={e=>set(e.target.value)}>{opts.map(v=><option key={v}>{v}</option>)}</select></label>)}</div>
 <button className="primary" disabled={!size} onClick={()=>start(pool,size,minutes,mode==='Random')}>Start shift · {size} cases · {minutes} min <Timer/></button></>
}
export function Notes({id,append}){
 const [text,N]=useLocal('notes.'+id,'')
 return <details className="panel pad labspace"><summary>Investigation notes · {text.length} characters</summary><textarea maxLength={2000} rows={4} placeholder="Timeline, hypotheses, open questions…" value={text} onChange={e=>N(e.target.value)}/><p>Saved in this browser. Only copied text appears in your report.</p><button disabled={!text.trim()} onClick={()=>append(text)}>Append to summary <ArrowRight/></button></details>
}
