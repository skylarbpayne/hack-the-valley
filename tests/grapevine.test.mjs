import test from 'node:test';
import assert from 'node:assert/strict';
import {change,active,view} from '../functions/api/grapevine.js';
function setup(){
  const r={people:[],teams:[]};
  change(r,'owner',{action:'start',name:'Freight',brief:'Web app'});
  const t=r.teams[0];
  const go=(u,action,data={})=>change(r,u,{action,id:t.id,...data});
  function add(uid){
    go(uid,'request',{pitch:'Python'});
    go('owner','approve',{target:t.requests[0]});
  }
  return {r,t,go,add};
}
test('January Pacific time boundary',()=>{
  assert.deepEqual(['2027-01-01T07:59Z','2027-01-01T08:00Z','2027-02-01T07:59Z','2027-02-01T08:00Z'].map(d=>active(Date.parse(d))),[false,true,true,false]);
});
test('full team stops recruitment, leadership passes to next builder',()=>{
  const {go,add,t,r}=setup();
  for(const uid of ['a','b','c'])add(uid);
  assert.throws(()=>go('d','request',{pitch:'Design'}));
  assert.throws(()=>go('b','solo'));
  assert.equal(t.members.length,4);
  go('owner','leave');
  assert.equal(view(r,'a').mine.lead,true);
});
test('only lead submits and only members see entry and notes',()=>{
  const {go,r,add}=setup();
  add('a');
  go('owner','note',{text:'private task'});
  const demo={url:'https://example.org/test',summary:'saved a truck'};
  assert.throws(()=>go('a','submit',demo));
  assert.throws(()=>go('owner','submit',{...demo,url:'javascript:void(0)'}));
  go('owner','submit',demo);
  assert.throws(()=>go('a','leave'));
  assert.equal(view(r,'a').mine.entry.summary,demo.summary);
  assert.doesNotMatch(JSON.stringify(view(r,'outside')),/private task|saved a truck|example.org/);
  go('owner','withdraw');
  go('a','leave');
  assert.equal(view(r,'a').mine,undefined);
});
test('opt-in invitations, contact guard and solo privacy',()=>{
  const {go,t,r}=setup();
  go('a','list',{skills:'Designer'});
  const target=view(r,'owner').people[0].key;
  go('owner','invite',{target});
  go('a','decline');
  assert.throws(()=>go('a','accept'));
  assert.throws(()=>go('a','request',{pitch:'email me at someone@example.com'}));
  go('a','solo');
  assert.equal(view(r,'owner').people.length,0);
  assert.deepEqual(view(r,'outside').teams.map(x=>x.id),[t.id]);
});
