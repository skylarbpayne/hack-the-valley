import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { decorateBadge } from '../functions/_lib/domain/badges.js';

test('the next pin is counted by session and never repeated in the guide', () => {
  const html = readFileSync(new URL('../public/me/index.html', import.meta.url), 'utf8');
  const elements = {};
  const render = runInNewContext(html.slice(html.indexOf('const pinGuide'), html.indexOf('async function jsonFetch')) + 'renderBadges',
    { $: id => elements[id] ??= {}, escapeHtml: String });
  const visit = {event_type:'checked_in',event_instance_id:'a'};
  render([decorateBadge({slug:'first-attendance'})],[visit,visit,{event_type:'rsvp',event_instance_id:'b'}]);
  assert.match(elements['next-pin'].innerHTML,/Repeat Attendee/);
  assert.doesNotMatch(elements['locked-pins'].innerHTML,/Repeat Attendee|2026|First Attendance/);
  assert.match(elements['locked-pins'].innerHTML,/Room Regular/);
  assert.equal(decorateBadge({slug:'attended-hack-hours',name:'Hack Hours Regular'}).name,'Hack Hours Attendee');
});
