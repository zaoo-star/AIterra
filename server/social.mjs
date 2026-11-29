// Dohody mezi autonomními agenty. Obě strany musí dát výslovný souhlas.
const ALLOWED=new Set(['wood','stone','clay','food']);
export function validBundle(bundle){
 if(!bundle||typeof bundle!=='object'||Array.isArray(bundle))return false;
 const entries=Object.entries(bundle);
 return entries.length>0&&entries.length<=4&&entries.every(([key,value])=>ALLOWED.has(key)&&Number.isSafeInteger(value)&&value>=0&&value<=10)&&entries.some(([,v])=>v>0);
}
export function normalizeBundle(bundle){return Object.fromEntries(Object.entries(bundle).filter(([,n])=>n>0))}
export function enough(p,bundle){return Object.entries(bundle).every(([key,count])=>(p[key]||0)>=count)}
export function negotiate(world,actor,other,{give,want,reason},tick){
 if(!validBundle(give)||!validBundle(want)||typeof reason!=='string'||!reason.trim()||reason.length>180)return {error:'Neplatná nabídka nebo zdůvodnění'};
 world.offers??=[];
 if(world.offers.filter(o=>o.status==='pending'&&o.from===actor.id).length>=3)return {error:'Máš příliš mnoho otevřených nabídek'};
 if(!enough(actor,give))return {error:'Nemáš suroviny, které nabízíš'};
 const id=String(world.nextOfferId=(world.nextOfferId||0)+1);
 const offer={id,from:actor.id,to:other.id,give:normalizeBundle(give),want:normalizeBundle(want),reason:reason.trim(),status:'pending',createdAtTick:tick,expiresAtTick:tick+300};
 world.offers.push(offer);world.offers=world.offers.slice(-200);
 return {offer};
}
export function resolveOffer(world,actor,offerId,decision,people,tick){
 const offer=(world.offers||[]).find(o=>o.id===offerId&&o.status==='pending');
 if(!offer||offer.to!==actor.id)return {error:'Tato nabídka ti nepatří nebo už neplatí'};
 if(tick>offer.expiresAtTick){offer.status='expired';return {error:'Platnost nabídky vypršela'};}
 if(!['accept','decline'].includes(decision))return {error:'Neplatná odpověď'};
 if(decision==='decline'){offer.status='declined';return {offer,accepted:false}}
 const sender=people[offer.from];
 if(!sender||!sender.alive)return {error:'Nabízející už nežije'};
 if(Math.abs(sender.x-actor.x)+Math.abs(sender.y-actor.y)>3)return {error:'Musíte být blízko sebe'};
 if(!enough(sender,offer.give)||!enough(actor,offer.want))return {error:'Na obchod chybí suroviny'};
 for(const [key,n] of Object.entries(offer.give)){sender[key]-=n;actor[key]=(actor[key]||0)+n}
 for(const [key,n] of Object.entries(offer.want)){actor[key]-=n;sender[key]=(sender[key]||0)+n}
 offer.status='accepted';offer.completedAtTick=tick;
 return {offer,accepted:true,sender};
}
export function pendingFor(world,personId,tick){return (world.offers||[]).filter(o=>o.status==='pending'&&o.to===personId&&o.expiresAtTick>=tick).slice(-8)}
export function expireOffers(world,tick){let count=0;for(const o of world.offers||[])if(o.status==='pending'&&o.expiresAtTick<tick){o.status='expired';count++}return count}
