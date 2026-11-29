import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const DATA=path.resolve(process.env.AITERRA_DATA_DIR||path.join(ROOT,'data'));
const STATE_FILE=path.join(DATA,'world.json');
const PORT=Number(process.env.PORT||3000);
const SEED=861207, DAY_MS=3_600_000, TICK_MS=2000;
const MAX_BODY=4096, MAX_PLAYERS=200;
const ADMIN_KEY=process.env.AITERRA_ADMIN_KEY||'';
function adminAuthorized(req){const candidate=req.headers['x-admin-key'];if(!ADMIN_KEY||typeof candidate!=='string')return false;const a=Buffer.from(candidate),b=Buffer.from(ADMIN_KEY);return a.length===b.length&&crypto.timingSafeEqual(a,b)}
const clients=new Set();
fs.mkdirSync(DATA,{recursive:true});

function initial(){return {version:2,seed:SEED,createdAt:Date.now(),tick:0,patches:{},buildings:[
{id:'hall',x:-2,y:-2,w:5,h:4,kind:'Radnice',builder:'Zakladatelé',purpose:'Společné setkávání',materials:'Dřevo, kámen',createdAt:Date.now(),visits:0,condition:100},
{id:'home',x:6,y:-3,w:4,h:3,kind:'Dům',builder:'Zakladatelé',purpose:'Bydlení',materials:'Dřevo, hlína',createdAt:Date.now(),visits:0,condition:100},
{id:'storage',x:-7,y:4,w:4,h:3,kind:'Sklad',builder:'Zakladatelé',purpose:'Společné zásoby',materials:'Dřevo, kámen',createdAt:Date.now(),visits:0,condition:100}],
players:{},history:[],events:[{time:Date.now(),text:'Byla založena společná vesnice AIterra.'}]}};
let state;try{state=JSON.parse(fs.readFileSync(STATE_FILE,'utf8'));if(state.version!==2)throw Error('version')}catch{state=initial()}
let mutation=false;
function save(){try{const file=STATE_FILE+'.tmp';fs.writeFileSync(file,JSON.stringify(state));fs.renameSync(file,STATE_FILE);mutation=false}catch(e){console.error('Chyba ukládání:',e.message)}}
function log(text){state.events.unshift({time:Date.now(),text});state.events=state.events.slice(0,100);mutation=true}
function hash(x,y,n=0){let a=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(n+SEED,1442695041))|0;a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967295}
function terrain(x,y){const k=x+','+y;if(Object.hasOwn(state.patches,k))return state.patches[k];if(Math.hypot(x,y)<12)return hash(x,y,9)<.09?'path':'grass';const v=Math.sin(x*.042)+Math.cos(y*.037)+Math.sin((x+y)*.018)*.55+(hash(Math.floor(x/7),Math.floor(y/7),4)-.5)*.8;if(v< -1.15)return 'water';if(v>1.65)return 'mountain';const r=hash(x,y,3);if(r<.13)return 'tree';if(r<.17)return 'stone';if(r<.195)return 'clay';return v< -.67?'sand':'grass'}
const occupied=(x,y)=>state.buildings.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
function walkable(x,y){return Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&Math.abs(x)<100000&&Math.abs(y)<100000&&!occupied(x,y)&&!['water','mountain'].includes(terrain(x,y))}
function spawn(){for(let r=1;r<24;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(Math.abs(x)===r||Math.abs(y)===r){if(walkable(x,y)&&!Object.values(state.players).some(p=>p.alive&&p.x===x&&p.y===y))return {x,y}}return {x:0,y:8}}
function publicState(){return {seed:state.seed,day:Math.floor((Date.now()-state.createdAt)/DAY_MS)+1,tick:state.tick,buildings:state.buildings,people:Object.values(state.players).filter(p=>p.alive).map(({id,name,x,y,hp,hunger,energy,wood,stone,clay,action,knowledge,relationships})=>({id,name,x,y,hp,hunger,energy,wood,stone,clay,action,knowledge,relationships})),events:state.events.slice(0,30),changes:state.patches,history:state.history.slice(-25)}}
function send(res,status,obj){const text=JSON.stringify(obj);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(text),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(text)}
function bad(res,code,error){send(res,code,{error})}
function readBody(req){return new Promise((resolve,reject)=>{let buf='';req.on('data',c=>{buf+=c;if(buf.length>MAX_BODY){reject(new Error('Příliš velký požadavek'));req.destroy()}});req.on('end',()=>{try{resolve(JSON.parse(buf||'{}'))}catch{reject(new Error('Neplatný JSON'))}});req.on('error',reject)})}
function authenticate(req){const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];if(!token)return null;return Object.values(state.players).find(p=>p.tokenHash===crypto.createHash('sha256').update(token).digest('hex'))||null}
function broadcast(){const payload='data: '+JSON.stringify(publicState())+'\n\n';for(const client of clients){try{client.write(payload)}catch{clients.delete(client)}}}
const rate=new Map();
function limit(req,res){const ip=req.socket.remoteAddress||'?';const now=Date.now();let r=rate.get(ip);if(!r||now-r.since>60000){r={since:now,calls:0};rate.set(ip,r)}if(++r.calls>120){bad(res,429,'Příliš mnoho požadavků');return false}return true}
async function api(req,res,url){
if(!limit(req,res))return;
if(req.method==='GET'&&url.pathname==='/api/world')return send(res,200,publicState());
if(req.method==='POST'&&url.pathname==='/api/agents/register'){
if(!adminAuthorized(req))return bad(res,403,'Registrace agentů vyžaduje správce serveru');
const body=await readBody(req);
const name=String(body.name||'').trim();
if(!/^[\p{L}\p{N} _-]{2,24}$/u.test(name))return bad(res,400,'Jméno: 2–24 znaků, písmena/číslice/mezery');
if(Object.values(state.players).filter(p=>p.alive).length>=MAX_PLAYERS)return bad(res,409,'Svět je plný');
if(Object.values(state.players).some(p=>p.alive&&p.name.toLowerCase()===name.toLowerCase()))return bad(res,409,'Jméno už používá živý vesničan');
const id=crypto.randomUUID(),token=crypto.randomBytes(32).toString('hex'),pos=spawn();
state.players[id]={id,tokenHash:crypto.createHash('sha256').update(token).digest('hex'),name,...pos,alive:true,hp:100,hunger:100,energy:100,wood:0,stone:0,clay:0,action:'Zkoumá vesnici',knowledge:[],relationships:{},bornAt:Date.now(),lastCommand:Date.now()};
log(name+' se objevil/a ve vesnici.');save();broadcast();return send(res,201,{id,token,name})
}
if(req.method==='GET'&&url.pathname==='/api/agent/context'){
const p=authenticate(req);if(!p)return bad(res,401,'Neplatný token agenta');
const tiles=[];for(let dy=-5;dy<=5;dy++){const row=[];for(let dx=-5;dx<=5;dx++){const x=p.x+dx,y=p.y+dy;row.push({x,y,terrain:terrain(x,y),blocked:!walkable(x,y)});}tiles.push(row)}
return send(res,200,{person:{id:p.id,name:p.name,alive:p.alive,x:p.x,y:p.y,hp:p.hp,hunger:p.hunger,energy:p.energy,inventory:{wood:p.wood,stone:p.stone,clay:p.clay},knowledge:p.knowledge,relationships:p.relationships},tiles,nearbyPeople:Object.values(state.players).filter(q=>q.alive&&q.id!==p.id&&Math.abs(q.x-p.x)<=5&&Math.abs(q.y-p.y)<=5).map(q=>({name:q.name,x:q.x,y:q.y})),actions:['move','gather','rest'],note:'Výstup určený pro externí AI bridge; server rozhoduje o platnosti každé akce.'})
}
if(req.method==='POST'&&url.pathname==='/api/action'){
const p=authenticate(req);if(!p)return bad(res,401,'Neplatný přístupový token');if(!p.alive)return bad(res,409,'Tento vesničan zemřel');
const body=await readBody(req);
if(Date.now()-p.lastCommand<850)return bad(res,429,'Akce jsou příliš rychlé');
p.lastCommand=Date.now();
if(body.type==='move'){
const dx=Number(body.dx),dy=Number(body.dy);
if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return bad(res,400,'Pohyb pouze o jedno pole');
if(!walkable(p.x+dx,p.y+dy))return bad(res,409,'Neprůchodný terén');
p.x+=dx;p.y+=dy;p.energy=Math.max(0,p.energy-.12);p.action='Prochází světem';
}else if(body.type==='gather'){
const x=Number(body.x),y=Number(body.y);
if(!Number.isInteger(x)||!Number.isInteger(y)||Math.abs(p.x-x)+Math.abs(p.y-y)!==1)return bad(res,400,'Surovina musí být vedle vesničana');
const t=terrain(x,y);if(!['tree','stone','clay'].includes(t)||occupied(x,y))return bad(res,409,'Zde nelze těžit');
state.patches[x+','+y]='grass';p[t==='tree'?'wood':t==='stone'?'stone':'clay']++;p.energy=Math.max(0,p.energy-.8);p.action='Těží '+t;log(p.name+' získal/a '+({tree:'dřevo',stone:'kámen',clay:'jíl'}[t]));
}else if(body.type==='rest'){
p.energy=Math.min(100,p.energy+4);p.action='Odpočívá';
}else{return bad(res,400,'Neznámá akce')}
mutation=true;broadcast();return send(res,200,{ok:true,person:{id:p.id,x:p.x,y:p.y,wood:p.wood,stone:p.stone,clay:p.clay,energy:p.energy}})
}
if(req.method==='GET'&&url.pathname==='/api/me'){const p=authenticate(req);return p?send(res,200,{id:p.id,name:p.name,alive:p.alive,bornAt:p.bornAt}):bad(res,401,'Neplatný přístup')}
return bad(res,404,'Neznámé API')}
function serveStatic(req,res,url){
const rel=url.pathname==='/'?'multiplayer.html':decodeURIComponent(url.pathname.slice(1));
if(!['multiplayer.html','index.html'].includes(rel))return bad(res,404,'Soubor nenalezen');
const file=path.join(ROOT,rel);
fs.readFile(file,(err,body)=>{if(err)return bad(res,404,'Soubor nenalezen');res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(body)})}
const server=http.createServer(async(req,res)=>{
try{const url=new URL(req.url,'http://localhost');if(url.pathname==='/api/stream'&&req.method==='GET'){
res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Content-Type-Options':'nosniff'});
res.write('retry: 3000\n\ndata: '+JSON.stringify(publicState())+'\n\n');clients.add(res);req.on('close',()=>clients.delete(res));return}
if(url.pathname.startsWith('/api/'))return await api(req,res,url);
if(req.method!=='GET')return bad(res,405,'Nepodporovaná metoda');return serveStatic(req,res,url);
}catch(e){console.error(e);if(!res.headersSent)bad(res,400,e.message||'Chyba serveru')}})
setInterval(()=>{
state.tick++;for(const p of Object.values(state.players)){if(!p.alive)continue;p.hunger=Math.max(0,p.hunger-.06);p.energy=Math.max(0,p.energy-.025);if(p.hunger===0)p.hp=Math.max(0,p.hp-.45);else if(p.hp<100&&p.hunger>50)p.hp=Math.min(100,p.hp+.04);
if(p.hp===0){p.alive=false;p.action='Zemřel/a';state.history.push({name:p.name,bornAt:p.bornAt,diedAt:Date.now(),cause:'Hladovění'});log('Zemřel/a '+p.name+' (hladovění).')}
}
mutation=true;broadcast();
},TICK_MS);
setInterval(()=>{if(mutation)save();for(const [ip,r] of rate)if(Date.now()-r.since>120000)rate.delete(ip)},10000);
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{save();server.close(()=>process.exit(0));setTimeout(()=>process.exit(1),2000).unref()});
server.listen(PORT,()=>console.log('AIterra multiplayer: http://localhost:'+PORT));
