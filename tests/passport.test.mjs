import test from 'node:test';
import assert from 'node:assert/strict';
import { passportSummary } from '../functions/_lib/domain/passport.js';
const now = new Date('2027-01-25T18:00:00Z');
const e = (category, actionId, patch = {}) => ({memberId:'a',category,actionId,status:'verified',occurredAt:'2027-01-01T08:00:00Z',...patch});
const read = (...events) => passportSummary('a',events,now);
test('different sessions and repeated evidence count just once per category or action',()=>{
  assert.equal(read(e('show-up',1),e('show-up',2),e('help',1)).remaining,1);
  assert.equal(read(e('show-up',1),e('build',2)).complete,true);
});
test('a remote tester can complete without attendance',()=>{
  assert.equal(read(e('help',1),e('follow-through',2,{occurredAt:'2027-01-03T08:00:00Z'})).complete,true);
});
test('Pacific month excludes prior, future, invalid, other member, revoked and unverified evidence',()=>{
  const invalid = [{occurredAt:'2027-01-01T07:59:59Z'},{occurredAt:'2027-01-27T00:00:00Z'},{occurredAt:'bad'},{memberId:'b'},{status:'revoked'},{status:'pending'}];
  assert.equal(read(...invalid.map((patch,i)=>e('build',i+1,patch))).remaining,2);
  assert.equal(read(e('help',1)).month,'2027-01');
});
