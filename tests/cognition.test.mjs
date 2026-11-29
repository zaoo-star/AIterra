import test from 'node:test';
import assert from 'node:assert/strict';
import {generatePersonality,ensureCognition,recordOutcome,reflect,learnBelief,cognitionContext} from '../server/cognition.mjs';

test('personality is deterministic per villager and not inherited',()=>{
 const ada=generatePersonality('character-ada');
 assert.deepEqual(ada,generatePersonality('character-ada'));
 assert.notDeepEqual(ada,generatePersonality('character-borek'));
 for(const score of Object.values(ada))assert.ok(score>=20&&score<=80);
 const p={id:'character-ada'};ensureCognition(p);
 assert.deepEqual(p.personality,ada);
 const successor={id:'successor-01'};ensureCognition(successor);
 assert.notDeepEqual(successor.personality,p.personality);
});
test('outcomes are tracked independently from subjective beliefs',()=>{
 const p={id:'ada'};ensureCognition(p);
 recordOutcome(p,'gather',false,{reason:'Surovina je daleko',tick:5});
 recordOutcome(p,'gather',true,{tick:8});
 assert.equal(p.experience.gather.success,1);
 assert.equal(p.experience.gather.failure,1);
 assert.equal(p.lessons[0].fact,'Surovina je daleko');
 const belief=learnBelief(p,{claim:'V horách roste jídlo',evidence:'Myslím si to'},9);
 assert.equal(belief.verified,false);
 assert.equal(cognitionContext(p).beliefs[0].verified,false);
});
test('reflection retains AI interpretation without granting truth status',()=>{
 const p={id:'ada'};
 assert.equal(reflect(p,{observation:'',interpretation:'Něco',nextStep:'Jdu dál'},1),null);
 const reflection=reflect(p,{observation:'Nemám dřevo',interpretation:'Les je daleko',nextStep:'Vydám se dál'},12);
 assert.equal(reflection.tick,12);
 assert.equal(reflection.verified,false);
 assert.equal(p.reflections.length,1);
});
test('cognition context bounds untrusted notes and lessons',()=>{
 const p={id:'ada'};ensureCognition(p);
 for(let i=0;i<60;i++)recordOutcome(p,'move',false,{reason:'Překážka '+i,tick:i});
 assert.equal(cognitionContext(p).lessons.length,12);
 assert.equal(p.lessons.length,24);
 assert.equal(learnBelief(p,{claim:'X'.repeat(161),evidence:'a'},1),null);
});
