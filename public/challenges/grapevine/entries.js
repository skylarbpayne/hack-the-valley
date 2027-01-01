import {detail,esc,path,month} from '../catalog.js';

export function editor(t,projects){
 const e=t.draft||t.entry||{};
 const text=(name,label,max)=>'<label>'+label+'<textarea rows="2" required maxlength="'+max+'" name="'+name+'">'+esc(e[name])+'</textarea></label>';
 return '<form id="entry" data-id="'+t.id+'"><fieldset><legend>1. Choose a Build Log project</legend>'+
 '<p>Only projects you own are listed. <a href="/me/projects/" target="_blank" rel="noopener">Create a project in a new tab</a>, then refresh this page.</p>'+
 '<label>Project<select required name="project"><option value="">Select a project</option>'+projects.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===e.project?'selected':'')+'>'+esc(p.title)+'</option>').join('')+'</select></label>'+
 text('pitch','One-sentence pitch',180)+text('tools','Tools and technologies, separated by commas',140)+'</fieldset>'+
 '<fieldset><legend>2. Show the build</legend><label>HTTPS link to a demo, repository, spreadsheet or shared file<input type="url" pattern="https://.+" required name="url" maxlength="500" value="'+esc(e.url)+'"></label>'+
 '<input type="file" id="picture" hidden accept="image/png,image/jpeg,image/webp"><button type="button" id="pick">Choose cover image</button> <small>PNG, JPEG or WebP · up to 8 MB</small>'+
 '<img id="photo" class="cover" alt="Cover preview" '+(e.cover?'src="/api/challenges?cover='+e.cover+'"':'hidden')+'></fieldset>'+
 '<fieldset><legend>3. Explain your decision</legend>'+(month==='2027-01'?
 text('summary','Which truck IDs took the detour? Explain your selection rule and how you handled refueling.',700)+
 text('outcome','How many loads qualified? Give their total value and the dollar difference from $1,268,000.',400)+
 text('tradeoff','Name one truck you sent and one you held back. What would swapping them cost or save?',400):
 text('summary','What did you decide using the data and constraints?',700)+text('outcome','What changed? Compare a number against an alternative.',400)+text('tradeoff','What did you give up?',400))+'</fieldset>'+
 '<fieldset><legend>4. Review and submit</legend><p>One entry for '+esc(t.roster.join(', '))+'. Submitting locks the roster. A revision replaces your entry and resets approval and sharing permissions. No customer or employer data.</p>'+
 '<p id="saved" role="status">'+(t.draft?'Draft saved':'Drafts save automatically.')+'</p><div class="choices"><button type="button" id="save">Save draft</button><button type="submit">Preview entry</button></div>'+
 '<div id="preview" hidden></div></fieldset></form>';
}
export function status(t){
 const e=t.entry;
 if(!e?.project)return '';
 return '<article><h3>Entry · '+esc(e.status)+'</h3><p>'+esc(e.feedback)+'</p><details><summary>Read submitted version</summary>'+detail(e)+'</details>'+
 '<p>Sharing permissions: '+e.permissions+'/'+t.roster.length+'. Publishing is optional. Everyone must agree before an admin can share the team name, cover, link and answers in the gallery and Build Log. Revoking hides this entry, not any previously public project.</p>'+
 '<button data-id="'+t.id+'" data-action="'+(e.allowed?'revoke':'consent')+'">'+(e.allowed?'Revoke permission':'Allow public sharing')+'</button>'+
 (e.status==='published'?' <a href="'+path(month)+'submissions/'+t.id+'/">View public entry</a>':'')+'</article>';
}
export function reviewCard(e){
 const b=(action,label)=>'<button data-action="'+action+'" data-at="'+e.at+'" data-id="'+e.id+'">'+label+'</button>';
 return '<article><h3>'+esc(e.name)+' · '+e.status+'</h3><p>Permissions: '+e.permissions+'/'+e.count+'</p>'+detail(e)+'<div class="choices">'+
 (e.status==='submitted'?b('approveEntry','Approve privately'):'')+
 (e.status==='approved'&&e.permissions===e.count?b('publish','Publish to Build Log'):'')+
 (e.status==='published'?b('hide','Unpublish'):'')+'</div>'+
 (['submitted','approved'].includes(e.status)?'<form data-action="changes" data-id="'+e.id+'" data-at="'+e.at+'"><label>What should the team change?<input required maxlength="400" name="feedback"></label><button>Request changes</button></form>':'')+'</article>';
}
export function bind(projects,send){
 const f=document.querySelector('#entry');
 if(!f)return;
 const el=id=>f.querySelector('#'+id),saved=el('saved'),preview=el('preview');
 const data=()=>({...Object.fromEntries(new FormData(f)),id:f.dataset.id});
 let timer,encoded='',generation=0,queue=Promise.resolve(),processing=false;
 const save=()=>{
  clearTimeout(timer);
  const g=generation,body={...data(),action:'draft',image:encoded};
  queue=queue.then(async()=>{
   if(!f.isConnected)return;
   saved.textContent='Saving…';
   try{
    const d=await send(body);
    if(g===generation){saved.textContent='Draft saved';encoded='';}
    return d.mine.draft;
   }catch(e){saved.textContent='Not saved: '+e.message;}
  });
  return queue;
 };
 function dirty(){
  preview.hidden=true;preview.replaceChildren();
  generation++;clearTimeout(timer);saved.textContent='Unsaved changes';
  timer=setTimeout(save,1000);
 }
 f.oninput=e=>{if(!['confirmed','picture'].includes(e.target.name||e.target.id))dirty()};
 f.elements.project.onchange=()=>{
  const p=projects.find(p=>p.id===f.elements.project.value);
  f.elements.url.value=p?.demo_url||p?.repo_url||'';
  f.elements.pitch.value=(p?.description||'').slice(0,180);
  dirty();
 };
 el('save').onclick=save;
 el('pick').onclick=()=>el('picture').click();
 el('picture').onchange=async()=>{
  const file=el('picture').files[0];if(!file)return;
  processing=true;clearTimeout(timer);preview.hidden=true;
  try{
   if(file.size>8388608||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error();
   const bmp=await createImageBitmap(file),c=document.createElement('canvas');
   const scale=Math.min(1,960/bmp.width,720/bmp.height);
   c.width=Math.max(1,Math.round(bmp.width*scale));c.height=Math.max(1,Math.round(bmp.height*scale));
   c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close();
   const image=c.toDataURL('image/jpeg',.72);
   if(image.length>=380000)throw Error();
   encoded=image;el('photo').src=image;el('photo').hidden=false;dirty();
  }catch{saved.textContent='Choose a smaller JPEG, PNG or WebP image.'}
  finally{processing=false;}
 };
 f.onsubmit=async ev=>{
  ev.preventDefault();ev.stopPropagation();
  if(processing||el('photo').hidden){saved.textContent='Choose a cover image first.';return;}
  const g=generation;
  const e=await save();
  if(!e||g!==generation||!f.isConnected)return;
  preview.innerHTML=detail(e)+'<label class="consent"><input type="checkbox" name="confirmed" value="yes">I checked the roster, requirements and reviewer access to the link.</label><button type="button" id="final" class="action">Submit for review</button>';
  preview.hidden=false;preview.scrollIntoView();
  el('final').onclick=()=>{
   if(!f.elements.confirmed.checked){f.elements.confirmed.focus();return;}
   send({...data(),action:'submit'});
  };
 };
}
