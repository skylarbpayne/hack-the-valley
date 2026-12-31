const dialog=document.querySelector('#share-photo');
const find=s=>dialog.querySelector(s);
const file=find('input'), preview=find('img'), pick=find('.pick-event'), send=find('.send-event'), cancel=find('.cancel-event'), status=find('[role=status]');
let params, busy=false;
document.querySelector('#attendance-list').addEventListener('click',e=>{
  const button=e.target.closest('[data-session]');
  if (!button) return;
  params=new URLSearchParams({date:button.dataset.session,event:button.dataset.event,action:'submit'});
  find('#share-date').textContent=button.closest('li').querySelector('div').textContent+' · '+button.closest('li').querySelector('span').textContent;
  file.value=''; preview.hidden=send.hidden=true;
  pick.hidden=false; pick.textContent='Select photo'; cancel.textContent='Cancel'; status.textContent='';
  dialog.showModal();
});
function lock(state) {
  busy=state;
  for (const b of [pick,send,cancel]) b.disabled=state;
}
dialog.oncancel=e=>{if(busy)e.preventDefault()};
cancel.onclick=()=>dialog.close();
pick.onclick=()=>file.click();
const canvas=document.createElement('canvas');
const ctx=canvas.getContext('2d',{alpha:false});
file.onchange=async()=>{
  const image=file.files[0];
  if (!image) return;
  lock(true); preview.hidden=send.hidden=true;
  try {
    if (!['image/jpeg','image/png','image/webp'].includes(image.type)||image.size>15000000) throw Error();
    const bitmap=await createImageBitmap(image);
    const scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
    preview.src=canvas.toDataURL();preview.hidden=send.hidden=false;
    status.textContent='';pick.textContent='Change photo';
  } catch {status.textContent='Select a JPEG, PNG or WebP up to 15 MB.';}
  finally {lock(false);}
};
send.onclick=async()=>{
  lock(true);status.textContent='Sending…';
  try {
    params.set('w',canvas.width); params.set('h',canvas.height);
    const response=await fetch('/api/event-review?'+params,{method:'POST',body:ctx.getImageData(0,0,canvas.width,canvas.height).data});
    const result=await response.json();
    if(!response.ok || !result.pending) throw Error(result.error || 'Upload not confirmed.');
    send.hidden=pick.hidden=true;cancel.textContent='Done';status.textContent='Sent for review. Your photo is not public.';
  } catch(error){status.textContent=error.message;}
  finally {lock(false);cancel.focus();}
};
