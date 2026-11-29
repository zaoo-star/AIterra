import test from 'node:test';
import assert from 'node:assert/strict';
import {findPath} from '../server/navigation.mjs';

test('autonomous navigation reaches chosen destination around obstacles',()=>{
 const blocked=new Set(['1,0','1,1','1,-1']);
 const pass=(x,y)=>Math.abs(x)<=10&&Math.abs(y)<=10&&!blocked.has(x+','+y);
 const path=findPath({x:0,y:0},{x:3,y:0},pass);
 assert.ok(path);
 assert.deepEqual(path.at(-1),{x:3,y:0});
 assert.ok(path.length>3);
 let prev={x:0,y:0};
 for(const item of path){assert.equal(Math.abs(prev.x-item.x)+Math.abs(prev.y-item.y),1);assert.equal(pass(item.x,item.y),true);prev=item}
});
test('navigation rejects unreachable and distant goals',()=>{
 const wall=(x,y)=>x===0&&y===0;
 assert.equal(findPath({x:0,y:0},{x:3,y:3},wall),null);
 assert.equal(findPath({x:0,y:0},{x:30,y:0},()=>true),null);
 assert.deepEqual(findPath({x:1,y:2},{x:1,y:2},()=>true),[]);
});
