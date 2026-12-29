import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createQuizStore,QUIZ_STORAGE_KEY} from '../../docs/assets/javascripts/labs/quiz-state.mjs';
import {questions} from '../../docs/assets/javascripts/labs/quiz-bank.mjs';
const fixture = fs.readFileSync(new URL('../fixtures/quiz-v2.json',import.meta.url),'utf8');
const data = new Map([[QUIZ_STORAGE_KEY,fixture]]);
const storage = {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
let seed = 42;
const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const create = (bank=questions) => createQuizStore(bank,storage,()=>1793937600000,{random});
let store = create();
assert.match(store.notice,/迁移/);
assert.equal(store.stats('os').attempted,12);
assert.equal(store.stats('os').correct,11);
assert.equal(store.stats('os').missed,1);
assert.equal(store.stats('mm').attempted,1);
assert.equal(store.session('os').index,12);
assert.equal(store.session('mm').answered,1);
assert.equal(store.stats('os').last.total,12);
const migrated = data.get(QUIZ_STORAGE_KEY);
const unknown = JSON.stringify({version:99,bank:'unknown',important:'retain'});
data.set(QUIZ_STORAGE_KEY,unknown);
const fresh=create(); fresh.session('os');
assert.equal(data.get(QUIZ_STORAGE_KEY+':unrecognized'),unknown);
const denied=createQuizStore(questions,{getItem:()=>unknown,setItem(){throw Error('denied');},removeItem(){} });
denied.session('os');
assert.equal(denied.available,false);
assert.match(denied.notice,/不覆盖/);
data.set(QUIZ_STORAGE_KEY,migrated);
store = create();
assert.equal(store.stats('os').attempted,12);
assert.equal(store.session('mm').answered,1);
store.start('os','all',{chapter:2,count:10,shuffle:true});
let session = store.session('os');
assert.equal(session.queue.length,2,'A short chapter round reports its actual available count');
assert(session.queue.every(q=>q.chapter===2));
const order = session.ids, options = session.orders;
store = create();
assert.deepEqual(store.session('os').ids,order);
assert.deepEqual(store.session('os').orders,options,'Reload preserves option positions');
store.start('all','all',{count:10,shuffle:true});
assert.equal(store.session().queue.length,10);
assert.notDeepEqual(store.session().ids,questions.slice(0,10).map(q=>String(q.id)));
for (const q of questions) {
  assert.equal(q.options.length,4);
  assert.equal(new Set(q.optionIds).size,q.options.length);
  assert.equal(q.optionIds.length,q.options.length);
}
// Reordering canonical data must retain the meaning of a saved answer.
data.set(QUIZ_STORAGE_KEY,migrated);
const reordered = questions.map(q=>{
  const indices=q.options.map((_,i)=>i).reverse();
  return {...q,options:indices.map(i=>q.options[i]),optionIds:indices.map(i=>q.optionIds[i]),answer:indices.indexOf(q.answer)};
});
store = create(reordered);
assert.equal(store.stats('os').attempted,12);
assert.equal(store.stats('os').missed,1);
assert.equal(store.session('mm').answered,1);
// A substantive revision resets only the changed question, retaining old history.
data.set(QUIZ_STORAGE_KEY,migrated);
store = create(questions.map(q=>q.id===1?{...q,revision:2}:q));
assert.equal(store.stats('os').attempted,11);
assert.equal(store.stats('os').last.total,12);
assert.equal(store.stats('mm').attempted,1);
data.clear(); store = create();
const displayed = Array(questions[0].options.length).fill(0);
for(let trial=0;trial<100;trial++){
  store.start('all');
  const round=store.session();
  for(const q of round.queue) displayed[round.orders[q.id].indexOf(q.answer)]++;
}
assert(Math.max(...displayed)-Math.min(...displayed)<=100,'Actual displayed correct positions are balanced');
const fixedA = store.session().queue.filter(q=>store.session().orders[q.id][0]===q.answer).length;
assert(fixedA<questions.length/2,'Always choosing displayed A cannot exploit the canonical bias');
fs.mkdirSync('artifacts/p1-p2',{recursive:true});
fs.writeFileSync('artifacts/p1-p2/quiz-distribution.json',JSON.stringify({trials:100,displayed,questions:questions.length},null,2));
// Question 53's rewording isolates old answers while unmodified records and mixed rounds stay.
const q53=questions.find(q=>String(q.id)==='53');
assert.deepEqual(q53.optionIds,['53:0','53:1','53:2','53:3'],'Permanent option identities');
assert.deepEqual([q53.revision,'legacyRevision' in q53,q53.optionIds[q53.answer]],[2,false,'53:0']);
const before53=questions.map(q=>String(q.id)==='53'?{...q,revision:1,legacyRevision:1}:q);
// Published v2 fixture: answered 43..53, old 53 correct, neighbour 54 wrong, 52 seen twice.
const v2=JSON.parse(fixture), ids=Array.from({length:18},(_,i)=>String(43+i));
v2.sessions.mm={ids,index:11,answers:Object.fromEntries(ids.slice(0,11).map(id=>[id,id==='43'?1:0])),mode:'all'};
Object.assign(v2.records,{'52':{lastAnswer:0,attempts:2,correctCount:2,updatedAt:12},'53':{lastAnswer:0,attempts:2,correctCount:2,updatedAt:13},'54':{lastAnswer:2,attempts:1,correctCount:0,updatedAt:14}});
data.set(QUIZ_STORAGE_KEY,JSON.stringify(v2));
store=create();
assert.deepEqual(store.stats('mm'),{attempted:4,correct:2,missed:2,last:null},'Old 53 attempts/correct excluded');
const v2Mm=store.session('mm'), v2After=JSON.parse(data.get(QUIZ_STORAGE_KEY));
assert.deepEqual([v2Mm.ids,v2Mm.index,v2Mm.answered,v2Mm.answers['53']],[ids.filter(id=>id!=='53'),10,10,undefined],'v2 round drops 53, keeps order, answers and position');
assert.deepEqual(v2Mm.answers,Object.fromEntries(ids.slice(0,10).map(id=>[id,id==='43'?1:0])),'Remaining v2 answers kept');
assert.deepEqual([v2After.records['52'],v2After.records['54']],[{lastAnswer:'52:0',attempts:2,correctCount:2,updatedAt:12},{lastAnswer:'54:2',attempts:1,correctCount:0,updatedAt:14}],'Neighbour v2 records and option IDs kept');
assert.equal(v2After.records['53'],undefined,'Old v2 notebook answer excluded');
assert.equal(store.stats('os').attempted,12);
// v3 snapshot from the previous bank: 53 and 54 answered wrong, now at 71.
data.clear();
const old=createQuizStore(before53,storage,()=>1111,{random});
old.start('mm','all',{chapter:6}); old.answer('mm',1); old.next('mm'); old.answer('mm',1); old.next('mm'); old.session('mm');
const v3Old=JSON.parse(data.get(QUIZ_STORAGE_KEY));
store=create(); const v3Mm=store.session('mm'), v3After=JSON.parse(data.get(QUIZ_STORAGE_KEY));
assert.deepEqual([v3Mm.ids,v3Mm.index,v3Mm.answered,v3Mm.answers['53']],[['54','71','72'],1,1,undefined],'v3 mixed round keeps position and remaining answer');
assert.deepEqual(v3After.sessions.mm.orders,Object.fromEntries(['54','71','72'].map(id=>[id,v3Old.sessions.mm.orders[id]])),'v3 option orders kept');
assert.deepEqual(v3After.sessions.mm.answers,{54:'54:1'},'v3 remaining answer kept, old 53 excluded');
assert.deepEqual([v3After.records['54'],v3After.records['53']],[v3Old.records['54'],undefined],'v3 neighbour record kept, old answer excluded');
assert.deepEqual(store.stats('mm'),{attempted:1,correct:0,missed:1,last:null},'Old v3 wrong answer not counted');
console.log('Quiz migration: deployed v2 scores/notebook, stable option identities, partial revisions, question 53 v2/v3 mixed-round isolation, chapter/short/shuffled rounds and display distribution passed.');
