{
  const now = Date.now();
  const left = Date.parse('2027-02-01T08:00Z') - now;
  const panel = document.getElementById('freight');
  if (panel) panel.hidden = now < Date.parse('2027-01-01T08:00Z') || left <= 0;
  const deadline = document.getElementById('deadline');
  if (deadline) deadline.textContent = left <= 0 ? 'Submissions closed' :
    'Due Jan 31, 2027 · 11:59 PM Pacific';
}
