import { gatherBonus } from './artifacts.mjs';
// Agent chooses the complete routine. Server validates and executes only bounded mechanical steps.
// No hidden goal selection and no LLM calls happen here.
const MAX_STEPS=12, MAX_STEPS_RUNNING=60;
const ACTIONS=new Set(['navigate','gather','forage','eat','rest']);
const integer=n=>Number.isSafeInteger(n);
function validStep(step){
 if(!step||typeof step!=='object'||Array.isArray(step)||!ACTIONS.has(step.type))return false;
 if(step.type==='navigate')return integer(step.x)&&integer(step.y)&&Math.abs(step.x)<=100000&&Math.abs(step.y)<=100000;
 if(step.type==='gather'||step.type==='forage')return integer(step.x)&&integer(step.y)&&Math.abs(step.x)<=100000&&Math.abs(step.y)<=100000;
 return true;
}
export function createRoutine(steps,reason,tick){
 if(!Array.isArray(steps)||!steps.length||steps.length>MAX_STEPS||!steps.every(validStep))return {error:'Plán obsahuje neplatné nebo příliš mnohé kroky'};
 if(typeof reason!=='string'||!reason.trim()||reason.length>180)return {error:'Plán potřebuje důvod (1–180 znaků)'};
 return {routine:{reason:reason.trim(),steps:steps.map(s=>({type:s.type,...(s.type==='navigate'||s.type==='gather'||s.type==='forage'?{x:s.x,y:s.y}:{})})),index:0,walk:null,status:'running',createdAtTick:tick,executed:0,feedback:[]}};
}
const adjacent=(p,s)=>Math.abs(p.x-s.x)+Math.abs(p.y-s.y)===1;
export function routineContext(p){
 const r=p.routine;
 if(!r||r.status!=='running')return null;
 return {reason:r.reason,index:r.index,total:r.steps.length,current:r.steps[r.index],remaining:r.steps.length-r.index,executed:r.executed,feedback:r.feedback.slice(-5)};
}
export function stopRoutine(p,status,reason,tick){
 const r=p.routine;
 if(!r||r.status!=='running')return false;
 r.status=status;r.finishedAtTick=tick;r.finishReason=reason;
 r.walk=null;
 r.feedback.push({step:r.index,result:status,reason:String(reason).slice(0,160),tick});
 r.feedback=r.feedback.slice(-10);
 p.routineHistory??=[];p.routineHistory.unshift({reason:r.reason,status,finishReason:r.finishReason,createdAtTick:r.createdAtTick,finishedAtTick:tick,executed:r.executed});p.routineHistory=p.routineHistory.slice(0,10);
 return true;
}
export function advanceRoutine(p,state,env,tick){
 const r=p.routine;
 if(!r||r.status!=='running')return {status:'idle'};
 const fail=reason=>{stopRoutine(p,'blocked',reason,tick);return {status:'blocked',reason}};
 const finishStep=outcome=>{
  r.feedback.push({step:r.index,result:'ok',outcome,tick});r.feedback=r.feedback.slice(-10);
  r.index++;r.walk=null;r.executed++;p.action='Plní plán: '+r.reason.slice(0,70);
  if(r.index===r.steps.length){stopRoutine(p,'complete','Plán dokončen',tick);return {status:'complete',outcome}}
  return {status:'progress',outcome};
 };
 if(!p.alive)return fail('Postava už nežije');
 const nextKind=r.steps[r.index]?.type;
 if((p.hunger<18&&nextKind!=='eat')||(p.energy<9&&nextKind!=='rest'&&nextKind!=='eat'))return fail('Hlad nebo vyčerpání vyžaduje nové rozhodnutí AI');
 if(tick-r.createdAtTick>MAX_STEPS_RUNNING)return fail('Plán překročil časový limit');
 const step=r.steps[r.index];
 if(!step)return fail('Neplatná pozice v plánu');
 if(step.type==='navigate'){
  if(!r.walk){
   const path=env.findPath(p,step,env.walkable);
   if(path===null)return fail('Cesta neexistuje nebo je příliš daleko');
   r.walk=path;
   if(!path.length)return finishStep('Již v cíli');
  }
  const next=r.walk[0];
  if(!env.walkable(next.x,next.y)||state.buildings.some(b=>next.x>=b.x&&next.x<b.x+b.w&&next.y>=b.y&&next.y<b.y+b.h))return fail('Cestu zablokovala změna světa');
  p.x=next.x;p.y=next.y;p.energy=Math.max(0,p.energy-.12);
  r.walk.shift();if(!r.walk.length)return finishStep('Dorazil/a do '+step.x+','+step.y);
  p.action='Cestuje podle vlastního plánu';
  return {status:'progress',outcome:'Pohyb'};
 }
 if(step.type==='rest'){
  if(p.energy>=80)return fail('Odpočinek je zbytečný při energii nad 80 %; pokračuj v průzkumu nebo sběru jídla');
  p.energy=Math.min(100,p.energy+4);return finishStep('Odpočinek')
 }
 if(step.type==='eat'){
  if((p.food||0)<1)return fail('Nemá jídlo');
  p.food--;p.hunger=Math.min(100,p.hunger+30);return finishStep('Najedl/a se');
 }
 if(!adjacent(p,step))return fail('Surovina či potrava není na sousedním poli');
 if(state.buildings.some(b=>step.x>=b.x&&step.x<b.x+b.w&&step.y>=b.y&&step.y<b.y+b.h))return fail('Pole je zastavěné');
 if(step.type==='gather'){
  const t=env.terrain(step.x,step.y);
  if(!['tree','stone','clay'].includes(t))return fail('Materiál na místě není');
  state.patches[step.x+','+step.y]='grass';p[t==='tree'?'wood':t==='stone'?'stone':'clay']+=1+gatherBonus(p);p.energy=Math.max(0,p.energy-.8);
  return finishStep('Vytěženo '+t);
 }
 if(step.type==='forage'){
  if(!['tree','grass'].includes(env.terrain(step.x,step.y)))return fail('Na místě neroste potrava');
  const key=step.x+','+step.y;
  if((state.foraged[key]||0)>env.now()-900000)return fail('Potrava zatím nedorostla');
  if(env.hash(step.x,step.y,51)<.42)return fail('Nenalezeno jedlé jídlo');
  state.foraged[key]=env.now();p.food=Math.min(30,(p.food||0)+1);p.energy=Math.max(0,p.energy-.5);
  return finishStep('Nalezeno jídlo');
 }
 return fail('Nepodporovaný krok');
}
