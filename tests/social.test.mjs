import test from 'node:test';
import assert from 'node:assert/strict';
import {negotiate,resolveOffer,pendingFor,expireOffers} from '../server/social.mjs';
function setup(){const a={id:'ada',name:'Ada',alive:true,x:0,y:0,wood:4,stone:0,food:0};const b={id:'borek',name:'Borek',alive:true,x:1,y:0,wood:0,stone:3,food:0};return {world:{offers:[]},a,b,people:{ada:a,borek:b}}}
test('offer cannot force transaction before consent',()=>{
 const {world,a,b,people}=setup();
 const offer=negotiate(world,a,b,{give:{wood:2},want:{stone:1},reason:'Potřebuji kámen'},2).offer;
 assert.equal(offer.status,'pending');
 assert.equal(a.wood,4);assert.equal(b.stone,3);
 assert.deepEqual(pendingFor(world,b.id,2).map(o=>o.id),[offer.id]);
 const r=resolveOffer(world,b,offer.id,'accept',people,3);
 assert.equal(r.accepted,true);
 assert.equal(a.wood,2);assert.equal(a.stone,1);
 assert.equal(b.wood,2);assert.equal(b.stone,2);
 assert.equal(resolveOffer(world,b,offer.id,'accept',people,4).error!==undefined,true);
});
test('refusal, distance and insufficient materials prevent trades',()=>{
 const {world,a,b,people}=setup();
 const first=negotiate(world,a,b,{give:{wood:2},want:{stone:1},reason:'Výměna'},1).offer;
 b.x=20;assert.match(resolveOffer(world,b,first.id,'accept',people,2).error,/blízko/);
 b.x=1;assert.equal(resolveOffer(world,b,first.id,'decline',people,2).accepted,false);
 assert.equal(a.wood,4);
 const second=negotiate(world,a,b,{give:{wood:2},want:{stone:3},reason:'Výměna'},2).offer;
 b.stone=1;assert.match(resolveOffer(world,b,second.id,'accept',people,3).error,/suroviny/);
 assert.equal(a.wood,4);
});
test('offers are bounded, expire and cannot be accepted by strangers',()=>{
 const {world,a,b,people}=setup();
 assert.equal(negotiate(world,a,b,{give:{wood:-1},want:{stone:1},reason:'Chyba'},1).offer,undefined);
 const offer=negotiate(world,a,b,{give:{wood:1},want:{stone:1},reason:'Směna'},1).offer;
 assert.equal(resolveOffer(world,a,offer.id,'accept',people,2).error!==undefined,true);
 assert.equal(expireOffers(world,302),1);
 assert.equal(offer.status,'expired');
});
