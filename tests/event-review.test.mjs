import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {onRequestGet,onRequestPost} from '../functions/api/event-review.js';

test('event review requires attendance and a different reviewer with event access',async()=>{
  const db=new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE users(id);
    CREATE TABLE user_sessions(id,user_id,token_hash,expires_at,revoked_at);
    CREATE TABLE roles(user_id,role,scope_type,scope_id,created_at,revoked_at);
    CREATE TABLE event_instances(id,event_slug);
    CREATE TABLE event_participant_events(event_slug,event_instance_id,user_id,event_type);
    CREATE TABLE event_photos(id,event_slug,event_instance_id,uploaded_by,kind,status,storage_key,content_type,bytes,created_at,updated_at,public_url);
    INSERT INTO event_instances VALUES ('one','hours');
    INSERT INTO event_participant_events VALUES ('hours','one','alice','signed_up');
    INSERT INTO roles VALUES ('bob','organizer','event','other',1,NULL);
  `);
  for(const id of ['alice','bob']){
    db.prepare('INSERT INTO users VALUES (?)').run(id);
    db.prepare("INSERT INTO user_sessions VALUES ('s',?,?,'2099',NULL)").run(id,createHash('sha256').update(id).digest('hex'));
  }
  const env={SUBMISSIONS_MEDIA:{put(){}},HTV_DB:{prepare(sql){
    const st=db.prepare(sql);
    return {bind:(...a)=>({first:()=>st.get(...a),run:()=>({meta:st.run(...a)}),all:()=>({results:st.all(...a)})})};
  }}};
  const origin='https://example.test';
  function call(user,action='',id=''){
    const request=new Request(origin+'/api/event-review?event=hours&date=one&w=1&h=1&action='+action+'&id='+id,{
      method:action?'POST':'GET',headers:{origin,'x-htv-session':user,'Content-Length':'4'},body:action?new Uint8Array(4):undefined});
    return (action?onRequestPost:onRequestGet)({request,env});
  }
  assert.equal((await call('alice','submit')).status,403);
  db.exec("INSERT INTO event_participant_events VALUES ('hours','one','alice','checked_in')");
  assert.equal((await call('alice','submit')).status,201);
  const photo=()=>db.prepare('SELECT * FROM event_photos').get();
  const {id}=photo();
  assert.equal(photo().public_url,null);
  assert.equal((await call('bob')).status,403);
  assert.equal((await call('alice','approve',id)).status,403);
  db.exec("INSERT INTO roles VALUES ('alice','organizer','event','hours',1,NULL); UPDATE roles SET scope_id='hours' WHERE user_id='bob'");
  assert.equal((await call('alice','approve',id)).status,403);
  assert.equal((await call('bob','approve',id)).status,200);
  assert.equal(photo().status,'approved');
  assert.equal((await call('bob','unpublish',id)).status,200);
  assert.equal(photo().public_url,null);
  assert.equal((await call('bob','approve',id)).status,404);
  db.close();
});
