import test from 'node:test';
import assert from 'node:assert/strict';
import {moderate} from '../functions/api/grapevine.js';
import {visible,publicEntry} from '../functions/api/challenges.js';
const make=()=>({id:'t',name:'A',members:['a','b'],entry:{at:'1',project:'p',status:'submitted',consent:['a'],tools:'CSV',feedback:'private note',reviewer:'secret'}});
test('review is not publication; consent must be unanimous and current',()=>{
 const team=make();
 const act=action=>moderate(team,{action,at:'1'});
 assert.throws(()=>act('publish'));
 act('approveEntry');
 assert.throws(()=>act('publish'));
 team.entry.consent.push('b');
 assert.equal(visible(team),false);
 act('publish');
 assert.equal(visible(team),true);
 const out=publicEntry({month:'2027-01'},team);
 assert.equal(out.id,'p');
 assert.doesNotMatch(JSON.stringify(out),/private note|secret|consent/);
 team.entry.consent.pop();
 assert.equal(visible(team),false);
 act('hide');
 assert.equal(team.entry.status,'approved');
});
test('stale review decisions and uncorrected entries are rejected',()=>{
 const team=make();
 assert.throws(()=>moderate(team,{action:'approveEntry',at:'0'}));
 moderate(team,{action:'changes',feedback:'Check fuel',at:'1'});
 assert.throws(()=>moderate(team,{action:'approveEntry',at:'1'}));
});
