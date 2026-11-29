// AIterra — fyzikálně inspirovaná laboratoř. Vlastnosti jsou herní aproximace,
// ne vědecký simulátor. Výsledek vypočítá server, nikoli jazykový model.
export const PROPERTIES=Object.freeze({
 wood:Object.freeze({label:'dřevo',hardness:25,cohesion:55,porosity:45,combustibility:90,plasticity:10,heatResistance:20}),
 stone:Object.freeze({label:'kámen',hardness:85,cohesion:80,porosity:8,combustibility:0,plasticity:2,heatResistance:95}),
 clay:Object.freeze({label:'jíl',hardness:12,cohesion:35,porosity:40,combustibility:0,plasticity:90,heatResistance:75})
});
export const METHODS=Object.freeze({
 carve:Object.freeze({name:'opracovat',energy:2}),
 grind:Object.freeze({name:'rozemlít',energy:3}),
 mix:Object.freeze({name:'promíchat',energy:1}),
 press:Object.freeze({name:'stlačit',energy:2}),
 dry:Object.freeze({name:'vysušit',energy:2}),
 heat:Object.freeze({name:'zahřát',energy:5}),
 bind:Object.freeze({name:'svázat',energy:2})
});
const round=v=>Math.max(0,Math.min(100,Math.round(v)));
const clampText=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max;
export function validateResearch(input,inventory={}){
 if(!input||typeof input!=='object'||Array.isArray(input))return {error:'Chybí popis experimentu'};
 if(!clampText(input.hypothesis,240))return {error:'Hypotéza musí obsahovat 1–240 znaků'};
 const materials=input.materials;
 if(!materials||typeof materials!=='object'||Array.isArray(materials))return {error:'Materiály musí být objekt'};
 const entries=Object.entries(materials);
 if(!entries.length||entries.length>3||entries.some(([k,v])=>!Object.hasOwn(PROPERTIES,k)||!Number.isInteger(v)||v<1||v>5))return {error:'Neplatné materiály (1–5 kusů od každého)'};
 const methods=input.methods;
 if(!Array.isArray(methods)||!methods.length||methods.length>4||methods.some(m=>typeof m!=='string'||!Object.hasOwn(METHODS,m)))return {error:'Vyber 1–4 existující pracovní postupy'};
 if(methods.includes('bind')&&materials.wood===undefined)return {error:'Svazování vyžaduje dřevo'};
 if(methods.includes('mix')&&entries.length<2)return {error:'Míchání vyžaduje různé materiály'};
 if(methods.includes('heat')&&!Object.hasOwn(inventory,'energy'))return {error:'Chybí stav energie'};
 const energyCost=methods.reduce((n,m)=>n+METHODS[m].energy,0);
 if(!Number.isFinite(inventory.energy)||inventory.energy<energyCost)return {error:'Nedostatek energie'};
 if(entries.some(([k,v])=>!Number.isFinite(inventory[k])||inventory[k]<v))return {error:'Nemáš dostatek vybraných surovin'};
 return {materials:Object.fromEntries(entries),methods:[...methods],hypothesis:input.hypothesis.trim(),energyCost};
}
function classify(p,methods,materials){
 const all=Object.keys(materials);
 if(p.combustibility>=75&&methods.includes('heat'))return {kind:'spálený vzorek',effect:'Vzorek se při ohřevu spálil; nezískal použitelnou strukturu.',usable:false};
 if(methods.includes('heat')&&materials.clay&&p.hardness>=45&&p.cohesion>=60)return {kind:'vypálená keramická hmota',effect:'Materiál se zpevnil teplem a drží tvar.',usable:true};
 if(methods.includes('bind')&&all.length>1&&p.cohesion>=65)return {kind:'spojený kompozit',effect:'Spojení různých materiálů drží pohromadě.',usable:true};
 if(methods.includes('dry')&&materials.clay&&p.cohesion>=50)return {kind:'vysušený hliněný tvar',effect:'Po vysušení získal vzorek větší soudržnost.',usable:true};
 if(methods.includes('press')&&p.cohesion>=63)return {kind:'stlačený materiál',effect:'Stlačením vznikla soudržnější forma.',usable:true};
 if(methods.includes('grind')&&p.cohesion<=40)return {kind:'sypký prášek',effect:'Materiál se rozpadl na drobné částice.',usable:false};
 if(methods.includes('carve')&&p.hardness>30)return {kind:'opracovaný kus',effect:'Podařilo se změnit tvar pevného materiálu.',usable:true};
 return {kind:'nestabilní vzorek',effect:'Vzorek nemá prokázanou novou užitečnou vlastnost.',usable:false};
}
export function simulateResearch(input,inventory){
 const valid=validateResearch(input,inventory);
 if(valid.error)return valid;
 const {materials,methods,hypothesis,energyCost}=valid;
 const sum=Object.values(materials).reduce((a,b)=>a+b,0);
 const value=prop=>Object.entries(materials).reduce((a,[k,n])=>a+PROPERTIES[k][prop]*n,0)/sum;
 const props={hardness:value('hardness'),cohesion:value('cohesion'),porosity:value('porosity'),combustibility:value('combustibility'),plasticity:value('plasticity'),heatResistance:value('heatResistance')};
 const observations=[];
 for(const method of methods){
  switch(method){
   case 'carve':props.hardness-=4;props.cohesion-=6;observations.push('Změna tvaru odstraněním části povrchu.');break;
   case 'grind':props.hardness-=16;props.cohesion-=35;props.porosity+=13;observations.push('Rozmělnění narušilo soudržnost.');break;
   case 'mix':props.cohesion+=5;props.porosity+=3;observations.push('Složky se propojily v jednu směs.');break;
   case 'press':props.cohesion+=22;props.porosity-=17;props.hardness+=8;observations.push('Tlak snížil pórovitost.');break;
   case 'dry':props.cohesion+=18;props.plasticity-=32;props.hardness+=16;observations.push('Odstranění vlhkosti změnilo tvárnost.');break;
   case 'heat':
    if(props.combustibility>=65){props.cohesion-=65;props.hardness-=30;observations.push('Hořlavé složky se tepelně rozložily.')}
    else if(materials.clay){props.hardness+=35;props.cohesion+=24;props.plasticity-=45;observations.push('Jíl teplem zpevnil svoji strukturu.')}
    else {props.hardness+=2;observations.push('Ohřev přinesl jen malou změnu.')}
    break;
   case 'bind':props.cohesion+=28;props.porosity-=4;observations.push('Svazování zvýšilo mechanickou soudržnost.');break;
  }
  for(const key of Object.keys(props))props[key]=round(props[key]);
 }
 const outcome=classify(props,methods,materials);
 const key=JSON.stringify({materials:Object.entries(materials).sort(([a],[b])=>a.localeCompare(b)),methods});
 return {success:true,energyCost,materials,methods,hypothesis,properties:props,observations,outcome,signature:key};
}
export function researchContext(){
 return {materials:PROPERTIES,methods:METHODS,limits:{maxMaterialTypes:3,maxQuantity:5,maxMethods:4},description:'Herní aproximace mechaniky a tepla; výsledek vzniká na serveru podle postupů a vlastností, ne z textu hypotézy.'};
}
