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
  const entry=t.entry?'<article><strong>Submitted · '+esc(new Date(t.entry.at).toLocaleString())+'</strong><p>'+esc(t.entry.summary)+'</p><p>'+esc(t.entry.url)+'</p></article>':'';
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
  if(t.lead)html+='<article><h3>Your entry</h3><p>One entry for the whole roster. Submitting ends recruitment and locks the roster until you withdraw. Only your team and HTV reviewers can see the entry.</p>'+
    form('submit',t.entry?'Update entry':'Submit project',field('url','Demo or repo (HTTPS)',500,t.entry?.url,'url')+'<label>Which decision changed and why?<textarea name="summary" required maxlength="400">'+esc(t.entry?.summary)+'</textarea></label>',t.id)+'</article>';
  else html+='<p>Your lead submits one entry for the whole team.</p>';
  return html+(t.entry?t.lead?controls('withdraw','Withdraw submission'):'':controls('leave',t.solo?'Leave challenge':'Leave team'));
}
async function load(input){
  if(busy)return;
  busy=true;
  feedback.textContent='';
  try{
    const review=location.search==='?review';
    const r=await fetch('/api/grapevine'+(review?'?review':''),input?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,revision})}:{cache:'no-store'});
    if(r.status===401){
      box.innerHTML='<a class="action" href="/login/?next=/challenges/grapevine/">Sign in to join or build solo</a>';
      return;
    }
    const d=await r.json();
    if(!r.ok)throw Error(d.error||'Please refresh.');
    if(review){
      heading.textContent='Submitted entries · '+d.entries.length;
      box.innerHTML=d.entries.map(e=>'<article><h3>'+esc(e.name)+'</h3><p>'+esc(e.roster.join(' · '))+'</p><p>'+esc(e.summary)+'</p><p>'+esc(e.url)+'</p></article>').join('');
      return;
    }
    revision=d.revision;
    heading.textContent=d.mine?.name||'Join the challenge';
    box.innerHTML=(d.alias?'<p class="stamp">You are '+esc(d.alias)+'</p>':'')+
      (!d.active?'<p>This round is closed.</p>':'')+
      (d.mine?workspace(d.mine,d.people,d.active):d.active?lobby(d):'');
    if(input){
      feedback.textContent=({request:'Request sent. Refresh to check the response.',list:'Listed for team invitations.',submit:'Entry saved.',note:'Note posted.'})[input.action]||'Saved.';
      heading.focus();
      heading.scrollIntoView({block:'center'});
    }
  }catch(err){if(!input)box.replaceChildren();feedback.textContent=err.message;feedback.scrollIntoView({block:'center'});}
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
load();
