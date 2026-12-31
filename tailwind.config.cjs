// Existing templates use bc-* utility names. Resolve those to civic roles.
module.exports = {
  content: ['./public/**/*.{html,js}', './worker.js', './functions/_shared/blog-page.js'],
  theme: { extend: { colors: {
    'bc-dark': 'var(--bg)', 'bc-navy': 'var(--surface)', 'bc-cyan': 'var(--civic)',
    'bc-blue': 'var(--civic)', 'bc-orange': 'var(--civic)', 'bc-purple': 'var(--civic)'
  } } }
};
