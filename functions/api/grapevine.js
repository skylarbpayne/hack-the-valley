import {requireAdminSession,getCurrentUserFromSession,getDb,handleErrors,jsonResponse} from '../_lib/event-platform.js';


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
      delete team.draft;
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

export function moderate(t,input){
  const e=t?.entry;
  check(e?.project && e.at===input.at);
  switch(input.action){
    case 'approveEntry':
      check(e.status==='submitted');
      e.status='approved';break;
    case 'changes':
      check(['submitted','approved'].includes(e.status));
      e.feedback=field(input.feedback,400);
      e.status='changes requested';break;
    case 'publish':
      check(e.status==='approved' && t.members.every(k=>e.consent.includes(k)),'Approval and all team permissions required.');
      e.status='published';break;
    case 'hide':
      check(e.status==='published');
      e.status='approved';break;
    default:check(false,'Unknown review action.',400);
  }
}

async function saveEntry(db,slug,round,t,user,input,projects){
  const final=input.action==='submit';
  const project=projects.find(p=>p.id===input.project);
  check(!input.project||project,'Select a project you own.',403);
  const data={project:project?.id,title:project?.title,cover:t.draft?.cover||t.entry?.cover};
  for(const [name,max] of Object.entries({pitch:180,tools:140,summary:700,outcome:400,tradeoff:400,url:500})){
    const value=input[name]||'';
    check(typeof value==='string'&&value.length<=max,'Check field length.',400);
    data[name]=value.trim();
  }
  if(final){
    check(project && data.pitch && data.tools && data.summary && data.outcome && data.tradeoff && input.confirmed==='yes','Complete all requirements and verify your entry.',400);
    check(!round.teams.some(x=>x!==t&&x.entry?.project===project.id),'Project already submitted.');
    let url;
    try{url=new URL(data.url)}catch{}
    check(url?.protocol==='https:'&&!url.username&&!url.password,'Use an accessible HTTPS link.',400);
    data.url=url.href;
  }
  if(input.image){
    check(typeof input.image==='string' && input.image.length<380000 && input.image.startsWith('data:image/jpeg;base64,/9j/'),'Choose a smaller cover.',400);
    const bytes=Uint8Array.from(atob(input.image.split(',')[1]),c=>c.charCodeAt(0));
    data.cover=crypto.randomUUID();
    await db.prepare('INSERT INTO challenge_covers VALUES(?,?,?,?)').bind(data.cover,slug,t.id,bytes).run();
  }
  if(!final){t.draft=data;return;}
  check(data.cover,'Add a cover image.',400);
  t.entry={...data,at:new Date().toISOString(),status:'submitted',consent:[]};
  delete t.draft;
  t.open=false;
  t.requests=[];t.invites=[];
}

function serve({env,request}){
  return handleErrors(async()=>{
    const db=getDb(env), q=new URL(request.url).searchParams;
    const headers={'Cache-Control':'private, no-store'};
    const user=await getCurrentUserFromSession(db,request.headers.get('cookie')?.match(/(?:^|;\s*)htv_session=([^;]+)/)?.[1]);
    check(user,'Sign in to participate.',401);
    const review=q.has('review');
    if(review)await requireAdminSession(request,env);
    const row=await db.prepare('SELECT r.*,m.opens,m.closes FROM challenge_rounds r JOIN monthly_challenges m ON m.round_slug=r.slug WHERE m.month=?').bind(q.get('month')||'2027-01').first();
    const now=new Date().toISOString();
    check(row && row.opens<=now,'Challenge unavailable.',404);
    const open=now<row.closes;
    const round=JSON.parse(row.document);
    const key=()=>round.people.find(p=>p.uid===user.id)?.key;
    const mine=()=>round.teams.find(t=>has(t,key()));
    const stamp=()=>{
      const t=mine();
      return JSON.stringify([t?.id,t?.members,t?.entry?.at,t?.entry?.status,t?.saved]);
    };
    const projects=review?[]:(await db.prepare("SELECT p.id,p.title,p.description,p.demo_url,p.repo_url FROM projects p JOIN project_members pm ON pm.project_id=p.id WHERE pm.user_id=? AND pm.role='owner' ORDER BY p.title").bind(user.id).all()).results;
    if(request.method==='POST'){
      check(request.headers.get('origin')===new URL(request.url).origin && request.headers.get('content-type')?.split(';')[0]==='application/json','Invalid request.',403);
      const input=await request.json().catch(()=>null);
      check(input && input.revision===(review?row.revision:stamp()));
      const t=mine(),lead=t && t.members[0]===key();
      if(review){
        const other=round.teams.find(x=>x.id===input.id);
        check(other&&!has(other,key()),'A different admin must review this entry.',403);
        moderate(other,input);
        other.entry.reviewer=user.id;
      }else if(['consent','revoke'].includes(input.action)){
        check(t?.entry?.project && t.id===input.id);
        const e=t.entry;
        e.consent=e.consent.filter(k=>k!==key());
        if(input.action==='consent')e.consent.push(key());
        else if(e.status==='published')e.status='approved';
      }else{
        check(open,'Challenge closed.',403);
        if(['draft','submit'].includes(input.action)){
          check(lead && t.id===input.id,'Only the lead can submit.',403);
          await saveEntry(db,row.slug,round,t,user,input,projects);
          t.saved=crypto.randomUUID();
        }else change(round,user.id,input);
      }
      const doc=JSON.stringify(round);
      check(new TextEncoder().encode(doc).length<1500000,'Pilot capacity reached. Contact HTV.');
      const result=await db.prepare('UPDATE challenge_rounds SET document=?,revision=revision+1 WHERE slug=? AND revision=?').bind(doc,row.slug,row.revision).run();
      check(result.meta.changes===1);
      row.revision++;
    }
    if(review){
      const entries=round.teams.filter(t=>t.entry?.project).map(t=>{
        const {reviewer,consent,...entry}=t.entry;
        return {...entry,id:t.id,name:t.name,count:t.members.length,permissions:consent.length};
      });
      return jsonResponse({entries,revision:row.revision},{headers});
    }
    const state=view(round,user.id);
    if(!open){state.teams=[];state.people=[];}
    const t=mine();
    if(t && state.mine.lead)state.mine.draft=t.draft;
    if(t?.entry?.project){
      const {reviewer,consent,...entry}=t.entry;
      state.mine.entry={...entry,allowed:consent.includes(key()),permissions:consent.length};
    }
    return jsonResponse({...state,active:open,revision:stamp(),projects},{headers});
  });
}
export const onRequestGet=serve;
export const onRequestPost=serve;
