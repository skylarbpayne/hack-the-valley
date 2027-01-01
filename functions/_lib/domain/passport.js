// Pure projection over server-verified, current (not superseded) evidence.
// Never use client assertions or this display summary to authorize a prize.
const categories = ['show-up', 'build', 'help', 'follow-through'];
const pacific = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit'
});
function monthOf(date) {
  const parts = pacific.formatToParts(date);
  return ['year','month'].map(key => parts.find(p => p.type === key).value).join('-');
}

export function passportSummary(memberId, events, asOf = new Date()) {
  if (!memberId) throw new Error('Member required');
  const month = monthOf(asOf);
  const credited = new Set();
  const seen = new Set();
  for (const event of events) {
    if (event.memberId !== memberId || event.status !== 'verified' ||
        !event.actionId || !categories.includes(event.category)) continue;
    const when = Date.parse(event.occurredAt);
    if (!Number.isFinite(when) || when > asOf.getTime() || monthOf(when) !== month) continue;
    if (seen.has(event.actionId)) continue;
    seen.add(event.actionId);
    credited.add(event.category);
  }
  const stamps = categories.filter(key => credited.has(key));
  return { month, stamps, remaining: Math.max(0, 2 - stamps.length), complete: stamps.length >= 2 };
}
