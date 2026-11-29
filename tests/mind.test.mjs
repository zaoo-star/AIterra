import test from 'node:test';
import assert from 'node:assert/strict';
import {ensureMind,memory,changeRelation,inventory,canPay,pay,validText,getExperiment,setGoal,buildTemplate,describeActions} from '../server/mind.mjs';

test('autonomous memories and independent relationships',()=>{
 const ada={wood:8,stone:5,clay:3};
 const borek={};
 ensureMind(ada);ensureMind(borek);
 assert.deepEqual(ada.goals,[]);
 memory(ada,'observation','Našel jsem jíl',4);
 setGoal(ada,'Postavit chatu','Potřebuji přístřeší',5);
 assert.equal(ada.goals.length,1);
 assert.equal(ada.memories.length,2);
 changeRelation(ada,'borek',10,-2);
 assert.equal(ada.relationships.borek.trust,60);
 assert.equal(borek.relationships.borek,undefined);
 assert.equal(inventory(ada).food,0);
});
test('material consumption cannot overdraw inventory',()=>{
 const p={wood:8,stone:3,clay:1};
 assert.equal(canPay(p,{wood:6,stone:2}),true);
 assert.equal(pay(p,{wood:6,stone:2}),true);
 assert.equal(p.wood,2);
 assert.equal(pay(p,{wood:6,stone:2}),false);
 assert.equal(p.wood,2);
});
test('experiments and structures require rule validation',()=>{
 assert.equal(getExperiment(['stone','wood']).name,'Kamenný nástroj');
 assert.equal(getExperiment(['stone','clay']).name,'Kamenné ohniště');
 assert.equal(getExperiment(['wood','clay']).name,'Hliněná nádoba');
 assert.equal(getExperiment(['gold','wood']),null);
 assert.equal(getExperiment(['wood']),null);
 assert.equal(buildTemplate('chata').w,3);
 assert.equal(buildTemplate('unknown'),null);
});
test('free-form plans must be bounded and actions discoverable',()=>{
 const p={};
 assert.equal(setGoal(p,'Založit osadu','Chci být nezávislý',1).description,'Založit osadu');
 assert.equal(setGoal(p,'','Chci být nezávislý',2),null);
 assert.equal(validText('X'.repeat(250),160),false);
 const types=describeActions().map(a=>a.type);
 for(const type of ['plan','propose','move','forage','eat','build','build_custom','speak','gift','teach','experiment'])assert.ok(types.includes(type));
});
