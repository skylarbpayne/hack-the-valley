const editor = document.querySelector('#portrait');
const file = editor.querySelector('input');
const preview = editor.querySelector('img');
const save = editor.querySelector('[type=submit]');
const remove = editor.querySelector('[type=button]');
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
    preview.hidden = remove.hidden = !token;
    if (token) preview.src='/api/photo?id='+token;
    else preview.removeAttribute('src');
    save.disabled = true;
    file.value = '';
    message.textContent = action ? (token?'Public photo saved.':'Photo removed.') : '';
  } catch { message.textContent='Could not update photo. Check your connection and sign in again.'; }
  finally { editor.disabled=false; }
}
file.onchange = async () => {
  save.disabled=true;
  const image=file.files[0];
  if (!image) return;
  file.disabled=true;
  try {
    if (image.size>10000000 || !['image/jpeg','image/png','image/webp'].includes(image.type)) throw Error();
    const bitmap=await createImageBitmap(image);
    const size=Math.min(bitmap.width,bitmap.height);
    ctx.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,128,128);
    bitmap.close();
    preview.src=canvas.toDataURL();
    preview.hidden=save.disabled=false;
    message.textContent='Preview only. Publish to make this photo public.';
  } catch { message.textContent='Choose a JPEG, PNG or WebP under 10 MB.'; }
  finally { file.disabled=false; }
};
save.onclick=()=>update('save');
remove.onclick=()=>update('remove');
update();
