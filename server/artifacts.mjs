// Persistent, server-authoritative craft objects. Blueprints are learned, not globally granted.
export function ensureArtifacts(person){
 person.artifacts??=[];
 person.blueprints??=[];
 return person;
}
export function learnBlueprint(person,research){
 ensureArtifacts(person);
 if(!research||!research.signature||!research.outcome?.usable)return false;
 if(person.blueprints.some(x=>x.signature===research.signature))return false;
 person.blueprints.push({signature:research.signature,kind:research.outcome.kind,properties:{...research.properties},materials:{...research.materials},methods:[...research.methods]});
 person.blueprints=person.blueprints.slice(-100);
 return true;
}
export function blueprint(person,signature){
 ensureArtifacts(person);
 return (typeof signature==='string'&&signature.length<=500?person.blueprints.find(x=>x.signature===signature):null)||null;
}
export function craft(person,signature,simulate,{makeId=()=>'',tick=0}={}){
 ensureArtifacts(person);
 const bp=blueprint(person,signature);
 if(!bp)return {error:'Tento výrobní postup neznáš'};
 if(person.artifacts.length>=30)return {error:'Inventář výrobků je plný'};
 // Recheck stored blueprint against current physical model; never trust agent-generated properties.
 const experiment=simulate({materials:bp.materials,methods:bp.methods,hypothesis:'Opakuji známý výrobní postup'},{wood:person.wood||0,stone:person.stone||0,clay:person.clay||0,energy:person.energy});
 if(experiment.error)return {error:experiment.error};
 if(experiment.signature!==bp.signature||!experiment.outcome.usable)return {error:'Postup již nevede k použitelnému výrobku'};
 const item={id:makeId(),signature:bp.signature,name:experiment.outcome.kind,properties:{...experiment.properties},madeAtTick:tick,condition:100};
 if(!item.id||typeof item.id!=='string')return {error:'Neplatný identifikátor výrobku'};
 for(const [key,n] of Object.entries(experiment.materials))person[key]-=n;
 person.energy-=experiment.energyCost;
 person.artifacts.push(item);
 return {item,energyCost:experiment.energyCost};
}
export function findItem(person,id){ensureArtifacts(person);return person.artifacts.find(x=>x.id===id)}
export function useItem(person,itemId,mode,building){
 const item=findItem(person,itemId);
 if(!item)return {error:'Výrobek není ve tvém inventáři'};
 if(!Number.isFinite(item.condition)||item.condition<=0)return {error:'Výrobek je zničený'};
 if(mode==='equip'){
  if(item.properties.hardness<35||item.properties.cohesion<35)return {error:'Materiál se nehodí jako nástroj'};
  person.equippedItemId=item.id;
  return {item,effect:'equipped'};
 }
 if(mode==='reinforce'){
  if(!building)return {error:'Není vybraná stavba'};
  if(item.properties.cohesion<55||item.properties.hardness<40)return {error:'Vzorek nemá dostatečnou pevnost pro vyztužení'};
  const bonus=Math.min(20,Math.floor((item.properties.cohesion+item.properties.hardness)/12));
  building.maxCondition=Math.min(150,(building.maxCondition||100)+bonus);
  building.condition=Math.min(building.maxCondition,(building.condition||100)+bonus);
  person.artifacts=person.artifacts.filter(a=>a.id!==itemId);
  if(person.equippedItemId===itemId)person.equippedItemId=null;
  return {effect:'reinforced',bonus};
 }
 return {error:'Neznámý způsob použití'};
}
export function gatherBonus(person){
 const item=findItem(person,person.equippedItemId);
 if(!item||item.condition<=0||item.properties.hardness<35||item.properties.cohesion<35)return 0;
 item.condition=Math.max(0,item.condition-3);
 if(item.condition===0)person.equippedItemId=null;
 return 1;
}
export function transferItem(from,to,id){
 ensureArtifacts(from);ensureArtifacts(to);
 const item=findItem(from,id);
 if(!item)return {error:'Nemáš daný předmět'};
 if(to.artifacts.length>=30)return {error:'Příjemce má plný inventář'};
 from.artifacts=from.artifacts.filter(a=>a.id!==id);
 if(from.equippedItemId===id)from.equippedItemId=null;
 to.artifacts.push(item);
 return {item};
}
