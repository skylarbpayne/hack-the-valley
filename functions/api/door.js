import { decorateBadge } from '../_lib/domain/badges.js';
import qr from 'qrcode-generator';
import { getDb, getCurrentUserFromRequest, requireOrganizerAccess, handleErrors, resolveParticipationReadiness } from '../_lib/event-platform.js';

const respond = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export function doorImage(link) {
  const code = qr(0,'M');
  code.addData(link);
  code.make();
  return code.createDataURL(6,24);
}

export function onRequestPost({request,env}) {
  return handleErrors(async () => {
    const origin = new URL(request.url).origin;
    if (request.headers.get('Origin') !== origin) return respond({error:'Use the event page.'},403);
    const db = getDb(env);
    const {slug,instance,token} = await request.json();
    if (!token) {
      if (!slug || !instance) return respond({error:'Choose an event date.'},400);
      await requireOrganizerAccess(request,env,{scopeType:'event',scopeId:slug});
      const row = await db.prepare("SELECT * FROM event_instances WHERE id=? AND event_slug=? AND status='open'").bind(instance,slug).first();
      if (!row?.starts_at || !row.ends_at) return respond({error:'Select an open date with start and end times.'},409);
      await db.prepare('INSERT OR IGNORE INTO door_codes VALUES (?,?)').bind(instance,crypto.randomUUID()).run();
      const code = await db.prepare('SELECT token FROM door_codes WHERE instance_id=?').bind(instance).first();
      return respond({title:row.title || slug,start:row.starts_at,image:doorImage(origin+'/check-in/#'+code.token)});
    }

    const user = await getCurrentUserFromRequest(db,request);
    if (!user) return respond({error:'Sign in to check in.'},401);
    const row = await db.prepare(`SELECT i.* FROM door_codes c JOIN event_instances i ON i.id=c.instance_id
      JOIN events e ON e.slug=i.event_slug WHERE c.token=? AND e.status NOT IN ('archived','draft') AND i.status='open'`).bind(token).first();
    const now = Date.now();
    if (!(row && now >= Date.parse(row.starts_at)-1800000 && now <= Date.parse(row.ends_at)))
      return respond({error:'Check-in is closed. Ask the host for help.'},409);
    const readiness = await resolveParticipationReadiness(db,{personId:user.id,eventInstanceId:row.id});
    if (!readiness.ready) return respond({error:'Complete your emergency contact details in Profile, then scan again.'},422);
    const stamp = new Date(now).toISOString();
    const result = await db.prepare(`INSERT OR IGNORE INTO event_participant_events
      (id,event_slug,event_instance_id,user_id,signup_id,event_type,actor,source,data_json,occurred_at,created_at)
      SELECT ?,?,?,?,(SELECT id FROM signups WHERE event_instance_id=? AND user_id=?),'checked_in',?,'door-qr','{}',?,?
      WHERE NOT EXISTS (SELECT 1 FROM event_participant_events WHERE event_instance_id=? AND user_id=? AND event_type='checked_in')
      AND EXISTS (SELECT 1 FROM event_instances WHERE id=? AND status='open' AND starts_at=? AND ends_at=?)`)
      .bind('evt_'+row.id+'_'+user.id+'_checked_in',row.event_slug,row.id,user.id,row.id,user.id,user.id,stamp,stamp,row.id,user.id,row.id,row.starts_at,row.ends_at).run();
    const facts = await db.prepare(`SELECT count(distinct event_instance_id) visits,max(event_instance_id=?) present
      FROM event_participant_events WHERE event_type='checked_in' AND user_id=?`).bind(row.id,user.id).first();
    if (!facts.present) return respond({error:'Check-in not confirmed. Please see the host.'},409);
    const repeat = !result.meta.changes;
    const milestone = !repeat && await db.prepare('SELECT slug FROM attendance_milestones WHERE user_id=? AND event_instance_id=?')
      .bind(user.id,row.id).first();
    const badge = milestone ? decorateBadge(milestone) : null;
    return respond({title:row.title || row.event_slug,repeat,visits:facts.visits,
      badge:badge ? {name:badge.name,icon_url:badge.icon_url} : null});
  });
}
