import {editor,status,reviewCard,bind} from './entries.js';
import {catalog,path,month,date} from '../catalog.js';
let projects=[];
const base=path(month);
const review=location.search==='?review'||location.pathname.includes('/review');
const box=document.querySelector('#workspace'), heading=document.querySelector('#heading');
const feedback=document.querySelector('#feedback'), refresh=document.querySelector('#refresh');
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const field=(name,label,max,value='',type='text')=>'<label>'+label+'<input required type="'+type+'" name="'+name+'" maxlength="'+max+'" value="'+esc(value)+'"></label>';
const btn=(action,label,id='',target='',primary=false)=>'<button type="button" data-action="'+action+'" data-id="'+id+'" data-target="'+target+'" class="'+(primary?'action':'secondary')+'">'+label+'</button>';
const form=(action,label,fields,id='')=>'<form data-action="'+action+'" data-id="'+id+'">'+fields+'<button class="action">'+label+'</button></form>';
const details=(title,body)=>'<details><summary>'+title+'</summary>'+body+'</details>';
let revision,busy=false;

function lobby(data){
  const {teams,skills}=data;
  return '<p>Choose solo, start a team or find an open spot. Use a short description, not your real name or contact details. Other signed-in participants can see listings.</p>'+
    '<div class="choices">'+btn('solo','Build solo')+btn('new','Start a team','','',true)+btn('find','Find a team')+'</div>'+
    '<div id="create" hidden>'+form('start','Create team',field('name','Team name',42)+field('brief','What are you building? Include roles and remote availability.',180))+'</div>'+
    '<h3 id="open" tabindex="-1">Open teams · '+teams.length+'</h3>'+
    (teams.map(t=>'<article><strong>'+esc(t.name)+' · '+t.count+'/4</strong><p>'+esc(t.brief)+'</p>'+
      (t.invited?'<div class="choices">'+btn('accept','Accept invitation',t.id,'',true)+btn('decline','Decline',t.id)+'</div>':
       t.requested?btn('cancel','Cancel request',t.id):
       details('Request to join',form('request','Send request',field('pitch','What can you contribute? One pending request at a time.',100),t.id)))+'</article>').join('')||'<p>No teams recruiting yet. Start one or let a lead find you.</p>')+
    '<h3>Looking for teammates?</h3><p>Opt in to appear to recruiting leads under a builder number. Come back here to check invitations.</p>'+
    form('list',skills?'Update listing':'List me',field('skills','Skills, what you want to learn and availability',140,skills))+
    (skills?btn('unlist','Remove listing and cancel pending matches'):'');
}

