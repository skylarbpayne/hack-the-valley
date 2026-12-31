import { encode } from 'fast-png';
import { getDb, getCurrentUserFromRequest, handleErrors } from '../_lib/event-platform.js';

const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const reply = (value,status=200) => Response.json(value,{status,headers});
export function onRequestGet({request,env}) {
  return handleErrors(async () => {
    const db = getDb(env);
    const token = new URL(request.url).searchParams.get('id');
    if (!token) {
      const user = await getCurrentUserFromRequest(db,request);
      if (!user) return reply({},401);
      const row = await db.prepare('SELECT token FROM member_photos WHERE user_id=?').bind(user.id).first();
      return reply({token: row?.token || null});
    }
    const row = await db.prepare('SELECT pixels FROM member_photos WHERE token=?').bind(token).first();
    return row ? new Response(new Uint8Array(row.pixels),{headers:{...headers,'Content-Type':'image/png'}}) : reply({},404);
  });
}

export function onRequestPost({request,env}) {
  return handleErrors(async () => {
    const db = getDb(env);
    if (request.headers.get('Origin') !== new URL(request.url).origin) return reply({},403);
    const user = await getCurrentUserFromRequest(db,request);
    if (!user) return reply({},401);
    if (new URL(request.url).searchParams.has('remove')) {
      await db.prepare('DELETE FROM member_photos WHERE user_id=?').bind(user.id).run();
      return reply({token:null});
    }
    // Accept only the 128px canvas pixels; never host original files, EXIF or active content.
    if (Number(request.headers.get('content-length')) !== 65536) return reply({},413);
    const data = new Uint8Array(await request.arrayBuffer());
    if (data.length !== 65536) return reply({},400);
    const png = encode({width:128,height:128,data,channels:4});
    const token = crypto.randomUUID();
    await db.prepare('INSERT INTO member_photos VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET token=excluded.token,pixels=excluded.pixels')
      .bind(user.id,token,Uint8Array.from(png).buffer).run();
    return reply({token});
  });
}
