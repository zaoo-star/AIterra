import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function reply(res,body,status=200){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body))}
async function server(handler){const instance=http.createServer(handler);await new Promise(r=>instance.listen(0,'127.0.0.1',r));return instance}
test('one shared world runs Ollama and Claude as independent paid/free agents',async()=>{
 const ollama=await server(async(req,res)=>{
  if(req.url==='/api/tags')return reply(res,{models:[{name:'qwen3:4b'}]});
  if(req.url==='/api/chat')return reply(res,{message:{content:'{"type":"plan","description":"Najdu potravu","reason":"Chci přežít"}'},done:true});
  reply(res,{error:'unknown'},404);
 });
 const calls=[];
 const anthropic=await server(async(req,res)=>{
  if(req.url!=='/v1/messages')return reply(res,{error:'unknown'},404);
  assert.equal(req.headers['x-api-key'],'test-key');
  assert.equal(req.headers['anthropic-version'],'2023-06-01');
  let raw='';for await(const chunk of req)raw+=chunk;
  const body=JSON.parse(raw);calls.push(body);
  assert.equal(body.model,'claude-haiku-5-5');
  return reply(res,{content:[{type:'text',text:'{"type":"plan","description":"Najdu potravu","reason":"Chci přežít"}'}],stop_reason:'end_turn'});
 });
 const probe=await server((_,res)=>reply(res,{}));
 const port=probe.address().port;await new Promise(r=>probe.close(r));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'aiterra-dual-'));
 let child=null;
 try{
  const env={
   ...process.env,NODE_ENV:'test',PORT:String(port),AITERRA_DATA_DIR:dir,
   AITERRA_OLLAMA_URL:'http://127.0.0.1:'+ollama.address().port,
   AITERRA_TEST_ANTHROPIC_URL:'http://127.0.0.1:'+anthropic.address().port+'/v1/messages',
   AI_PROVIDER:'ollama',AITERRA_SECOND_AI:'claude',ANTHROPIC_API_KEY:'test-key',
   AI_MODEL:'qwen3:4b',AGENT_MAX_CALLS:'1',AITERRA_SECOND_MAX_CALLS:'1',
   AGENT_INTERVAL_MS:'3000',AITERRA_NAME:'TestQwen',AITERRA_SECOND_NAME:'TestClaude'
  };
  child=spawn(process.execPath,['agent-bridge/local-demo.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  let output='';child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);
  let timer;
  const exit=await Promise.race([
   new Promise(resolve=>child.once('exit',resolve)),
   new Promise((_,reject)=>{timer=setTimeout(()=>{child.kill();reject(Error('Timeout: '+output))},20000)})
  ]);
  clearTimeout(timer);
  assert.equal(exit,0,output);
  assert.match(output,/TestQwen/);assert.match(output,/TestClaude/);
  const state=JSON.parse(fs.readFileSync(path.join(dir,'world.json'),'utf8'));
  const players=Object.values(state.players);
  assert.equal(players.length,2);
  assert.equal(players.find(p=>p.name==='TestQwen')?.lastDecision?.type,'plan');
  assert.equal(players.find(p=>p.name==='TestClaude')?.lastDecision?.type,'plan');
  assert.equal(calls.length,1);
  // Druhé spuštění musí pokračovat v původních identitách; nesmí vzniknout dva noví obyvatelé.
  child=spawn(process.execPath,['agent-bridge/local-demo.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  let output2='';child.stdout.on('data',d=>output2+=d);child.stderr.on('data',d=>output2+=d);
  let timer2;
  const exit2=await Promise.race([
   new Promise(resolve=>child.once('exit',resolve)),
   new Promise((_,reject)=>{timer2=setTimeout(()=>{child.kill();reject(Error('Restart timeout: '+output2))},20000)})
  ]);
  clearTimeout(timer2);
  assert.equal(exit2,0,output2);
  assert.match(output2,/Navazuji na původního vesničana: TestQwen/);
  assert.match(output2,/Navazuji na původního vesničana: TestClaude/);
  const resumed=JSON.parse(fs.readFileSync(path.join(dir,'world.json'),'utf8'));
  assert.equal(Object.keys(resumed.players).length,2);
  assert.equal(resumed.players[players[0].id]?.id,players[0].id);
  assert.equal(resumed.players[players[1].id]?.id,players[1].id);
  assert.ok(Object.values(resumed.players).every(p=>p.commands.length>=2));
  assert.equal(calls.length,2);
 }finally{
  if(child&&!child.killed)child.kill();
  await Promise.all([new Promise(r=>ollama.close(r)),new Promise(r=>anthropic.close(r))]);
  fs.rmSync(dir,{recursive:true,force:true});
 }
});
