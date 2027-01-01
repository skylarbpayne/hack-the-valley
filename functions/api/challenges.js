import {getDb,handleErrors,jsonResponse,getCurrentUserFromSession,requireAdminSession} from '../_lib/event-platform.js';

export function visible(t){
  return t.entry?.status==='published' && t.members.length>0 && t.members.every(k=>t.entry.consent.includes(k));
}
export function publicEntry(meta,t){
  const e=t.entry;
  return {id:e.project,slug:t.id,public_url:'/challenges/'+meta.month.replace('-','/')+'/submissions/'+t.id+'/',
    event_slug:'challenge-'+meta.month,title:e.title,description:e.pitch,team_name:t.solo?'Solo':t.name,
    tracks:e.tools.split(',').map(s=>s.trim()),awards:[],status:'showcased',submitted_at:e.at,updated_at:e.at,
    demo_url:e.url,hero_media:{type:'image',url:'/api/challenges?cover='+e.cover,alt:e.title+' project cover'},
    summary:e.summary,outcome:e.outcome,tradeoff:e.tradeoff,contributors:t.members.length};
}
export async function catalog(db,uid=null){
  const now=new Date().toISOString();
  const rows=await db.prepare('SELECT m.*,r.document FROM monthly_challenges m JOIN challenge_rounds r ON r.slug=m.round_slug WHERE m.opens<=? ORDER BY m.month DESC').bind(now).all();
  return rows.results.map(({document,round_slug,...m})=>{
    const {teams,people}=JSON.parse(document);
    const key=uid && people.find(p=>p.uid===uid)?.key;
    return {...m,open:now<m.closes,participants:teams.reduce((n,t)=>n+t.members.length,0),teamCount:teams.length,
      projects:teams.filter(t=>visible(t)&&(!uid||t.members.includes(key))).map(t=>publicEntry(m,t))};
  });
}
export function onRequestGet({request,env}){
  return handleErrors(async()=>{
    const db=getDb(env),q=new URL(request.url).searchParams;
    const user=await getCurrentUserFromSession(db,request.headers.get('cookie')?.match(/(?:^|;\s*)htv_session=([^;]+)/)?.[1]);
    const headers={'Cache-Control':'private, no-store'};
    if(q.has('cover')){
      const id=q.get('cover');
      const row=await db.prepare('SELECT r.document FROM challenge_covers c JOIN challenge_rounds r ON r.slug=c.round_slug WHERE c.id=?').bind(id).first();
      const round=row && JSON.parse(row.document);
      const t=round?.teams.find(t=>t.entry?.cover===id || t.draft?.cover===id);
      const k=user && round?.people.find(p=>p.uid===user.id)?.key;
      let allowed=t && (t.members.includes(k)||(visible(t)&&t.entry.cover===id));
      if(!allowed && user && t?.entry?.cover===id){
        try{await requireAdminSession(request,env);allowed=true;}catch{}
      }
      if(!allowed)return new Response('Not found',{status:404,headers});
      const {image}=await db.prepare('SELECT image FROM challenge_covers WHERE id=?').bind(id).first();
      return new Response(new Uint8Array(image),{headers:{...headers,'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff'}});
    }
    if(q.has('mine')&&!user)return jsonResponse({error:'Sign in'},{status:401,headers});
    return jsonResponse({months:await catalog(db,q.has('mine')?user.id:null)},{headers});
  });
}