function workspace(t,people,active){
  const controls=(a,label,k)=>btn(a,label,t.id,k);
  const entry=status(t);
  let html='<p>'+esc(t.brief)+'</p><p>'+t.roster.map((name,i)=>esc(name)+(i===0?' (lead)':'')).join(' · ')+'</p>'+entry;
  if(!active)return html;
  if(!t.solo){
    html+='<article><h3>Team notes</h3><p>Visible to current and future teammates. Keep personal details out. Refresh for new notes.</p>'+
      t.notes.map(n=>'<p><strong>'+esc(n.by)+'</strong> '+esc(n.text)+'</p>').join('')+
      form('note','Post note',field('text','Plan the next step',240),t.id)+'</article>';
    if(t.lead && !t.entry && t.roster.length<4){
      html+='<article><h3>Recruiting · '+t.roster.length+'/4</h3>'+controls('toggle',t.open?'Close recruiting':'Reopen recruiting');
      if(t.open){
        html+='<h3>Join requests · '+t.requests.length+'</h3>'+t.requests.map(p=>'<p>'+esc(p.alias)+' · '+esc(p.pitch)+'</p><div class="choices">'+controls('approve','Approve',p.key)+controls('reject','Decline',p.key)+'</div>').join('');
        html+='<h3>Available builders · '+people.length+'</h3>'+people.map(p=>'<p>'+esc(p.alias)+' · '+esc(p.skills)+'</p>'+(p.invited?'Invitation pending':controls('invite','Invite',p.key))).join('');
      }
      html+='</article>';
    }
  }
  if(t.lead)html+=editor(t,projects);
  else html+='<p>Your lead submits one entry for the whole team.</p>';
  return html+(t.entry?t.lead?controls('withdraw','Withdraw submission'):'':controls('leave',t.solo?'Leave challenge':'Leave team'));
}
async function load(input){
  if(busy){
    if(input?.action==='draft')throw Error('Busy. Save again.');
    return;
  }
  busy=true;
  feedback.textContent='';
  try{

    const r=await fetch('/api/grapevine?month='+month+(review?'&review':''),input?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,revision})}:{cache:'no-store'});
    if(r.status===401){
      if(!document.querySelector('#rules a[href$="/teams/"]')&&!review)heading.textContent='Challenge closed';
      box.innerHTML='<a class="action" href="/login/?next=' +encodeURIComponent(location.pathname)+'">Sign in to view your team or enter</a>';
      return;
    }
    const d=await r.json();
    if(!r.ok)throw Error(d.error||'Please refresh.');
    revision=d.revision;
    if(input?.action==='draft')return d;
    if(review){
      heading.textContent='Submitted entries · '+d.entries.length;
      box.innerHTML=d.entries.map(reviewCard).join('')||'No entries awaiting review.';
      return;
    }
    projects=d.projects;
    heading.textContent=d.mine?.name||(d.active?'Join the challenge':'Challenge closed');
    box.innerHTML=(d.alias?'<p class="stamp">You are '+esc(d.alias)+'</p>':'')+
      (!d.active?'<p>This round is closed.</p>':'')+
      (d.mine?workspace(d.mine,d.people,d.active):d.active?lobby(d):'');
    bind(projects,load);
    if(!input && /\/(teams|submit)\/?$/.test(location.pathname)) (document.querySelector('#entry')||heading).scrollIntoView();
    if(input){
      feedback.textContent=({request:'Request sent. Refresh to check the response.',list:'Listed for team invitations.',submit:'Submitted for review. Sharing is off by default.',note:'Note posted.'})[input.action]||'Saved.';
      heading.focus();
      heading.scrollIntoView({block:'center'});
    }
  }catch(err){if(input?.action==='draft')throw err;if(!input)box.replaceChildren();feedback.textContent=err.message;feedback.scrollIntoView({block:'center'});}
  finally{busy=false;}
}
refresh.onclick=()=>load();
box.addEventListener('submit',e=>{
  e.preventDefault();
  load({...e.target.dataset,...Object.fromEntries(new FormData(e.target))});
});
box.addEventListener('click',e=>{
  const b=e.target.closest('button[data-action]');
  if(!b)return;
  const a=b.dataset.action;
  if(a==='new'){
    const c=box.querySelector('#create');c.hidden=false;c.querySelector('input').focus();return;
  }
  if(a==='find'){const h=box.querySelector('#open');h.focus();h.scrollIntoView({block:'center'});return;}
  if(a==='leave'&&!confirm('Leave this team? Leadership passes to the next member. An empty team is removed.'))return;
  if(a==='withdraw'&&!confirm('Withdraw this entry for everyone?'))return;
  if(a==='toggle'&&b.textContent.startsWith('Close')&&!confirm('Close recruiting and clear all pending matches?'))return;
  load({...b.dataset});
});

async function init(){
 const m=(await catalog()).find(x=>x.month===month);
 if(!m)throw Error('Challenge not found.');
 document.title=m.title+' | HTV Challenges';
 if(month!=='2027-01'){
   document.querySelector('#brief').innerHTML='<p class="stamp">'+date(month)+'</p><h1>'+esc(m.title)+'</h1><p>'+esc(m.brief)+'</p><a href="'+esc(m.dataset)+'">Download data</a>';
 }
 document.querySelector('#rules').innerHTML=(month==='2027-01'?'':'<h2>What to submit</h2><p>'+esc(m.requirements)+'</p><p>Choose an existing project or create one. Include a pitch, cover, tools, and a working HTTPS link. A shared spreadsheet is fine. Your lead submits once for up to four people. Public sharing is optional.</p>')+
 '<p>'+m.participants+' participants · '+m.teamCount+' entries started · '+(m.open?month==='2027-01'?'Open':'Open until '+new Date(Date.parse(m.closes)-60000).toLocaleString('en-US',{timeZone:'America/Los_Angeles'})+' Pacific':'Closed')+'</p>'+
 '<div class="choices"><a href="/challenges/">All challenges</a><a href="'+base+'submissions/">Published projects ('+m.projects.length+')</a>'+(m.open?'<a href="'+base+'teams/">Teams</a><a href="'+base+'submit/">Submit</a>':'')+'</div>';
 await load();
}
init().catch(e=>box.textContent=e.message);
