// Only use supplied screenshots for the matching historical project.
window.civicProjectMedia = function (project) {
  if (project.hero_media?.url) return project.hero_media;
  if (project.event_slug !== 'hack-the-valley-2026' ||
      !['techpath-kern', 'valley-sat-prep'].includes(project.slug)) return null;
  return { kind: 'image', url: '/brand/projects/' + project.slug + '.png', alt: project.title + ' screenshot' };
};
