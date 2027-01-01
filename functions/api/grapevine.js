import {requireAdminSession,getCurrentUserFromSession,getDb,handleErrors,jsonResponse} from '../_lib/event-platform.js';

const slug='grapevine-2027';
export const active=(now=Date.now())=>now>=Date.parse('2027-01-01T08:00Z') && now<Date.parse('2027-02-01T08:00Z');
function check(ok,message='This changed. Refresh and try again.',status=409){
  if(!ok) throw Object.assign(new Error(message),{status});
}
function field(value,max){
  const s=typeof value==='string'?value.trim():'';
  check(s && s.length<=max && !/@|https?:|www\.|(?:\d[ .()-]*){7}/i.test(s),'Use short text without links or contact information.',400);
  return s;
}
const has=(team,id)=>team.members.includes(id);
const recruiting=t=>t.open && !t.solo && !t.entry && t.members.length<4;

export function change(round,uid,input){
  const {teams,people}=round;
  let me=people.find(p=>p.uid===uid);
  const {action,id,target}=input;
  if(!me){
    check(['start','solo','list','request'].includes(action));
    me={uid,key:crypto.randomUUID(),alias:'Builder '+(people.length+1)};
    people.push(me);
  }
  const key=me.key;
  const mine=teams.find(t=>has(t,key));
  const team=teams.find(t=>t.id===id);
  const lead=mine && mine===team && mine.members[0]===key;
  function clear(person){
    person.skills='';
    for(const t of teams){
      t.requests=t.requests.filter(k=>k!==person.key);
      t.invites=t.invites.filter(k=>k!==person.key);
    }
  }
  function enroll(t,p){
    check(p && !teams.some(other=>has(other,p.key)));
    clear(p);
    t.members.push(p.key);
    if(t.members.length===4) t.requests=t.invites=[];
  }
  const other=people.find(p=>p.key===target);
  switch(action){
    case 'list':
      check(!mine);
      me.skills=field(input.skills,140);
      break;
    case 'unlist':
      check(!mine);
      clear(me);
      break;
    case 'start':
    case 'solo': {
      check(!mine);
      const solo=action==='solo';
      const name=solo?me.alias+' · Solo':field(input.name,42);
      check(!teams.some(t=>t.name.toLowerCase()===name.toLowerCase()),'Choose a different team name.');
      const t={id:crypto.randomUUID(),name,solo,brief:solo?'':field(input.brief,180),open:!solo,members:[],requests:[],invites:[],notes:[]};
      teams.push(t);
      enroll(t,me);
      break;
    }
    case 'request':
      check(!mine && team && recruiting(team) && !team.requests.includes(key) && !team.invites.includes(key));
      me.pitch=field(input.pitch,100);
      for(const t of teams)t.requests=t.requests.filter(k=>k!==key);
      team.requests.push(key);
      break;
    case 'cancel':
      check(team?.requests.includes(key));
      team.requests=team.requests.filter(k=>k!==key);
      break;
    case 'invite':
      check(lead && recruiting(team) && other?.skills && !team.invites.includes(target) && !team.requests.includes(target));
      team.invites.push(target);
      break;
    case 'accept':
    case 'decline':
      check(team?.invites.includes(key) && recruiting(team));
      if(action==='accept')enroll(team,me);
      else team.invites=team.invites.filter(k=>k!==key);
      break;
    case 'approve':
    case 'reject':
      check(lead && recruiting(team) && team.requests.includes(target));
      if(action==='approve')enroll(team,other);
      else team.requests=team.requests.filter(k=>k!==target);
      break;
    case 'toggle':
      check(lead && !team.entry && !team.solo);
      team.open=!team.open;
      if(!team.open)team.invites=team.requests=[];
      break;
    case 'leave':
      check(mine && mine===team && !team.entry,'Withdraw the entry before changing the roster.');
      team.members=team.members.filter(k=>k!==key);
      if(!team.members.length)teams.splice(teams.indexOf(team),1);
      break;
    case 'note':
      check(mine && team===mine && !team.solo);
      team.notes=[...team.notes,{by:me.alias,text:field(input.text,240)}].slice(-20);
      break;
    case 'submit': {
      check(lead);
      let url;
      try{url=new URL(input.url)}catch{}
      check(url?.protocol==='https:' && !url.username && !url.password && url.href.length<=500,'Provide a valid HTTPS demo or repository URL.',400);
      team.entry={url:url.href,summary:field(input.summary,400),at:new Date().toISOString()};
      team.open=false;
      team.requests=team.invites=[];
      break;
    }
    case 'withdraw':
      check(lead && team.entry);
      delete team.entry;
      break;
    default:check(false,'Unknown action',400);
  }
}

