import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
async function server(handler){
 const instance=http.createServer(handler);
 await new Promise(resolve=>instance.listen(0,'127.0.0.1',resolve));
 return {instance,base:'http://127.0.0.1:'+instance.address().port};
}
function write(res,status,body){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body))}
test('Ollama mode runs an autonomous decision without cloud key',async()=>{
 const actions=[];const aiRequests=[];
 const world=await server(async(req,res)=>{
  if(req.url==='/api/agent/context'&&req.method==='GET'){
   assert.equal(req.headers.authorization,'Bearer '+'a'.repeat(64));
   return write(res,200,{person:{name:'Ada',alive:true,x:0,y:0,inventory:{food:1},hunger:40,energy:98,activeTravel:null,activeRoutine:null},tiles:[[{x:0,y:0,terrain:'grass',blocked:false},{x:1,y:0,terrain:'grass',blocked:false}]],actions:[{type:'rest',format:{type:'rest'}},{type:'forage',format:{type:'forage',x:1,y:0}}]});
  }
  if(req.url==='/api/action'&&req.method==='POST'){
   let input='';for await(const chunk of req)input+=chunk;
   actions.push(JSON.parse(input));
   return write(res,200,{ok:true,person:{energy:55}});
  }
  return write(res,404,{error:'unknown'});
 });
 const ollama=await server(async(req,res)=>{
  assert.equal(req.url,'/api/chat');
  assert.equal(req.method,'POST');
  assert.equal(req.headers.authorization,undefined);
  let input='';for await(const chunk of req)input+=chunk;
  const json=JSON.parse(input);aiRequests.push(json);
  return write(res,200,{message:{role:'assistant',content:aiRequests.length===1?'{"type":"plan","description":"Průzkum neznámé':'{"type":"forage","x":1,"y":0}'},done:true,done_reason:aiRequests.length===1?'length':'stop'});
 });
 try{
  const child=spawn(process.execPath,['agent-bridge/runner.mjs'],{cwd:root,env:{
   ...process.env,AI_PROVIDER:'ollama',AITERRA_AGENT_TOKEN:'a'.repeat(64),
   AI_CHAT_URL:ollama.base+'/api/chat',AI_MODEL:'test-local',
   AITERRA_WORLD_URL:world.base,AGENT_MAX_CALLS:'1',AGENT_INTERVAL_MS:'3000',AI_API_KEY:''
  },stdio:['ignore','pipe','pipe']});
  let output='';child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);
  const code=await Promise.race([new Promise(resolve=>child.once('exit',resolve)),new Promise((_,reject)=>setTimeout(()=>{child.kill();reject(Error('Timeout: '+output))},12000))]);
  assert.equal(code,0,output);
  assert.deepEqual(actions,[{type:'forage',x:1,y:0}]);
  assert.equal(aiRequests.length,2);
  assert.equal(aiRequests[0].model,'test-local');
  assert.equal(aiRequests[0].think,false);
  assert.equal(aiRequests[0].stream,false);
  assert.equal(aiRequests[0].format,'json');
  assert.equal(aiRequests[0].options.num_ctx,4096);
  assert.equal(aiRequests[0].options.num_predict,384);
  assert.equal(aiRequests[1].options.num_predict,384);
  assert.ok(aiRequests[0].messages[0].content.length<1400);
  assert.ok(aiRequests[0].messages[1].content.length<2500);
  assert.match(output,/Lokální Ollama/);
  assert.match(output,/Zkouším krátkou opravu JSON/);
  assert.ok(!aiRequests[1].messages[0].content.includes('{"type":"rest"}'));
  assert.match(aiRequests[1].messages[0].content,/forage/);
 }finally{
  await Promise.all([new Promise(resolve=>world.instance.close(resolve)),new Promise(resolve=>ollama.instance.close(resolve))]);
 }
});
