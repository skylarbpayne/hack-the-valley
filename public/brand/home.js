// Independent public previews: retain working links if any feed is unavailable.
async function preview(path, render) {
  try {
    const response = await fetch(path);
    if (response.ok) render(await response.json());
  } catch { /* The static page remains navigable. */ }
}
preview('/api/events', ({events}) => {
  const next = events.filter(e => e.status === 'open' && (!e.ends_at || Date.parse(e.ends_at) > Date.now()))
    .sort((a,b) => (Date.parse(a.starts_at) || Infinity) - (Date.parse(b.starts_at) || Infinity))[0];
  if (!next) return;
  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.textContent = 'Registration open';
  const title = document.createElement('strong');
  title.textContent = next.title;
  const details = document.createElement('p');
  const when = next.starts_at && new Date(next.starts_at).toLocaleString('en-US', {
    timeZone: 'America/Los_Angeles', weekday:'long', month:'long', day:'numeric',
    hour:'numeric', minute:'2-digit', timeZoneName:'short'
  });
  details.textContent = [when,next.venue_name,next.venue_address].filter(Boolean).join(' · ');
  document.querySelector('#next-session').replaceChildren(tag,title,details);
  const action = document.querySelector('#seat');
  action.href = '/events/' + encodeURIComponent(next.slug) + '#signup';
  action.textContent = 'Save a seat';
  action.hidden = false;
});
preview('/api/projects', ({projects}) => {
  for (const project of projects.slice(0,4)) {
    const link = document.createElement('a');
    link.href = project.public_url?.startsWith('/projects/') ? project.public_url : '/projects/';
    const media = window.civicProjectMedia(project);
    if (media?.kind === 'image') {
      const img = new Image();
      img.alt = media.alt || '';
      img.loading = 'lazy';
      img.src = media.url;
      link.append(img);
    }
    link.append(project.title);
    document.querySelector('#builds').append(link);
  }
});
preview('/api/leaderboard?limit=5', ({leaderboard}) => {
  for (const entry of leaderboard) {
    const item=document.createElement('span');
    if (entry.photo_url) {
      const photo=new Image(32,32);
      photo.alt=''; photo.className='portrait'; photo.src=entry.photo_url;
      item.append(photo);
    }
    item.append(entry.display_name);
    document.querySelector('#regulars').append(item);
  }
});
