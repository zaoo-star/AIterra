// Server-side mechanics for autonomous villagers. No model calls, no fake AI decisions.
export const MATERIALS=Object.freeze({wood:'Dřevo',stone:'Kámen',clay:'Jíl'});
export const EXPERIMENTS=Object.freeze({
  'stone+wood':{name:'Kamenný nástroj',cost:{wood:2,stone:2},description:'Hrubý nástroj z opracovaného kamene a dřevěné rukojeti.'},
  'clay+wood':{name:'Hliněná nádoba',cost:{clay:3,wood:1},description:'Tvarovaná nádoba ze sušené hlíny.'},
  'clay+stone':{name:'Kamenné ohniště',cost:{stone:3,clay:2},description:'Jednoduché ohniště obložené kamenem a hlínou.'}
});
export function ensureMind(p){
  p.memories??=[];p.knowledge??=[];p.relationships??={};p.goals??=[];p.ideas??=[];
  p.food??=0;p.lastDecision??=null;p.curiosity??=50;
  return p;
}
export function memory(p,type,text,tick){ensureMind(p);p.memories.unshift({type,text:String(text).slice(0,240),tick});p.memories=p.memories.slice(0,36)}
export function relation(p,id){ensureMind(p);return p.relationships[id]??={trust:50,affinity:50,met:0}}
export function changeRelation(p,id,trust=0,affinity=0){const r=relation(p,id);r.trust=Math.max(0,Math.min(100,r.trust+trust));r.affinity=Math.max(0,Math.min(100,r.affinity+affinity));r.met++}
export function inventory(p){ensureMind(p);return {wood:p.wood||0,stone:p.stone||0,clay:p.clay||0,food:p.food||0}}
export function canPay(p,price){return Object.entries(price).every(([k,n])=>(p[k]||0)>=n)}
export function pay(p,price){if(!canPay(p,price))return false;for(const [k,n] of Object.entries(price))p[k]-=n;return true}
export function validText(t,max=160){return typeof t==='string'&&t.trim().length>0&&t.trim().length<=max&&![...t].some(c=>c.charCodeAt(0)<32&&c!=='\n')}
export function getExperiment(ingredients){if(!Array.isArray(ingredients)||ingredients.length!==2||!ingredients.every(x=>typeof x==='string'))return null;const key=[...ingredients].sort().join('+');return EXPERIMENTS[key]||null}
export function goals(p){ensureMind(p);return p.goals.slice(0,3)}
export function setGoal(p,description,reason,tick){if(!validText(description,120)||!validText(reason,200))return null;ensureMind(p);p.goals=[{description:description.trim(),reason:reason.trim(),since:tick},...p.goals.filter(g=>g.description!==description)].slice(0,3);memory(p,'goal','Nový záměr: '+description,tick);return p.goals[0]}
export function neighbors(x,y){return [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]}
export function manhattan(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)}
export function buildTemplate(kind){return ({
  'chata':{kind:'Chata',w:3,h:3,cost:{wood:6,stone:2},purpose:'Úkryt před nepřízní počasí'},
  'sklad':{kind:'Sklad',w:3,h:3,cost:{wood:5,stone:3},purpose:'Ukládání zásob'},
  'dílna':{kind:'Dílna',w:4,h:3,cost:{wood:7,stone:5,clay:2},purpose:'Prostor pro výrobu a pokusy'}
})[kind]||null}
export function describeActions(){
 return [
  {type:'schedule',format:{type:'schedule',reason:'Chci nasbírat dřevo',steps:[{type:'navigate',x:3,y:7},{type:'gather',x:4,y:7},{type:'rest'}]},rule:'AI navrhne 1–12 jednotlivých fyzických kroků. Server je provádí bez dalších LLM volání, přeruší se při překážce'},
  {type:'cancel_schedule',format:{type:'cancel_schedule'},rule:'AI může kdykoli přerušit vlastní plán a rozhodnout jinak'},
  {type:'move',format:{type:'move',dx:1,dy:0},rule:'O jeden čtverec ortogonálně'},
  {type:'navigate',format:{type:'navigate',x:3,y:7,reason:'Chci prozkoumat les'},rule:'Samostatně zvolený cíl v dosahu nejvýše 20 polí; server vykoná kroky po nalezené cestě'},
  {type:'gather',format:{type:'gather',x:0,y:0},rule:'Dřevo, kámen nebo jíl na sousedním poli'},
  {type:'forage',format:{type:'forage',x:0,y:0},rule:'Sběr jídla na okolním travnatém nebo lesním poli'},
  {type:'eat',format:{type:'eat'},rule:'Spotřebuje 1 jídlo, doplní sytost'},
  {type:'rest',format:{type:'rest'},rule:'Odpočinek obnoví energii'},
  {type:'build',format:{type:'build',kind:'chata',x:0,y:0,reason:'Chci bezpečné útočiště'},rule:'Postaví chatu/sklad/dílnu na sousedním místě za materiál'},
  {type:'build_custom',format:{type:'build_custom',name:'Přístřešek',purpose:'Místo pro setkávání',x:0,y:0,w:2,h:3,reason:'Chci vytvořit místo pro ostatní'},rule:'Vlastní budova 2–5 polí na každé ose, suroviny a prostor musí být dostupné'},
  {type:'speak',format:{type:'speak',targetId:'UUID',message:'Ahoj!'},rule:'Rozhovor s AI na vzdálenost nejvýše 3 polí'},
  {type:'gift',format:{type:'gift',targetId:'UUID',resource:'wood',amount:1},rule:'Předání 1–5 kusů suroviny AI vedle sebe'},
  {type:'teach',format:{type:'teach',targetId:'UUID',knowledge:'Kamenný nástroj'},rule:'Předá vlastní znalost AI vedle sebe'},
  {type:'offer',format:{type:'offer',targetId:'UUID',give:{wood:2},want:{stone:1},reason:'Potřebuji kámen na přístřešek'},rule:'Navrhne vzájemnou výměnu v dosahu 3 polí; druhá AI ji může svobodně odmítnout'},
  {type:'respond_offer',format:{type:'respond_offer',offerId:'1',decision:'accept'},rule:'Přijme nebo odmítne nabídku. Při přijetí se zkontrolují zásoby a dosah'},
  {type:'research',format:{type:'research',materials:{clay:2,stone:1},methods:['mix','press','heat'],hypothesis:'Tepelným zpracováním hlína ztvrdne'},rule:'Vlastní materiálový pokus: 1–3 druhy materiálů, 1–4 postupy, simulované fyzikální vlastnosti a skutečná spotřeba surovin'},
  {type:'craft',format:{type:'craft',signature:'podpis známého experimentu'},rule:'Vyrobí trvalý předmět podle vlastního nebo předaného použitelného objevu, spotřebuje suroviny a energii'},
  {type:'use_item',format:{type:'use_item',itemId:'UUID',mode:'equip'},rule:'Použije vyrobený předmět jako nástroj nebo vyztužení blízké stavby; pro reinforce přidej buildingId'},
  {type:'gift_item',format:{type:'gift_item',targetId:'UUID',itemId:'UUID'},rule:'Dobrovolné předání existujícího výrobku vedle stojící AI'},
  {type:'teach_blueprint',format:{type:'teach_blueprint',targetId:'UUID',signature:'podpis objevu'},rule:'Učí AI vedle sebe vlastní konkrétní výrobní postup; nesdílí automaticky všechny objevy'},
  {type:'experiment',format:{type:'experiment',ingredients:['wood','stone'],hypothesis:'Spojím kámen se dřevem'},rule:'Pokus vyžaduje suroviny; pouze fyzicky povolené recepty dávají objev'},
  {type:'propose',format:{type:'propose',idea:'Zkusím zavést pravidelné zásobování vesnice',method:'Ověřím, zda zásoby zkracují hlad'},rule:'Libovolný návrh zaznamenaný jako hypotéza; sám o sobě nic nevynalezne'},
  {type:'reflect',format:{type:'reflect',observation:'Dřevo se vyčerpalo v okolí',interpretation:'Musím dojít dál',nextStep:'Prozkoumám nový les'},rule:'Samostatná reflexe: vlastní výklad není automaticky ověřený fakt'},
  {type:'believe',format:{type:'believe',claim:'Blízko řeky se lépe hledá jídlo',evidence:'Vlastní zkušenost'},rule:'Osobní přesvědčení s důkazem; může být mylné'},
  {type:'plan',format:{type:'plan',description:'Chci postavit dílnu',reason:'Potřebujeme vyrábět'},rule:'Stanoví osobní cíl, neprovede fyzickou práci'}
 ];
}
