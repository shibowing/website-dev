// Opening film: on the left a smoke-filled building, on the right a drone flies into smoke at night. Colour fills the screen, thermal from the same seconds of each sits beside them.
import { $, reduced } from './core.js?v=9aa0d3f3';

export function initHero() {
  const v = $('#hero-vid'), th = $('#hero-th'), room = $('#hero-room'), roomTh = $('#hero-room-th'), btn = $('#hero-play'), q = new URL(import.meta.url).search, small = innerWidth <= 940; let held = reduced(), seen = true;
  if (small) v.poster = 'img/maps/hero_small.jpg' + q;
  v.src = `video/smoke${small ? '_small' : ''}.mp4${q}`; th.src = 'video/smoke_th.mp4' + q; room.src = 'video/room.mp4' + q; roomTh.src = 'video/room_th.mp4' + q;
  const run = () => { for (const m of [v, th, room, roomTh]) held || !seen ? m.pause() : m.play().catch(() => {}); btn.textContent = held ? 'Play' : 'Pause'; btn.setAttribute('aria-label', held ? 'Play the film' : 'Pause the film'); };
  btn.addEventListener('click', () => { held = !held; run(); });
  // Keep both cameras on the same moment; stop while the film is off screen.
  setInterval(() => { if (!held && seen) for (const [a, b] of [[v, th], [room, roomTh]]) if (a.readyState > 2 && b.readyState > 2) { const d = Math.abs(a.currentTime - b.currentTime); if (d > .15 && d < a.duration - .5) b.currentTime = a.currentTime; } }, 1000);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; run(); }).observe(v); run();
}
