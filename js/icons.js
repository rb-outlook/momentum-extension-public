// Small stroke icons (inherit currentColor).
const svg = (body, size = 18) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
const MOON = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';
const CLOUD = '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 11 3.5 3.5 0 0 0 7 18z"/>';

export const ICONS = {
  sun: svg(SUN, 22),
  moon: svg(MOON, 22),
  cloud: svg(CLOUD, 22),
  partly: svg('<path d="M8 3v1.5M3.5 8H2M4.2 4.2l1 1M12.3 4.2l-1 1"/><path d="M5.5 10.5A3.5 3.5 0 0 1 11.6 7"/><path d="M9 20h8a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8 14a3 3 0 0 0 1 6z"/>', 22),
  rain: svg(CLOUD.replace("18h10", "15h10").replace("7 18z", "7 15z") + '<path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2"/>', 22),
  snow: svg(CLOUD.replace("18h10", "15h10").replace("7 18z", "7 15z") + '<path d="M8 19h.01M12 20h.01M16 19h.01M10 22h.01M14 22h.01"/>', 22),
  storm: svg(CLOUD.replace("18h10", "15h10").replace("7 18z", "7 15z") + '<path d="M13 16l-2 3h3l-2 3"/>', 22),
  fog: svg('<path d="M4 9h16M3 13h18M5 17h14"/>', 22),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  links: svg('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  refresh: svg('<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>', 14),
  check: svg('<path d="M5 12l5 5L20 7"/>', 14),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>', 14),
  video: svg('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>', 14),
  pencil: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>', 14),
};
