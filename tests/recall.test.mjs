import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const brief = readFileSync('public/challenges/grapevine/index.html','utf8');
function rows(name) {
  const url = '/challenges/recall/'+name+'.csv';
  assert.ok(brief.includes('href="'+url+'" download'));
  const [header,...data] = readFileSync('public'+url,'utf8').trim().split(/\r?\n/);
  const keys = header.split(',');
  return data.map(line => {
    const values = line.split(',');
    assert.equal(values.length, keys.length);
    return Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
  });
}
const farms = rows('harvests'), lots = rows('packaging'), shipments = rows('shipments');
function trace(id) {
  if (!farms.some(f=>f.batch_id===id)) return null;
  const products = new Map(lots.filter(l=>l.batch_id===id).map(l=>[l.lot_id,l.product]));
  const affected = shipments.filter(s=>products.has(s.lot_id));
  return [new Set(affected.map(s=>s.store)).size,
    new Set(affected.map(s=>products.get(s.lot_id))).size,
    affected.reduce((sum,s)=>sum+Number(s.cases),0)];
}
test('Recall: public checks match the downloadable files',()=>{
  assert.deepEqual(trace('KERN-1042'),[7,3,1420]);
  assert.deepEqual(trace('KERN-1043'),[4,2,480]);
  assert.deepEqual(trace('KERN-1045'),[0,0,0]);
  assert.equal(trace('KERN-9999'),null);
  assert.match(brief,/7 stores · 3 products · 1,420 cases/);
  assert.match(brief,/4 stores · 2 products · 480 cases/);
});
test('Recall: unique shipments, valid links and East Market worked example',()=>{
  assert.equal(new Set(shipments.map(s=>s.shipment_id)).size,shipments.length);
  for (const s of shipments) assert.ok(lots.some(l=>l.lot_id===s.lot_id));
  for (const l of lots) assert.ok(farms.some(f=>f.batch_id===l.batch_id));
  assert.deepEqual(shipments.filter(s=>s.store==='East Market' && s.lot_id==='L11')
    .map(s=>[s.shipment_id,Number(s.cases)]),[['S02',120],['S03',80]]);
});
