export const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const parts=location.pathname.split('/');
export const month=/^\d{4}$/.test(parts[2])?parts[2]+'-'+parts[3]:'2027-01';
export const path=m=>'/challenges/'+m.replace('-','/')+'/';
export const date=m=>new Date(m+'-01T12:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'America/Los_Angeles'});
export function detail(e){
  return '<article><h3>'+esc(e.title)+'</h3><p>'+esc(e.pitch)+'</p><img class="cover" alt="Project cover" src="/api/challenges?cover='+e.cover+'"><p><strong>Built with:</strong> '+esc(e.tools)+'</p>'+
    ['Decision','Measured result','Trade-off'].map((label,i)=>'<h3>'+label+'</h3><p>'+esc([e.summary,e.outcome,e.tradeoff][i])+'</p>').join('')+
    '<p><a href="'+esc(e.url)+'" rel="noopener noreferrer nofollow" target="_blank">Open project (external)</a></p></article>';
}
export async function catalog(){
  const response=await fetch('/api/challenges',{cache:'no-store'});
  if(!response.ok)throw Error('Unable to load challenges.');
  return (await response.json()).months;
}
function card(m){
  const url=path(m.month);
  return '<article><p class="stamp">'+date(m.month)+' · '+esc(m.industry)+'</p><h3><a href="'+url+'">'+esc(m.title)+'</a></h3><p>'+esc(m.brief)+'</p><div class="choices"><a class="action" href="'+url+'">'+(m.open?'View challenge':'Read original brief')+'</a><a href="'+url+'submissions/">Published projects ('+m.projects.length+')</a></div></article>';
}
async function render(root){
  const months=await catalog();
  if(!parts[2]){
    root.innerHTML='<h1>Monthly challenges</h1><p>Take on a Kern County industry problem. Build solo or find teammates online.</p><h2>Open now</h2>'+
      (months.filter(m=>m.open).map(card).join('')||'<p>No challenge open right now.</p>')+
      '<h2>Past challenges</h2>'+(months.filter(m=>!m.open).map(card).join('')||'<p>January is our first round. Its brief and published projects will stay here when it closes.</p>');
    return;
  }
  const m=months.find(m=>m.month===month);
  if(!m)throw Error('Challenge not found.');
  const base=path(month);
  root.innerHTML='<a href="'+base+'">'+esc(m.title)+'</a> · '+date(month);
  if(parts[5]){
    const e=m.projects.find(e=>e.slug===parts[5]);
    if(!e)throw Error('This entry is not public.');
    document.title=e.title+' | Hack the Valley';
    root.innerHTML+='<h1>'+esc(e.title)+'</h1><p>'+esc(e.team_name)+' · '+e.contributors+' contributor(s)</p>'+
      detail({...e,title:'Project overview',pitch:e.description,tools:e.tracks.join(', '),url:e.demo_url,cover:e.hero_media.url.split('=')[1]})+
      '<a href="'+base+'submissions/">All published projects</a>';
    return;
  }
  root.innerHTML+='<h1>Published projects</h1><div class="gallery">'+(m.projects.map(e=>'<article><a href="'+e.public_url+'"><img class="cover" alt="" src="'+e.hero_media.url+'"><h3>'+esc(e.title)+'</h3></a><p>'+esc(e.description)+'</p><small>'+esc(e.team_name)+'</small></article>').join('')||'<p>No public entries yet. Teams can choose to keep their submissions private.</p>')+'</div>';
}
const root=document.querySelector('#catalog');
if(root)render(root).catch(e=>root.textContent=e.message);
