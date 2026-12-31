import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as door from '../functions/api/door.js';
import * as photo from '../functions/api/photo.js';
import {cover} from '../functions/_shared/covers.js';

function fixture() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(`
  CREATE TABLE users(id TEXT PRIMARY KEY,metadata_json TEXT);
  CREATE TABLE user_sessions(id,user_id,token_hash,expires_at,revoked_at);
  CREATE TABLE events(slug,status);
  CREATE TABLE event_instances(id TEXT PRIMARY KEY,event_slug,title,status,starts_at,ends_at);
  CREATE TABLE signups(id,event_instance_id,user_id);
  CREATE TABLE emergency_contacts(id,event_instance_id,user_id,signup_id,name,relationship,phone,source,created_at,updated_at);
  CREATE TABLE event_participant_events(id TEXT PRIMARY KEY,event_slug,event_instance_id,user_id,signup_id,event_type,actor,source,data_json,occurred_at,created_at);
  CREATE TABLE badges(id,slug,name,description,badge_type,active,created_at,updated_at);
  INSERT INTO users VALUES ('self','{}'),('other','{}');
  INSERT INTO events VALUES ('hours','open');
  INSERT INTO event_instances VALUES ('one','hours','Hack Hours','open','2000-01-01','2099-01-01');
  `);
  sql.exec(readFileSync('migrations/0039_community.sql','utf8'));
  sql.exec("INSERT INTO door_codes VALUES ('one','code')");
  sql.prepare("INSERT INTO user_sessions VALUES ('s','self',?,'2099-01-01',NULL)").run(createHash('sha256').update('test').digest('hex'));
  const env={HTV_DB:{prepare(query){
    const stmt=sql.prepare(query);
    return {bind(...args){
      const values=args.map(x=>x instanceof ArrayBuffer?new Uint8Array(x):x);
      return {first:()=>stmt.get(...values),run:()=>({meta:stmt.run(...values)})};
    }};
  }}};
  const origin='https://example.test';
  const post=(module,body,path='',session='test')=>module.onRequestPost({env,request:new Request(origin+'/'+path,{
    method:'POST',body,headers:{origin,'x-htv-session':session,'content-length':String(body.byteLength || body.length)}
  })});
  return {sql,env,post};
}

test('door binds session, enforces safety, date and status, credits one visit',async()=>{
  const {sql,post}=fixture();
  const scan=(session)=>post(door,JSON.stringify({token:'code',user_id:'other'}),'',session);
  assert.equal((await scan('')).status,401);
  assert.equal((await scan()).status,422);
  sql.exec("INSERT INTO emergency_contacts (user_id,event_instance_id,name,phone) VALUES ('self','one','Example','6615550123')");
  assert.equal((await (await scan()).json()).repeat,false);
  assert.equal((await (await scan()).json()).repeat,true);
  assert.equal(sql.prepare('SELECT user_id FROM attendance_milestones').get().user_id,'self');
  assert.equal(sql.prepare('SELECT count(*) n FROM event_participant_events').get().n,1);
  sql.exec("UPDATE event_instances SET status='closed'");
  assert.equal((await scan()).status,409);
  sql.exec("UPDATE event_instances SET status='open',ends_at='2001-01-01'");
  assert.equal((await scan()).status,409);
});
test('milestones backfill unique sessions, not registrations or duplicate facts',()=>{
  const {sql}=fixture();
  for(let i=1;i<=10;i++) for(const type of ['signed_up','checked_in','checked_in'])
    sql.prepare('INSERT INTO event_participant_events(user_id,event_instance_id,event_type,occurred_at) VALUES (?,?,?,?)').run('self',String(i),type,i);
  assert.deepEqual(sql.prepare('SELECT n FROM attendance_milestones ORDER BY n').all().map(x=>x.n),[1,2,3,5,10]);
});
test('photo upload is self-only and revocable; only canvas pixels accepted',async()=>{
  const {env,post}=fixture();
  const data=new Uint8Array(65536);
  assert.equal((await post(photo,data,'','')).status,401);
  assert.equal((await post(photo,'abc')).status,413);
  const {token}=await (await post(photo,data,'?user_id=other')).json();
  const read=()=>photo.onRequestGet({env,request:new Request('https://example.test/?id='+token)});
  assert.equal((await read()).headers.get('content-type'),'image/png');
  await post(photo,'','?remove=1');
  assert.equal((await read()).status,404);
});
test('new stories receive a local photo by default',()=>assert.match(cover('untitled'),/^\/images\/events\/.*jpg$/));
