// One-command local AIterra demo. Keys exist only in this process and child environments.
// No OpenAI / Claude / remote cloud calls are required.
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const PROVIDER=(process.env.AI_PROVIDER||'ollama').toLowerCase();
const IS_CLAUDE=PROVIDER==='claude'||PROVIDER==='anthropic';
if(PROVIDER!=='ollama'&&!IS_CLAUDE)throw Error('Podporované AI_PROVIDER: ollama, anthropic');
const API_KEY=process.env.ANTHROPIC_API_KEY||process.env.AI_API_KEY||'';
const MODEL=process.env.AI_MODEL||(IS_CLAUDE?'claude-haiku-5-5':'qwen3:4b');
const PORT=Number(process.env.PORT||3000);
const MAX_CALLS=process.env.AGENT_MAX_CALLS||(IS_CLAUDE?'3':'12');
const INTERVAL=process.env.AGENT_INTERVAL_MS||'15000';
const CHARACTER=process.env.AITERRA_NAME||'Ada';
const FORCE_NEW=process.env.AITERRA_NEW_AGENTS==='1';
const SECOND_PROVIDER=(process.env.AITERRA_SECOND_AI||'').toLowerCase();
const ADD_CLAUDE=SECOND_PROVIDER==='claude'||SECOND_PROVIDER==='anthropic';
if(SECOND_PROVIDER&&!ADD_CLAUDE)throw Error('AITERRA_SECOND_AI podporuje zatím jen claude');
const SECOND_NAME=process.env.AITERRA_SECOND_NAME||'Claude';
const SECOND_MODEL=process.env.AITERRA_SECOND_MODEL||'claude-haiku-5-5';
const SECOND_MAX_CALLS=process.env.AITERRA_SECOND_MAX_CALLS||'3';
const WORLD_URL='http://127.0.0.1:'+PORT;
const OLLAMA_URL=process.env.AITERRA_OLLAMA_URL||'http://127.0.0.1:11434';
if(!IS_CLAUDE&&!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(OLLAMA_URL))throw Error('Ollama musí být na lokálním počítači.');
const ADMIN_KEY=crypto.randomBytes(32).toString('hex');
let server=null,shuttingDown=false;
const runners=new Set();
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function getJson(url,options={}){
 const response=await fetch(url,{...options,signal:AbortSignal.timeout(10000)});
 const body=await response.json();
 if(!response.ok)throw Error('HTTP '+response.status+': '+JSON.stringify(body));
 return body;
}
function shutdown(){
 if(shuttingDown)return;
 shuttingDown=true;
 for(const runner of runners)if(!runner.killed)runner.kill('SIGTERM');
 if(server&&!server.killed)server.kill('SIGTERM');
}
process.on('SIGINT',shutdown);
process.on('SIGTERM',shutdown);
async function main(){
 console.log(IS_CLAUDE?'AIterra – Claude přes Anthropic API (placená volání)':'AIterra – místní AI bez placeného API');
 if(IS_CLAUDE||ADD_CLAUDE){
  if(!API_KEY)throw Error('Chybí ANTHROPIC_API_KEY. Zadej API klíč jako proměnnou prostředí ve svém PowerShellu; nikdy ho nevkládej do hry ani na GitHub.');
 }
 if(!IS_CLAUDE){
  let tags;
  try{tags=await getJson(OLLAMA_URL+'/api/tags')}
  catch{throw Error('Ollama neodpovídá. Nainstaluj ji z https://ollama.com/download/windows, zapni aplikaci a spusť: ollama pull '+MODEL)}
  if(!Array.isArray(tags.models)||!tags.models.some(m=>m.name===MODEL||m.model===MODEL)){
   throw Error('Model '+MODEL+' není stažený. Spusť v PowerShellu: ollama pull '+MODEL);
  }
 }
 // Avoid controlling somebody else's already running server.
 try{
  const response=await fetch(WORLD_URL+'/api/world',{signal:AbortSignal.timeout(1500)});
  if(response.ok)throw Error('Na portu '+PORT+' už běží svět. Před demo spuštěním ukonči starý AIterra server, nebo zvol jiný PORT.');
 }catch(error){if(String(error.message).includes('už běží svět'))throw error}
 server=spawn(process.execPath,['server/server.mjs'],{cwd:ROOT,env:{...process.env,PORT:String(PORT),AITERRA_ADMIN_KEY:ADMIN_KEY},stdio:'inherit'});
 for(let i=0;i<60;i++){
  if(server.exitCode!==null)throw Error('Herní server se nepodařilo spustit.');
  try{const response=await fetch(WORLD_URL+'/api/world',{signal:AbortSignal.timeout(800)});if(response.ok)break}
  catch{}
  if(i===59)throw Error('AIterra server se nespustil během kontrolního intervalu.');
  await pause(150);
 }
 const current=await getJson(WORLD_URL+'/api/world');
 const taken=new Set(current.people.map(p=>p.name.toLowerCase()));
 const reserved=new Set();
 async function attachAgent(preferred){
  if(!FORCE_NEW){
   const match=[...current.people].reverse().find(p=>
    !reserved.has(p.id)&&(
      p.name.toLowerCase()===preferred.toLowerCase()||
      (p.name.toLowerCase().startsWith(preferred.toLowerCase()+' ')&&
       /^[2-9][0-9]*$/.test(p.name.slice(preferred.length+1)))
    ));
   if(match){
    const reused=await getJson(WORLD_URL+'/api/agents/resume',{method:'POST',
     headers:{'Content-Type':'application/json','x-admin-key':ADMIN_KEY},
     body:JSON.stringify({id:match.id})});
    reserved.add(match.id);
    console.log('Navazuji na původního vesničana:',reused.name,'(paměť a svět zachovány)');
    return reused;
   }
  }
  const created=await createAgent(preferred);
  reserved.add(created.id);
  console.log('Vytvořen nový vesničan:',created.name);
  return created;
 }

 async function createAgent(preferred){
  let name=preferred;
  for(let i=2;taken.has(name.toLowerCase())&&i<200;i++)name=preferred.slice(0,20)+' '+i;
  if(taken.has(name.toLowerCase()))throw Error('Nedokážu najít volné jméno agenta '+preferred);
  const joined=await getJson(WORLD_URL+'/api/agents/register',{method:'POST',
   headers:{'Content-Type':'application/json','x-admin-key':ADMIN_KEY},body:JSON.stringify({name})});
  taken.add(name.toLowerCase());
  return joined;
 }
 function launchAgent(joined,provider,model,maxCalls){
  console.log('Vesničan:',joined.name,'| Model:',model,'| Rozhodnutí maximálně:',maxCalls,'| Zdroj:',provider);
  const runner=spawn(process.execPath,['agent-bridge/runner.mjs'],{cwd:ROOT,env:{
   ...process.env,AI_PROVIDER:provider,AI_MODEL:model,
   ...(provider==='ollama'?{AI_CHAT_URL:OLLAMA_URL+'/api/chat'}:{ANTHROPIC_API_KEY:API_KEY}),
   AITERRA_WORLD_URL:WORLD_URL,AITERRA_AGENT_TOKEN:joined.token,
   AGENT_MAX_CALLS:String(maxCalls),AGENT_INTERVAL_MS:String(INTERVAL)
  },stdio:'inherit'});
  runners.add(runner);
  return new Promise(resolve=>runner.once('exit',code=>{runners.delete(runner);resolve({name:joined.name,code})}));
 }
 const first=await attachAgent(CHARACTER);
 const launched=[launchAgent(first,IS_CLAUDE?'anthropic':'ollama',MODEL,MAX_CALLS)];
 if(ADD_CLAUDE){
  const second=await attachAgent(SECOND_NAME);
  launched.push(launchAgent(second,'anthropic',SECOND_MODEL,SECOND_MAX_CALLS));
  console.log('Ve stejném světě běží dvě nezávislé AI: '+first.name+' a '+second.name+'.');
 }
 console.log('Sleduj společný svět na http://localhost:'+PORT);
 console.log('Po dokončení běhů AI server vypnu. Uložený svět v data/world.json zůstane zachovaný.');
 const results=await Promise.all(launched);
 for(const result of results)if(!shuttingDown&&result.code!==0)throw Error('Agent '+result.name+' se ukončil s chybou: '+result.code);
}
try{await main()}catch(error){console.error('\nChyba:',error.message);process.exitCode=1}
finally{
 shutdown();
 if(server&&server.exitCode===null){await Promise.race([new Promise(resolve=>server.once('exit',resolve)),pause(2500)])}
}
