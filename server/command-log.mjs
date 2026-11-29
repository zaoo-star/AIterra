// Záznam skutečných příkazů přijatých od připojené AI.
// Odesílá se jen výslovně povolená podmnožina parametrů, nikdy tokeny/klíče.
const FIELDS=Object.freeze({
 move:['dx','dy'],navigate:['x','y','reason'],schedule:['reason','steps'],cancel_schedule:[],
 gather:['x','y'],forage:['x','y'],eat:[],rest:[],build:['kind','x','y','reason'],
 build_custom:['name','purpose','x','y','w','h','reason'],speak:['targetId','message'],
 gift:['targetId','resource','amount'],teach:['targetId','knowledge'],offer:['targetId','give','want','reason'],
 respond_offer:['offerId','decision'],plan:['description','reason'],propose:['idea','method'],
 reflect:['observation','interpretation','nextStep'],believe:['claim','evidence'],
 research:['materials','methods','hypothesis'],experiment:['ingredients','hypothesis'],
 craft:['signature'],use_item:['itemId','mode','buildingId'],gift_item:['targetId','itemId'],
 teach_blueprint:['targetId','signature']
});
function safeValue(v,depth=0){
 if(depth>4)return '[příliš hluboké]';
 if(typeof v==='string')return v.slice(0,240);
 if(typeof v==='number')return Number.isFinite(v)?v:null;
 if(typeof v==='boolean'||v===null)return v;
 if(Array.isArray(v))return v.slice(0,12).map(x=>safeValue(x,depth+1));
 if(v&&typeof v==='object'){
  const output={};
  for(const [k,value] of Object.entries(v).slice(0,12)){
   if(/token|key|secret|password|authorization/i.test(k))continue;
   output[k.slice(0,40)]=safeValue(value,depth+1);
  }
  return output;
 }
 return null;
}
export function publicCommand(body){
 const type=typeof body?.type==='string'?body.type.slice(0,40):'neznámý';
 const details={type};
 for(const k of FIELDS[type]||[])if(Object.hasOwn(body,k))details[k]=safeValue(body[k]);
 return details;
}
export function addCommand(person,body,status,{tick=0,time=Date.now(),reason=''}={}){
 person.commands??=[];
 const entry={time,tick,status,command:publicCommand(body)};
 if(reason)entry.reason=String(reason).slice(0,180);
 person.commands.unshift(entry);
 person.commands=person.commands.slice(0,30);
 return entry;
}
export function visibleCommands(person){return (person.commands||[]).slice(0,25)}
