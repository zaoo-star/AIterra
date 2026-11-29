// Trvalá individuální kognice. Hodnoty popisují herní preference, nikoli stav vědomí.
// Osobnost vzniká ze stabilního ID postavy; nikdy nepřechází na jejího nástupce.
const AXES=['curiosity','cooperation','caution','sociability','persistence'];
const clamp=n=>Math.max(0,Math.min(100,Math.round(n)));
function hashText(value){let n=2166136261;for(const c of String(value)){n=Math.imul(n^c.charCodeAt(0),16777619)}return n>>>0}
export function generatePersonality(id){
 const base=hashText(id);
 const out={};
 for(let i=0;i<AXES.length;i++){
  const n=hashText(base+':'+AXES[i]);
  out[AXES[i]]=20+(n%61);
 }
 return out;
}
export function ensureCognition(p){
 if(!p.personality||typeof p.personality!=='object')p.personality=generatePersonality(p.id||p.name||'anonymous');
 for(const axis of AXES){if(!Number.isFinite(p.personality[axis]))p.personality[axis]=generatePersonality(p.id||p.name||'anonymous')[axis];p.personality[axis]=clamp(p.personality[axis])}
 p.experience??={};p.lessons??=[];p.beliefs??=[];p.reflections??=[];
 return p;
}
export function recordOutcome(p,type,success,{reason='',tick=0}={}){
 ensureCognition(p);
 if(typeof type!=='string'||type.length>50)return;
 const e=p.experience[type]??={success:0,failure:0,lastOutcome:null};
 if(success)e.success=Math.min(e.success+1,1000000);else e.failure=Math.min(e.failure+1,1000000);
 e.lastOutcome={success:Boolean(success),reason:String(reason).slice(0,140),tick};
 // A failed attempt is not automatically a lesson; record only the verified result.
 if(!success&&reason){p.lessons.unshift({action:type,fact:String(reason).slice(0,140),tick});p.lessons=p.lessons.slice(0,24)}
}
export function reflect(p,{observation,interpretation,nextStep},tick){
 ensureCognition(p);
 const ok=t=>typeof t==='string'&&t.trim().length>0&&t.trim().length<=200;
 if(!ok(observation)||!ok(interpretation)||!ok(nextStep))return null;
 const item={observation:observation.trim(),interpretation:interpretation.trim(),nextStep:nextStep.trim(),tick,verified:false};
 p.reflections.unshift(item);p.reflections=p.reflections.slice(0,18);
 return item;
}
export function learnBelief(p,{claim,evidence},tick){
 ensureCognition(p);
 if(typeof claim!=='string'||typeof evidence!=='string'||!claim.trim()||!evidence.trim()||claim.length>160||evidence.length>200)return null;
 const belief={claim:claim.trim(),evidence:evidence.trim(),tick,verified:false};
 p.beliefs=[belief,...p.beliefs.filter(x=>x.claim!==belief.claim)].slice(0,24);
 return belief;
}
export function cognitionContext(p){
 ensureCognition(p);
 return {personality:{...p.personality},experience:p.experience,lessons:p.lessons.slice(0,12),beliefs:p.beliefs.slice(0,12),reflections:p.reflections.slice(0,8)};
}
