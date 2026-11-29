import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'aiterra-test-'));
const port=20000+Math.floor(Math.random()*30000);
const base='http://127.0.0.1:'+port;
const child=spawn(process.execPath,['server/server.mjs'],{cwd:root,env:{...process.env,PORT:String(port),AITERRA_DATA_DIR:dir,AITERRA_ADMIN_KEY:'testing-admin-secret'},stdio:'pipe'});
const errors=[];child.stderr.on('data',d=>errors.push(String(d)));
async function ready(){for(let i=0;i<60;i++){try{const r=await fetch(base+'/api/world');if(r.ok)return}catch{}await new Promise(r=>setTimeout(r,100))}throw Error('Server did not start: '+errors.join(''))}
test('spectator, admin agent registration, authorization, context and persistence',async()=>{
try{
await ready();
let r=await fetch(base+'/api/world');assert.equal(r.status,200);let w=await r.json();assert.equal(w.people.length,0);assert.equal(w.buildings.length,3);assert.equal(w.seed,861207);
r=await fetch(base+'/api/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Manual'})});assert.equal(r.status,404);
r=await fetch(base+'/api/agents/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Tester'})});assert.equal(r.status,403);
r=await fetch(base+'/api/agents/register',{method:'POST',headers:{'Content-Type':'application/json','x-admin-key':'testing-admin-secret'},body:JSON.stringify({name:'Tester'})});assert.equal(r.status,201);const {token,id}=await r.json();assert.equal(token.length,64);
r=await fetch(base+'/api/me',{headers:{Authorization:'Bearer '+token}});assert.equal(r.status,200);assert.equal((await r.json()).id,id);
r=await fetch(base+'/api/agent/context',{headers:{Authorization:'Bearer '+token}});assert.equal(r.status,200);const context=await r.json();assert.equal(context.tiles.length,11);assert.equal(context.person.id,id);
r=await fetch(base+'/api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'move',dx:1,dy:0})});assert.equal(r.status,401);
r=await fetch(base+'/api/world');w=await r.json();assert.equal(w.people.length,1);assert.equal(w.people[0].name,'Tester');assert.equal(Object.hasOwn(w.people[0],'tokenHash'),false);
assert.equal(w.people[0].aiStatus.phase,'waiting');
r=await fetch(base+'/api/agent/status',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phase:'thinking'})});assert.equal(r.status,401);
r=await fetch(base+'/api/agent/status',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({phase:'thinking',detail:'Přemýšlím nad prvním příkazem'})});assert.equal(r.status,200);
r=await fetch(base+'/api/world');w=await r.json();
assert.equal(w.people[0].aiStatus.phase,'thinking');
assert.equal(w.people[0].aiStatus.detail,'Přemýšlím nad prvním příkazem');
r=await fetch(base+'/api/action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({type:'move',dx:2,dy:0})});assert.equal(r.status,400);
r=await fetch(base+'/api/world');w=await r.json();
assert.equal(w.people[0].commands[0].command.type,'move');
assert.equal(w.people[0].commands[0].status,'odmítnuto');
assert.equal(w.people[0].commands[0].reason,'Pohyb pouze o jedno pole');
assert.ok(Number.isFinite(w.people[0].commands[0].time));
assert.equal(Object.hasOwn(w.people[0],'tokenHash'),false);
await new Promise(r=>setTimeout(r,900));
r=await fetch(base+'/api/action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({type:'plan',description:'Chci postavit chatu',reason:'Potřebuji přístřeší'})});assert.equal(r.status,200);
r=await fetch(base+'/api/agent/context',{headers:{Authorization:'Bearer '+token}});const after=await r.json();
assert.equal(after.person.goals[0].description,'Chci postavit chatu');
r=await fetch(base+'/api/world');w=await r.json();
assert.equal(w.people[0].commands[0].command.type,'plan');
assert.equal(w.people[0].commands[0].status,'přijato');
assert.equal(w.people[0].aiStatus.phase,'active');
assert.equal(w.people[0].commands[0].command.description,'Chci postavit chatu');
assert.equal(w.people[0].commands[1].status,'odmítnuto');
assert.ok(after.person.memories.some(m=>m.type==='goal'));
assert.ok(after.actions.some(a=>a.type==='build_custom'));
assert.ok(after.actions.some(a=>a.type==='speak'));
assert.ok(after.actions.some(a=>a.type==='research'));
assert.equal(after.materialLab.limits.maxMethods,4);
assert.ok(after.materialLab.methods.heat);
await new Promise(r=>setTimeout(r,900));
r=await fetch(base+'/api/action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({type:'research',materials:{clay:2,stone:1},methods:['mix','press','heat'],hypothesis:'Jíl zpevní'})});assert.equal(r.status,409);
r=await fetch(base+'/api/agent/context',{headers:{Authorization:'Bearer '+token}});const insufficient=await r.json();assert.equal(insufficient.person.inventory.clay,0);assert.equal(insufficient.person.inventory.stone,0);

await new Promise(r=>setTimeout(r,900));
r=await fetch(base+'/api/action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({type:'schedule',reason:'Prověřím odpočinek',steps:[{type:'rest'},{type:'rest'}]})});assert.equal(r.status,200);
r=await fetch(base+'/api/agent/context',{headers:{Authorization:'Bearer '+token}});const scheduled=await r.json();assert.equal(scheduled.person.activeRoutine.remaining,2);
await new Promise(r=>setTimeout(r,2300));
r=await fetch(base+'/api/agent/context',{headers:{Authorization:'Bearer '+token}});const running=await r.json();assert.ok(running.person.activeRoutine===null||running.person.activeRoutine.remaining<2);
assert.ok(fs.existsSync(path.join(dir,'world.json')));
const html=await (await fetch(base+'/')).text();assert.equal(html.includes('AIterra'),true);assert.equal(html.includes('Poslední příkazy od AI'),true);assert.equal(html.includes('data-move='),false);assert.equal(html.includes('joinButton'),false);
}finally{child.kill('SIGTERM');fs.rmSync(dir,{recursive:true,force:true})}
});
