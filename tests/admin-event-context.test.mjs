import test from 'node:test';
import assert from 'node:assert/strict';
import { requestedInstance, forInstance, eventLinks, eventLabel, renderContext } from '../public/admin-event-context.js';
import { scopeCampaigns, connectionLabel } from '../public/admin-sponsorships.js';

const events = ['first', 'second', 'empty'].map(id => ({ id, title: 'Same series', starts_at: null }));
const campaigns = [null, 'first', 'second', 'second'].map((event_instance_id, index) => ({ id: String(index), event_instance_id }));
const motions = campaigns.map(row => ({ campaign_id: row.id }));

test('every event link round-trips the exact instance and rejects ambiguous parameters', () => {
  const id = 'winter #2&x=foo';
  assert.deepEqual(Object.keys(eventLinks(id)), ['Event', 'Planning', 'Sponsorships', 'Budget']);
  for (const href of Object.values(eventLinks(id))) {
    assert.equal(requestedInstance(new URL(href, 'https://example.org').search), id);
  }
  assert.equal(requestedInstance(''), null);
  assert.throws(() => requestedInstance('?instance_id='));
  assert.throws(() => requestedInstance('?instance_id=first&instance_id=second'));
});

test('undated occurrences are distinguishable; plan and budget never fall back to first row', () => {
  assert.match(eventLabel(events[0]), /Date TBD/);
  assert.notEqual(eventLabel(events[0]), eventLabel(events[1]));
  const rows = campaigns.slice(1, 3);
  assert.deepEqual(forInstance(rows, 'second'), [rows[1]]);
  assert.deepEqual(forInstance(rows, 'empty'), []);
  assert.deepEqual(forInstance(rows, null), rows);
});

test('multiple linked campaigns keep only their own outreach, including when empty', () => {
  const scope = id => scopeCampaigns(campaigns, motions, events, id);
  assert.deepEqual(scope('second'), { campaigns: campaigns.slice(2), motions: motions.slice(2), event: events[1] });
  assert.deepEqual(scope('empty'), { campaigns: [], motions: [], event: events[2] });
  assert.throws(() => scope('missing'), /unavailable/);
  assert.deepEqual(scope(null), { campaigns, motions, event: null });
  assert.match(connectionLabel(campaigns[0], events), /Standalone/);
  assert.match(connectionLabel(campaigns[1], []), /unavailable/);
});

test('sponsorship-only roles get context but no admin links', t => {
  const nodes = [];
  globalThis.document = { querySelector: () => ({ replaceChildren() { nodes.length = 0; }, append(node) { nodes.push(node); } }), createElement: () => ({ style: {} }) };
  t.after(() => { delete globalThis.document; });
  renderContext(events[0], 'Sponsorships', false);
  assert.deepEqual(nodes.map(node => node.textContent), [eventLabel(events[0])]);
  renderContext(events[0], 'Sponsorships', true);
  assert.deepEqual(nodes.slice(1).map(node => node.href), ['/admin?instance_id=first#events', '/admin/planning/?instance_id=first', '/admin/budgets/?instance_id=first']);
});
