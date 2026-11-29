import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
async function server(handler){const instance=http.createServer(handler);await new Promise(r=>instance.listen(0,'127.0.0.1',r));return instance}
const reply=(res,body,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body))};
test('one-command local demo creates agent and runs free mock Ollama',async()=>{
 const actions=[];
 const ollama=await server(async(req,res)=>{
  if(req.url==='/api/tags')return reply(res,{models:[{name:'qwen3:4b',model:'qwen3:4b'}]});
  if(req.url==='/api/chat'){let raw='';for await(const chunk of req)raw+=chunk;const data=JSON.parse(raw);assert.equal(data.model,'qwen3:4b');return reply(res,{message:{content:'{"type":"plan","description":"Zajistím si jídlo","reason":"Musím přežít"}'}})}
  reply(res,{error:'unknown'},404);
 });
 // Obtain a free port, release it and allow the launcher to bind.
 const probe=await server((_,res)=>reply(res,{}));const port=probe.address().port;await new Promise(r=>probe.close(r));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'aiterra-local-'));
 let child=null;
 try{
  child=spawn(process.execPath,['agent-bridge/local-demo.mjs'],{cwd:root,env:{
   ...process.env,PORT:String(port),AITERRA_DATA_DIR:dir,
   AITERRA_OLLAMA_URL:'http://127.0.0.1:'+ollama.address().port,
   AGENT_MAX_CALLS:'1',AGENT_INTERVAL_MS:'3000',AITERRA_NAME:'TestAI',
   AI_API_KEY:''
  },stdio:['ignore','pipe','pipe']});
  let output='';child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);
  let timer;
  const code=await Promise.race([
   new Promise(resolve=>child.once('exit',resolve)),
   new Promise((_,reject)=>{timer=setTimeout(()=>{child.kill();reject(Error('Timeout: '+output))},18000)})
  ]);
  clearTimeout(timer);
  assert.equal(code,0,output);
  assert.match(output,/Vesničan: TestAI/);
  assert.match(output,/Lokální Ollama/);
  const world=JSON.parse(fs.readFileSync(path.join(dir,'world.json'),'utf8'));
  const player=Object.values(world.players).find(p=>p.name==='TestAI');
  assert.ok(player);
  assert.equal(player.lastDecision?.type,'plan');
  assert.equal(player.experience.plan.success,1);
 }finally{
  if(child&&!child.killed)child.kill();
  await new Promise(resolve=>ollama.close(resolve));
  fs.rmSync(dir,{recursive:true,force:true});
 }
});
