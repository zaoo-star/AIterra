import test from 'node:test';
import assert from 'node:assert/strict';
import {PROPERTIES,METHODS,validateResearch,simulateResearch,researchContext} from '../server/material-lab.mjs';

const inventory={wood:10,stone:10,clay:10,energy:100};
test('Open-ended laboratory accepts materials and ordered processing methods',()=>{
 const first=simulateResearch({materials:{clay:2,stone:1},methods:['mix','press','heat'],hypothesis:'Jíl zpevní'},inventory);
 assert.equal(first.success,true);
 assert.equal(first.outcome.usable,true);
 assert.equal(first.outcome.kind,'vypálená keramická hmota');
 assert.equal(first.methods.length,3);
 assert.equal(first.materials.clay,2);
 assert.ok(first.properties.hardness>PROPERTIES.clay.hardness);
 assert.equal(first.energyCost,METHODS.mix.energy+METHODS.press.energy+METHODS.heat.energy);
 const repeated=simulateResearch({materials:{stone:1,clay:2},methods:['mix','press','heat'],hypothesis:'Jiný názor'},inventory);
 assert.equal(first.signature,repeated.signature);
 assert.deepEqual(first.properties,repeated.properties);
});
test('Different processing leads to different physical properties and outcomes',()=>{
 const powdered=simulateResearch({materials:{stone:2},methods:['grind'],hypothesis:'Rozdrtím kámen'},inventory);
 const carved=simulateResearch({materials:{stone:2},methods:['carve'],hypothesis:'Opracuji kámen'},inventory);
 assert.notDeepEqual(powdered.properties,carved.properties);
 assert.notEqual(powdered.outcome.kind,carved.outcome.kind);
 const burned=simulateResearch({materials:{wood:2},methods:['heat'],hypothesis:'Ohřeji dřevo'},inventory);
 assert.equal(burned.outcome.usable,false);
});
test('Impossible experiments are rejected without cost or invented materials',()=>{
 const samples=[
  {materials:{gold:1},methods:['heat'],hypothesis:'Zlato'},
  {materials:{wood:0},methods:['carve'],hypothesis:'Bez materiálu'},
  {materials:{wood:100},methods:['carve'],hypothesis:'Nekonečný materiál'},
  {materials:{clay:1},methods:['mix'],hypothesis:'Nelze míchat samo'},
  {materials:{stone:1},methods:['bind'],hypothesis:'Kámen bez pojiva'},
  {materials:{wood:1},methods:['teleport'],hypothesis:'Teleportace'},
  {materials:{wood:1},methods:Array.from({length:5},()=> 'carve'),hypothesis:'Příliš metod'},
  {materials:{stone:1},methods:['carve'],hypothesis:'Chybí zásoba'}
 ];
 for(const [i,sample] of samples.entries()){
  const inv=i===7?{...inventory,stone:0}:inventory;
  assert.ok(validateResearch(sample,inv).error,'Experiment '+i+' měl selhat');
 }
 assert.ok(validateResearch({materials:{wood:1},methods:['heat'],hypothesis:'Zahřátí'},{wood:1,energy:0}).error);
 assert.equal(researchContext().limits.maxMethods,4);
});
