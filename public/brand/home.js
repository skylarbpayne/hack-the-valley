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
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

preview('/api/leaderboard?limit=5', ({leaderboard}) => {
  for (const entry of leaderboard.slice(0, 5)) {
    const row = element('li');
    const initials = entry.display_name.split(/\s+/).slice(0, 2).map(part => part[0]).join('');
    const face = element('span', 'builder-face', initials);
    face.setAttribute('aria-hidden', 'true');
    if (entry.photo_url) {
      const photo = new Image();
      photo.alt = '';
      photo.onload = () => face.replaceChildren(photo);
      photo.src = entry.photo_url;
    }
    const pins = element('div', 'builder-pins');
    for (const badge of entry.badges || []) {
      const pin = element('span', badge.badge_type === 'attendance' ? 'attendance' : '', badge.name);
      if (badge.icon_url?.startsWith('/images/badges/')) {
        const icon = new Image();
        icon.alt = '';
        icon.onerror = () => icon.remove();
        icon.src = badge.icon_url;
        pin.prepend(icon);
      }
      pins.append(pin);
    }
    row.append(face, element('strong', '', entry.display_name), pins);
    document.querySelector('#regulars').append(row);
  }
});

preview('/api/blog/posts', ({posts}) => {
  const latest = posts.filter(post => post.slug && post.title)
    .sort((a,b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 3);
  if (!latest.length) return;
  document.querySelector('#field-notes').replaceChildren(...latest.map(post => {
    const link = element('a');
    link.href = '/blog/' + encodeURIComponent(post.slug) + '/';
    const cover = new Image();
    cover.alt = '';
    cover.loading = 'lazy';
    cover.referrerPolicy = 'no-referrer';
    cover.onerror = () => {
      cover.onerror = null;
      cover.src = '/images/events/2026/photos/img_9723.jpg';
    };
    cover.src = post.cover || '/images/events/2026/photos/img_9723.jpg';
    link.append(cover);
    if (post.date) {
      const date = new Date(post.date + 'T00:00:00');
      const stamp = element('time', 'note-date', date.toLocaleDateString('en-US', {dateStyle:'medium'}));
      stamp.dateTime = post.date;
      link.append(stamp);
    }
    link.append(element('h3', '', post.title));
    return link;
  }));
});

document.getElementById('offer-help').addEventListener('click', () => {
  const heading = document.getElementById('help-title');
  heading.focus({preventScroll:true});
  heading.scrollIntoView({block:'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
});
