// Apply the preference before first paint, even on a deep link.
(() => {
  const root = document.documentElement;
  try {
    if (localStorage.getItem('htv_theme') === 'dark') root.dataset.theme = 'dark';
  } catch { /* Storage is optional. */ }

  document.addEventListener('DOMContentLoaded', () => {
    const links = document.querySelector('[data-participant-nav]');
    const bar = document.createElement('div');
    bar.className = 'civic-bar';
    bar.innerHTML = `<div class="civic-wrap">
      <a class="civic-brand" href="/">
        <svg width="34" height="24" viewBox="0 0 36 24" fill="none" aria-hidden="true" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
          <path stroke="var(--logo-bracket)" d="M9 4L3 12L9 20 M27 4L33 12L27 20"/>
          <path stroke="var(--logo-peak)" d="M12.5 19L18 6L23.5 19"/>
        </svg>
        <span>Hack the Valley<small>Bakersfield · Kern County</small></span>
      </a>
      <button type="button" class="civic-mode" role="switch" aria-label="Dark mode" aria-checked="false">
        <span aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>
            <path class="moon" d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>
          </svg>
        </span>
      </button>
    </div>`;
    const toggle = bar.querySelector('button');
    function refresh() {
      toggle.setAttribute('aria-checked', String(root.dataset.theme === 'dark'));
    }
    refresh();
    toggle.onclick = () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('htv_theme', root.dataset.theme); } catch {}
      refresh();
    };
    if (links) {
      const previous = links.closest('nav') || links.closest('header');
      const nav = document.createElement('nav');
      nav.setAttribute('aria-label', 'Participant');
      links.className = 'civic-links';
      const home = document.createElement('a');
      home.href = '/';
      home.textContent = 'Home';
      if (location.pathname === '/') home.setAttribute('aria-current', 'page');
      links.prepend(home);
      const challenges=document.createElement('a');
      challenges.href='/challenges/';
      challenges.textContent='Challenges';
      if(location.pathname.startsWith('/challenges/')) challenges.setAttribute('aria-current','page');
      (links.querySelector('[data-nav-link="events"]') || home).after(challenges);
      const community = links.querySelector('[data-nav-link="leaderboard"]');
      if (community) community.textContent = 'Community';
      links.insertAdjacentHTML('beforeend', '<a href="/me/projects/">Share a build</a>');
      nav.append(links);
      toggle.before(nav);
      if (previous) (previous.closest('header.sticky') || previous).remove();
      bar.classList.add('participant');
    }
    document.body.prepend(bar);
  });
})();

// Delegation covers project cards and CRM forms rendered after page load.
function showSelection(input) {
  const names = input.closest('.civic-files')?.querySelector('.file-names');
  if (names) names.textContent = Array.from(input.files, file => file.name).join(' · ');
}
document.addEventListener('input', event => {
  if (event.target.matches('.civic-files input[type=file]')) showSelection(event.target);
});
document.addEventListener('reset', event => {
  queueMicrotask(() => event.target.querySelectorAll('.civic-files input[type=file]').forEach(showSelection));
});
