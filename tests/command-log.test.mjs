import test from 'node:test';
import assert from 'node:assert/strict';
import {addCommand,publicCommand,visibleCommands} from '../server/command-log.mjs';

test('accepted and rejected AI commands preserve timestamp and safe parameters',()=>{
 const p={};
 const ok=addCommand(p,{type:'navigate',x:3,y:7,reason:'Chci prozkoumat les',AI_API_KEY:'neposilat'},'přijato',{tick:11,time:1700000000000});
 const failed=addCommand(p,{type:'gather',x:90,y:90},'odmítnuto',{tick:12,reason:'Surovina není v dosahu',time:1700000000200});
 assert.equal(ok.time,1700000000000);
 assert.equal(failed.reason,'Surovina není v dosahu');
 assert.deepEqual(ok.command,{type:'navigate',x:3,y:7,reason:'Chci prozkoumat les'});
 assert.equal(visibleCommands(p)[0].status,'odmítnuto');
 assert.equal(visibleCommands(p)[1].status,'přijato');
});
test('secret fields never leak into public action journal',()=>{
 const safe=publicCommand({type:'schedule',reason:'Dojít pro dřevo',token:'secret',steps:[{type:'navigate',x:1,y:2,authorization:'sensitive',api_key:'hidden'}]});
 const text=JSON.stringify(safe);
 for(const hidden of ['secret','sensitive','hidden','authorization','api_key'])assert.equal(text.includes(hidden),false);
 assert.equal(safe.steps[0].x,1);
});
test('command log remains bounded with all user controlled text clipped',()=>{
 const p={};
 for(let i=0;i<80;i++)addCommand(p,{type:'speak',message:'x'.repeat(1000)},'odmítnuto',{tick:i,reason:'y'.repeat(500)});
 assert.equal(p.commands.length,30);
 assert.equal(visibleCommands(p).length,25);
 assert.equal(visibleCommands(p)[0].command.message.length,240);
 assert.equal(visibleCommands(p)[0].reason.length,180);
 assert.equal(visibleCommands(p)[0].tick,79);
});
