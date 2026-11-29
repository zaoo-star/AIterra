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
const MODEL=process.env.AI_MODEL||(IS_CLAUDE?'claude-haiku-4-5':'qwen3:4b');
const PORT=Number(process.env.PORT||3000);
const MAX_CALLS=process.env.AGENT_MAX_CALLS||(IS_CLAUDE?'3':'12');
const INTERVAL=process.env.AGENT_INTERVAL_MS||'15000';
const CHARACTER=process.env.AITERRA_NAME||'Ada';
const WORLD_URL='http://127.0.0.1:'+PORT;
const OLLAMA_URL=process.env.AITERRA_OLLAMA_URL||'http://127.0.0.1:11434';
if(!IS_CLAUDE&&!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(OLLAMA_URL))throw Error('Ollama musí být na lokálním počítači.');
const ADMIN_KEY=crypto.randomBytes(32).toString('hex');
let server=null,runner=null,shuttingDown=false;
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
 if(runner&&!runner.killed)runner.kill('SIGTERM');
 if(server&&!server.killed)server.kill('SIGTERM');
}
process.on('SIGINT',shutdown);
process.on('SIGTERM',shutdown);
async function main(){
 console.log(IS_CLAUDE?'AIterra – Claude přes Anthropic API (placená volání)':'AIterra – místní AI bez placeného API');
 if(IS_CLAUDE){
  if(!API_KEY)throw Error('Chybí ANTHROPIC_API_KEY. Zadej API klíč jako proměnnou prostředí ve svém PowerShellu; nikdy ho nevkládej do hry ani na GitHub.');
 }else{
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
 let name=CHARACTER;
 for(let i=2;taken.has(name.toLowerCase())&&i<200;i++)name=CHARACTER.slice(0,20)+' '+i;
 if(taken.has(name.toLowerCase()))throw Error('Nedokážu najít volné jméno pro nového agenta.');
 const joined=await getJson(WORLD_URL+'/api/agents/register',{method:'POST',headers:{'Content-Type':'application/json','x-admin-key':ADMIN_KEY},body:JSON.stringify({name})});
 console.log('Vesničan:',joined.name,'| Sleduj ho na http://localhost:'+PORT);
 console.log('Model:',MODEL,'| Rozhodnutí maximálně:',MAX_CALLS,'| Zdroj:',IS_CLAUDE?'Claude API':'Ollama');
 console.log('Po ukončení běhu AI server vypnu. Uložený svět v data/world.json zůstane zachovaný.');
 runner=spawn(process.execPath,['agent-bridge/runner.mjs'],{cwd:ROOT,env:{
   ...process.env,AI_PROVIDER:IS_CLAUDE?'anthropic':'ollama',AI_MODEL:MODEL,
   ...(IS_CLAUDE?{ANTHROPIC_API_KEY:API_KEY}:{AI_CHAT_URL:OLLAMA_URL+'/api/chat'}),
   AITERRA_WORLD_URL:WORLD_URL,AITERRA_AGENT_TOKEN:joined.token,
   AGENT_MAX_CALLS:String(MAX_CALLS),AGENT_INTERVAL_MS:String(INTERVAL)
  },stdio:'inherit'});
 const code=await new Promise(resolve=>runner.once('exit',resolve));
 if(!shuttingDown&&code!==0)throw Error('Agent se ukončil s chybou: '+code);
}
try{await main()}catch(error){console.error('\nChyba:',error.message);process.exitCode=1}
finally{
 shutdown();
 if(server&&server.exitCode===null){await Promise.race([new Promise(resolve=>server.once('exit',resolve)),pause(2500)])}
}
