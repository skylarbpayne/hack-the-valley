const editor = document.querySelector('#portrait');
const file = editor.querySelector('input');
const preview = editor.querySelector('img');
const pick = editor.querySelector('#pick-photo');
const save = editor.querySelector('#publish-photo');
const cancel = editor.querySelector('#cancel-photo');
const remove = editor.querySelector('#remove-photo');
let saved = null;
function display(draft = null) {
  file.value = '';
  preview.hidden = !(saved || draft);
  if (draft || saved) preview.src = draft || '/api/photo?id=' + saved;
  else preview.removeAttribute('src');
  pick.querySelector('span').textContent = saved ? 'Change photo' : 'Add photo';
  save.hidden = cancel.hidden = !draft;
  pick.hidden = Boolean(draft);
  remove.hidden = Boolean(draft || !saved);
}
pick.onclick = () => file.click();
cancel.onclick = () => { display(); message.textContent = ''; pick.focus(); };
const message = editor.querySelector('[role=status]');
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 128;
const ctx = canvas.getContext('2d',{alpha:false});
async function update(action) {
  editor.disabled = true;
  try {
    const response = await fetch('/api/photo'+(action==='remove'?'?remove=1':''), action ? {
      method:'POST',body:action==='save'?ctx.getImageData(0,0,128,128).data:null
    } : {});
    if (!response.ok) throw Error();
    const {token} = await response.json();
    saved = token;
    display();
    message.textContent = action ? (token?'Public photo saved.':'Photo removed.') : '';
  } catch { message.textContent='Could not update photo. Check your connection and sign in again.'; }
  finally { editor.disabled=false; if (action && !pick.hidden) pick.focus(); }
}
file.onchange = async () => {

  const image=file.files[0];
  if (!image) return;
  editor.disabled=true;
  try {
    if (image.size>10000000 || !['image/jpeg','image/png','image/webp'].includes(image.type)) throw Error();
    const bitmap=await createImageBitmap(image);
    const size=Math.min(bitmap.width,bitmap.height);
    ctx.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,128,128);
    bitmap.close();
    display(canvas.toDataURL());
    message.textContent='Preview only. Publish to save this crop.';
  } catch { message.textContent='Choose a JPEG, PNG or WebP under 10 MB.'; }
  finally { editor.disabled=false; if (!save.hidden) save.focus();; }
};
save.onclick=()=>update('save');
remove.onclick=()=>update('remove');
update();
