// Only concrete instance IDs establish context. Never infer it from a series, date or list order.
export function requestedInstance(search) {
  const ids = new URLSearchParams(search).getAll('instance_id');
  if (!ids.length) return null;
  if (ids.length !== 1 || !ids[0].trim()) throw new Error('Invalid event link. Choose an event again.');
  return ids[0];
}

export function forInstance(rows, id) {
  return id === null ? rows : rows.filter(row => row.event_instance_id === id);
}

export function eventLinks(id) {
  const query = `?instance_id=${encodeURIComponent(id)}`;
  return { Event: `/admin${query}#events`, Planning: `/admin/planning/${query}`,
    Sponsorships: `/admin-sponsorships${query}`, Budget: `/admin/budgets/${query}` };
}

export function eventLabel(event) {
  const date = event.starts_at ? new Date(event.starts_at).toLocaleString() : 'Date TBD';
  return `${event.title || event.event_slug} · ${date} · ${event.id.slice(-8)}`;
}

export function renderContext(event, current, admin = true) {
  const nav = document.querySelector('#event-context');
  nav.replaceChildren();
  if (!event) return;
  const title = document.createElement('strong');
  title.textContent = eventLabel(event);
  nav.append(title);
  if (!admin) return;
  for (const [name, href] of Object.entries(eventLinks(event.id))) {
    if (name === current) continue;
    const link = document.createElement('a');
    link.href = href;
    link.textContent = name;
    link.style.cssText = 'margin-left:1rem;text-decoration:underline;font-weight:bold';
    nav.append(link);
  }
}
