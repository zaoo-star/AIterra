import test from 'node:test';
import assert from 'node:assert/strict';
import {simulateResearch} from '../server/material-lab.mjs';
import {ensureArtifacts,learnBlueprint,blueprint,craft,useItem,gatherBonus,transferItem} from '../server/artifacts.mjs';

const exp=()=>simulateResearch({materials:{clay:2,stone:1},methods:['mix','press','heat'],hypothesis:'Zpevním hmotu'},{clay:10,stone:10,wood:10,energy:100});
test('Experiment gives own blueprint, not a free object or global recipe',()=>{
 const ada={id:'ada',clay:6,stone:4,wood:2,energy:60},borek={id:'borek',clay:6,stone:4,wood:2,energy:60};
 ensureArtifacts(ada);ensureArtifacts(borek);
 const outcome=exp();
 assert.equal(learnBlueprint(ada,outcome),true);
 assert.equal(learnBlueprint(ada,outcome),false);
 assert.equal(ada.artifacts.length,0);
 assert.equal(blueprint(borek,outcome.signature),null);
 assert.ok(craft(borek,outcome.signature,simulateResearch,{makeId:()=> 'no'}).error);
 const created=craft(ada,outcome.signature,simulateResearch,{makeId:()=> 'product-1',tick:5});
 assert.equal(created.item.id,'product-1');
 assert.equal(ada.artifacts.length,1);
 assert.equal(ada.clay,4);assert.equal(ada.stone,3);
 assert.equal(ada.energy,52);
 assert.ok(craft(ada,'unknown',simulateResearch,{makeId:()=> 'fake'}).error);
});
test('Tools have measurable effect and degrade under use',()=>{
 const p={wood:1,stone:1,clay:1,energy:30,artifacts:[{id:'tool',name:'Materiál',condition:6,properties:{hardness:75,cohesion:70}}]};
 assert.equal(useItem(p,'tool','equip').effect,'equipped');
 assert.equal(gatherBonus(p),1);
 assert.equal(p.artifacts[0].condition,3);
 assert.equal(gatherBonus(p),1);
 assert.equal(p.artifacts[0].condition,0);
 assert.equal(gatherBonus(p),0);
 assert.equal(p.equippedItemId,null);
});
test('Reinforcement consumes item without duplication and increases building resilience',()=>{
 const p={artifacts:[{id:'slab',name:'Pevný vzorek',condition:100,properties:{hardness:85,cohesion:85}}]};
 const building={condition:85};
 const result=useItem(p,'slab','reinforce',building);
 assert.equal(result.effect,'reinforced');
 assert.equal(p.artifacts.length,0);
 assert.ok(building.maxCondition>100);
 assert.ok(building.condition>85);
 assert.ok(useItem(p,'slab','reinforce',building).error);
});
test('Trading and teaching never copy the same physical object',()=>{
 const a={artifacts:[{id:'a',condition:100,properties:{hardness:60,cohesion:60}}]};
 const b={artifacts:[]};
 assert.equal(transferItem(a,b,'a').item.id,'a');
 assert.equal(a.artifacts.length,0);assert.equal(b.artifacts.length,1);
 assert.ok(transferItem(a,b,'a').error);
 const outcome=exp();const x={},y={};
 assert.equal(learnBlueprint(x,outcome),true);
 assert.equal(learnBlueprint(y,outcome),true);
 assert.equal(learnBlueprint(y,outcome),false);
});
test('Cannot craft without energy, materials, or capacity',()=>{
 const p={clay:6,stone:3,wood:0,energy:0,artifacts:[]};
 const outcome=exp();learnBlueprint(p,outcome);
 assert.ok(craft(p,outcome.signature,simulateResearch,{makeId:()=> 'x'}).error);
 assert.equal(p.clay,6);assert.equal(p.artifacts.length,0);
 p.energy=50;p.artifacts=Array.from({length:30},(_,i)=>({id:String(i)}));
 assert.ok(craft(p,outcome.signature,simulateResearch,{makeId:()=> 'x'}).error);
});
