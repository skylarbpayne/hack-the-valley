const covers = new Map(Object.entries({
  "project-spotlight-scaleuptime": "/api/email-images/img_dd6fa4a9b05864a9.png",
  "every-blink-was-a-click": "https://relay.warpfield.me/prototype.jpg",
  "community-update-techpath-kern-what-s-next-and-hack-hours": "/brand/projects/techpath-kern.png",
  "project-spotlight-newgen-inspection-scheduler": "/images/blog/newgen-inspection-scheduler/dashboard.png",
  "project-spotlight-continuum": "/images/blog/continuum/capture-and-library.png",
  "welcome-to-the-hack-the-valley-blog": "/images/events/2026/photos/img_9824.jpg"
}));
export function cover(slug) {
  return covers.get(slug) || '/images/events/2026/photos/img_9723.jpg';
}
