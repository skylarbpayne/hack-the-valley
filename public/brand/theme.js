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
      <button type="button" class="civic-mode"></button>
    </div>`;
    const toggle = bar.querySelector('button');
    function refresh() {
      toggle.textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode';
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