export function view({teams,people},uid){
  const me=people.find(p=>p.uid===uid);
  const k=me?.key;
  const person=key=>people.find(p=>p.key===key);
  const mine=teams.find(t=>has(t,k));
  const lead=!!mine && mine.members[0]===k;
  return {
    active:active(),alias:me?.alias,skills:me?.skills,
    teams:teams.filter(t=>recruiting(t) && !mine).map(t=>({
      id:t.id,name:t.name,brief:t.brief,count:t.members.length,requested:t.requests.includes(k),invited:t.invites.includes(k)
    })),
    people:lead && recruiting(mine)?people.filter(p=>p.skills && !mine.requests.includes(p.key)).map(({key,alias,skills})=>({key,alias,skills,invited:mine.invites.includes(key)})):[],
    mine:mine && {id:mine.id,name:mine.name,brief:mine.brief,solo:mine.solo,lead,open:mine.open,
      roster:mine.members.map(key=>person(key).alias),notes:mine.notes,entry:mine.entry,
      requests:lead?mine.requests.map(key=>({key,alias:person(key).alias,pitch:person(key).pitch})):[]}
  };
}

function serve({env,request}){
  return handleErrors(async()=>{
    const db=getDb(env);
    const token=request.headers.get('cookie')?.match(/(?:^|;\s*)htv_session=([^;]+)/)?.[1];
    const user=await getCurrentUserFromSession(db,token);
    check(user,'Sign in to participate.',401);
    const row=await db.prepare('SELECT revision,document FROM challenge_rounds WHERE slug=?').bind(slug).first();
    const round=JSON.parse(row.document);
    if(request.method==='GET' && new URL(request.url).searchParams.has('review')){
      await requireAdminSession(request,env);
      const entries=round.teams.filter(t=>t.entry).map(t=>({
        name:t.name,roster:t.members.map(k=>round.people.find(p=>p.key===k).alias),...t.entry
      }));
      return jsonResponse({entries},{headers:{'Cache-Control':'private, no-store'}});
    }
    // A stale submission must never silently credit a different roster.
    const stamp=()=>{
      const k=round.people.find(p=>p.uid===user.id)?.key;
      const t=round.teams.find(t=>has(t,k));
      return JSON.stringify([t?.id,t?.members,t?.entry?.at]);
    };
    if(request.method==='POST'){
      check(active(),'Challenge closed.',403);
      check(request.headers.get('origin')===new URL(request.url).origin && request.headers.get('content-type')?.split(';')[0]==='application/json','Invalid request.',403);
      const input=await request.json().catch(()=>null);
      check(input && input.revision===stamp());
      change(round,user.id,input);
      const doc=JSON.stringify(round);
      check(new TextEncoder().encode(doc).length<1500000,'Pilot capacity reached. Contact HTV.');
      const result=await db.prepare('UPDATE challenge_rounds SET document=?,revision=revision+1 WHERE slug=? AND revision=?').bind(doc,slug,row.revision).run();
      check(result.meta.changes===1);

    }
    return jsonResponse({revision:stamp(),...view(round,user.id)},{headers:{'Cache-Control':'private, no-store'}});
  });
}
export const onRequestGet=serve;
export const onRequestPost=serve;
