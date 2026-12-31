window.setupDoor = function (api, selection) {
  document.querySelector('#show-door').onclick = async () => {
    const panel = document.querySelector('#door');
    const label = panel.querySelector('p');
    const image = panel.querySelector('img');
    image.hidden = true;
    label.textContent = 'Getting check-in code…';
    panel.showModal();
    try {
      const data = await api('/api/door',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(selection())});
      label.textContent = data.title+' · '+new Date(data.start).toLocaleString('en-US',{timeZone:'America/Los_Angeles',dateStyle:'medium',timeStyle:'short'})+' PT';
      image.src = data.image;
      image.hidden = false;
    } catch (error) { label.textContent = error.message; }
  };
};
