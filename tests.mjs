import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const url='http://127.0.0.1:8788/api/'
const scenarios=fs.readdirSync('scenarios').filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync('scenarios/'+f)))
test('scenario consistency',()=>{
 assert.equal(new Set(scenarios.map(s=>s.id)).size,scenarios.length)
 for(const s of scenarios){
 assert.ok(s.actions[s.correct] && s.evidence.every(i=>s.events[i]))
 assert.ok(s.evidence.length && s.events.every(e=>e.length===3))
 }
})
test('fresh disposable test instance only',{skip:process.env.TEST_LAB!=='1'},async()=>{
 const state=async()=>await (await fetch(url+'state')).json()
 const initial=await state()
 assert.equal(initial.reports.length,0)
 assert.equal(initial.missions.length,scenarios.length)
 for(const s of scenarios){
 const m=initial.missions.find(v=>v.id===s.id)
 assert.ok(!m.answer && !m.correct && !m.evidence && !m.technique)
 const post=(changes={})=>fetch(url+'reports/'+s.id,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...s,action:s.correct,summary:'Test report for the isolated environment',...changes})})
 assert.equal((await post({action:99})).status,422)
 await post({answer:'wrong',evidence:[]})
 assert.equal((await state()).reports[0].earned,0)
 await post({answer:'wrong'})
 assert.equal((await state()).reports[0].score,80)
 const pair=await Promise.all([post(),post()])
 assert.ok(pair.every(r=>r.ok))
 const rows=(await state()).reports.filter(r=>r.mission===s.id)
 assert.equal(rows[0].score,100)
 assert.equal(rows.reduce((a,r)=>a+r.earned,0),s.xp)
 }
})
