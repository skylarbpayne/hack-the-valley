import { encode } from 'fast-png';
import {getDb,getCurrentUserFromRequest,getEventInstance,handleErrors,requireOrganizerAccess} from '../_lib/event-platform.js';

const headers = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const reply = (value,status=200)=>Response.json(value,{headers,status});
const fail = (error,status)=>reply({error},status);

async function route({request,env}) {
  const url = new URL(request.url);
  const db = getDb(env);
  const slug = url.searchParams.get('event');
  const date = url.searchParams.get('date');
  const id = url.searchParams.get('id');
  const action = url.searchParams.get('action');
  if (!slug || !date) return fail('Select a date.',400);
  if (request.method==='POST' && request.headers.get('Origin')!==url.origin) return fail('Invalid origin.',403);
  const user = await getCurrentUserFromRequest(db,request);
  if (!user) return fail('Sign in first.',401);
  const submit = request.method==='POST' && action==='submit';
  if (!submit) await requireOrganizerAccess(request,env,{scopeType:'event',scopeId:slug});
  const instance = await getEventInstance(db,slug,date);
  if (!instance) return fail('Event date not found.',404);
  if (!env.SUBMISSIONS_MEDIA) return fail('Photo storage unavailable.',503);
  if (submit) {
    const eligible = await db.prepare(`SELECT 1 FROM event_participant_events WHERE event_slug=? AND event_instance_id=?
      AND user_id=? AND event_type='checked_in' LIMIT 1`).bind(slug,date,user.id).first();
    if (!eligible) return fail('Check in at this event before submitting a photo.',403);
    const width=Number(url.searchParams.get('w')),height=Number(url.searchParams.get('h'));
    const size=width*height*4;
    if (![width,height].every(n=>Number.isInteger(n)&&n>=1&&n<=1280) || Number(request.headers.get('content-length'))!==size)
      return fail('Invalid image size.',400);
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (bytes.length!==size) return fail('Incomplete image.',400);
    // Reconstruct a still image from pixels only. No original file, EXIF or user-supplied URL.
    const png = encode({width,height,data:bytes,channels:4},{zlib:{level:1}});
    const photo = crypto.randomUUID();
    const key = 'event-review/'+photo+'.png';
    await env.SUBMISSIONS_MEDIA.put(key,png,{httpMetadata:{contentType:'image/png'}});
    const now = new Date().toISOString();
    const result = await db.prepare(`INSERT INTO event_photos
      (id,event_slug,event_instance_id,uploaded_by,kind,status,storage_key,content_type,bytes,created_at,updated_at)
      SELECT ?,?,?,?,'photo','uploaded',?,'image/png',?,?,?
      WHERE (SELECT count(*) FROM event_photos WHERE event_instance_id=? AND uploaded_by=?) < 10`)
      .bind(photo,slug,date,user.id,key,png.length,now,now,date,user.id).run();
    if (!result.meta.changes) {
      await env.SUBMISSIONS_MEDIA.delete(key);
      return fail('You can submit up to 10 photos per date.',429);
    }
    return reply({pending:true},201);
  }
  if (request.method==='GET' && !id) {
    const {results}=await db.prepare(`SELECT id,status,uploaded_by FROM event_photos WHERE event_slug=? AND event_instance_id=?
      AND kind='photo' AND status IN ('uploaded','approved') ORDER BY status DESC,created_at DESC`).bind(slug,date).all();
    return reply({photos:results.map(p=>({id:p.id,status:p.status,own:p.uploaded_by===user.id}))});
  }
  if (!id) return fail('Select a photo.',400);
  const row=await db.prepare(`SELECT * FROM event_photos WHERE id=? AND event_slug=? AND event_instance_id=?
      AND kind='photo' AND status IN ('uploaded','approved')`).bind(id,slug,date).first();
  if (!row) return fail('Photo not found.',404);
  if (request.method==='GET') {
    const image=await env.SUBMISSIONS_MEDIA.get(row.storage_key);
    if (!image || !/^image\/(jpeg|png|webp|heic|heif)$/.test(row.content_type)) return fail('Preview unavailable.',404);
    return new Response(image.body,{headers:{...headers,'Content-Type':row.content_type}});
  }
  const publish=action==='approve' && row.status==='uploaded';
  if (publish && row.uploaded_by===user.id) return fail('Another organizer must review your submission.',403);
  if (!publish && action!==(row.status==='uploaded'?'decline':'unpublish')) return fail('Refresh the review queue.',409);
  const target=publish?'approved':row.status==='approved'?'hidden':'dismissed';
  const link=publish?'/api/events/'+encodeURIComponent(slug)+'/instances/'+encodeURIComponent(date)+'/photos?key='+encodeURIComponent(row.storage_key):null;
  const change=await db.prepare('UPDATE event_photos SET status=?,public_url=?,updated_at=? WHERE id=? AND status=?')
    .bind(target,link,new Date().toISOString(),id,row.status).run();
  return change.meta.changes?reply({status:target}):fail('Another organizer reviewed this photo.',409);
}
export const onRequestGet = ctx=>handleErrors(()=>route(ctx));
export const onRequestPost = onRequestGet;
