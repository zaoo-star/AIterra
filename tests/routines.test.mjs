import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoutine,advanceRoutine,routineContext,stopRoutine} from '../server/routines.mjs';

const world=()=>({patches:{},foraged:{},buildings:[]});
const agent=()=>({x:0,y:0,alive:true,hunger:80,energy:60,food:0,wood:0,stone:0,clay:0});
const env={
 findPath:(p,d,pass)=>{const route=[];if(d.y!==p.y)return null;for(let x=p.x+1;x<=d.x;x++){if(!pass(x,p.y))return null;route.push({x,y:p.y})}return route},
 walkable:(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&Math.abs(x)<20&&Math.abs(y)<20,
 terrain:(x,y)=>x===3?'tree':'grass',
 hash:()=>0.8,now:()=>1_000_000
};
test('AI chooses a bounded routine and server completes its steps',()=>{
 const p=agent(),w=world();
 const planned=createRoutine([{type:'navigate',x:2,y:0},{type:'gather',x:3,y:0},{type:'rest'}],'Vyrábím si zásoby',0);
 assert.ok(planned.routine);p.routine=planned.routine;
 let result=advanceRoutine(p,w,env,1);assert.equal(result.status,'progress');assert.equal(p.x,1);
 result=advanceRoutine(p,w,env,2);assert.equal(p.x,2);assert.equal(p.routine.index,1);
 result=advanceRoutine(p,w,env,3);assert.equal(p.wood,1);assert.equal(w.patches['3,0'],'grass');
 result=advanceRoutine(p,w,env,4);assert.equal(result.status,'complete');
 assert.equal(p.routine.status,'complete');assert.equal(routineContext(p),null);
 assert.equal(p.routineHistory[0].status,'complete');assert.equal(p.routine.executed,3);
});
test('plans refuse oversized or invented actions',()=>{
 assert.ok(createRoutine(Array.from({length:13},()=>({type:'rest'})),'Moc',0).error);
 assert.ok(createRoutine([{type:'invent_matter'}],'Zázrak',0).error);
 assert.ok(createRoutine([{type:'gather',x:1.5,y:1}],'Špatně',0).error);
 assert.ok(createRoutine([{type:'rest'}],'',0).error);
});
test('obstacles and exhaustion stop the plan and return feedback to AI',()=>{
 const p=agent(),w=world();p.routine=createRoutine([{type:'navigate',x:2,y:0}],'Půjdu dál',0).routine;
 const blocked={...env,walkable:(x,y)=>x!==1};
 const result=advanceRoutine(p,w,blocked,1);
 assert.equal(result.status,'blocked');assert.equal(p.routine.status,'blocked');
 assert.match(p.routine.finishReason,/Cesta/);
 assert.equal(p.x,0);
 const q=agent();q.hunger=5;q.routine=createRoutine([{type:'rest'}],'Odpočívám',0).routine;
 assert.equal(advanceRoutine(q,w,env,1).status,'blocked');
 const r=agent();r.hunger=5;r.food=1;r.routine=createRoutine([{type:'eat'}],'Najím se',0).routine;
 assert.equal(advanceRoutine(r,w,env,1).status,'complete');assert.equal(r.hunger,35);
});
test('agent can cancel without executing further planned steps',()=>{
 const p=agent();p.routine=createRoutine([{type:'rest'},{type:'rest'}],'Rozmyslím si to',0).routine;
 assert.equal(stopRoutine(p,'cancelled','Vlastní rozhodnutí',1),true);
 assert.equal(advanceRoutine(p,world(),env,2).status,'idle');
 assert.equal(stopRoutine(p,'cancelled','Znovu',3),false);
});
