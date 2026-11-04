// Live guided tours. Each demo plays its steps through its own real controls, so what you watch is what you can drag.
// Touching a control hands the demo to you until you scroll away; only the Animation switch turns a tour off for good.
import { $, $$ } from './core.js?v=9aa0d3f3';

const click = sel => ['c', sel], slide = (id, to) => ['s', id, to], val = (id, to) => ['v', id, to];
const STORIES = {
  'demo-time': [
    ['The run plays at 6× speed: both cameras, the path, and each camera’s share and weight', 29, [val('t-scrub', 34), click('#t-play')]],
    ['Clear air', 3, [click('[data-t="60"]')]], ['Dense smoke', 4, [click('[data-t="108"]')]], ['Leaving smoke', 3, [click('[data-t="180"]')]]],
  'demo-bias': [
    ['Independent noise only: no shared error', 3.5, [click('[data-bias="0,60,120"]')]], ['Raise the shared error b', 4, [slide('b-b', .25)]],
    ['Same shared error, few measurements from the degraded camera', 3.5, [click('[data-bias="0.25,60,12"]')]], ['Add measurements from the degraded camera', 7, [slide('b-B', 240)]],
    ['Turn the degraded camera down to a quarter: the same data helps again', 6, [slide('b-u', .25)]], ['Raise the shared error further', 4, [slide('b-b', .8)]], ['Back to equal influence', 3, [click('[data-bias="0.25,60,240"]')]]],
  'demo-weights': [
    ['Paper example: RGB amplitude 0.8, thermal amplitude 0.5', 3.5, [click('#w-reset')]], ['Inspect larger errors. In (b) both cameras share one curve; in (c) they separate', 6, [slide('w-p', 3.5)]],
    ['Back inside the zone where DCS gives full weight', 3.5, [slide('w-p', .8)]], ['Raise the thermal weight', 4, [slide('w-t', 1)]], ['Healthy cameras', 2.5, [click('#w-health')]], ['Back to the paper example', 3, [click('#w-reset')]]],
  'demo-amp': [
    ['Healthy camera', 3.5, [click('[data-amp="0.35,0"]')]], ['Every error just inside the 1 px cutoff', 3.5, [click('[data-amp="0.95,100"]')]],
    ['Make the camera worse: the lowest cost slides left', 6, [slide('a-px', 5)]], ['A typical thermal camera: amplitude near 0.5', 3, [click('[data-amp="0.9,55"]')]],
    ['A stronger prior', 3.5, [slide('a-eta', 2)]], ['Back to η = 0.5, the value the paper uses', 2.5, [slide('a-eta', .5)]], ['Double the observations: a* does not move, total influence does', 2.5, [click('#a-dup')]], ['Double them again', 3, [click('#a-dup')]]],
  'demo-graph': [
    ['Thermal degraded: replay one solve under Active BA', 6.5, [click('#g-run')]], ['The same window under Passive BA', 3.5, [click('#g-mode [data-v=passive]')]], ['Back to Active BA', 3, [click('#g-mode [data-v=active]')]],
    ['Scenario: nominal', 6.5, [click('#g-scen [data-v=nominal]')]], ['Scenario: one outlier', 6.5, [click('#g-scen [data-v=outlier]')]], ['Scenario: quiet shared error', 6.5, [click('#g-scen [data-v=quiet]')]],
    ['Scenario: RGB in smoke', 6.5, [click('#g-scen [data-v=smoke]')]], ['Back to thermal degraded', 6.5, [click('#g-scen [data-v=thermal]')]]],
  'demo-solve': [
    ['Gross thermal error', 4, [click('[data-solve="4,90,30"]')]], ['Moderate error: the two cameras overlap, and Active BA sides with the wrong one', 5, [click('[data-solve="1.5,90,30"]')]], ['Balanced cameras', 4, [click('[data-solve="3,30,30"]')]],
    ['Back to the gross error, with more thermal measurements', 5, [click('[data-solve="4,90,30"]'), slide('s-nt', 300)]], ['Now start the estimate on the thermal side', 5, [click('#s-start [data-v=biased]')]],
    ['Start near the truth again', 4, [click('#s-start [data-v=truth]'), click('[data-solve="4,90,30"]')]]],
  'demo-res': [
    ['All twelve sequences: Passive BA and Active BA against the better single camera', 5, [click('#r-ds [data-v=all]')]], ['Add Joint Huber: solved camera weights, but a Huber loss', 4, [click('#r-ests [data-e=joint]')]],
    ['Back to Passive BA and Active BA', 2, [click('#r-ests [data-e=joint]')]], ['The same sequences as error in metres', 4, [click('#r-view [data-v=abs]')]],
    ['CART: error in metres', 4, [click('#r-ds [data-v=cart]')]], ['CART: fusion against the better single camera', 4, [click('#r-view [data-v=ratio]')]], ['SubT-MRS: smaller gaps, same question', 4, [click('#r-ds [data-v=subt]')]], ['Back to all twelve', 3, [click('#r-ds [data-v=all]')]]],
  'demo-gallery': [
    ['SubT 10: the smoke run from the maps above. Passive BA and Active BA against the reference, at 10× speed', 12, [click('#g-ds [data-v=subt]'), click('#g-tab [data-v=seq]'), click('.gal-card[data-s="10"]'), val('g-scrub', 25), click('#g-play')]],
    ['Colour Active BA by its error: brighter means further from the reference', 7, [click('#g-colour [data-v=err]')]], ['Colour by thermal trust: brighter means the thermal camera was turned down', 7, [click('#g-colour [data-v=trust]')]],
    ['SubT 13: the same clock for map, cameras and plots', 9, [click('#g-colour [data-v=solid]'), click('.gal-card[data-s="13"]'), val('g-scrub', 25), click('#g-play')]], ['CART D2: thermal pulls Passive BA ten times further off than RGB alone', 8, [click('#g-ds [data-v=cart]'), val('g-scrub', 4), click('#g-speed [data-v="5"]'), click('#g-play')]], ['All six SubT sequences at once', 5, [click('#g-speed [data-v="10"]'), click('#g-ds [data-v=subt]'), click('#g-tab [data-v=all]')]],
    ['EuRoC in clean air with two cameras: Active BA against Passive BA', 9, [click('#g-tab [data-v=seq]'), click('#g-ds [data-v=euroc]'), click('#g-cfg [data-v=two]'), val('g-scrub', 10), click('#g-play')]], ['The same sequence with one camera', 8, [click('#g-cfg [data-v=mono]'), val('g-scrub', 10), click('#g-play')]]],
};
const ease = x => x * x * (3 - 2 * x);

export function initAnimation(whenReady) {
  const live = [];
  Object.entries(STORIES).forEach(([id, steps]) => { const root = document.getElementById(id), head = $('h3', root), after = $(':scope > .how', root) || head;
    const sw = document.createElement('button'); sw.type = 'button'; sw.className = 'anim-switch'; sw.setAttribute('role', 'switch'); sw.innerHTML = 'Animation <span aria-hidden="true"><i></i></span>'; head.after(sw);
    const box = document.createElement('div'); box.className = 'anim-cap'; box.innerHTML = '<span class="anim-state"><i></i><b></b></span><span class="anim-txt"></span><span class="anim-bar"><i></i></span>'; after.after(box); const cap = $('.anim-txt', box), stateEl = $('.anim-state b', box), bar = $('.anim-bar i', box), total = steps.reduce((a, q) => a + q[1], 0);
    const S = { id, root, steps, sw, cap, box, stateEl, bar, total, on: true, userOff: false, seen: false, ready: false, i: -1, t: 0, slides: [], resumePlay: null };
    const setSwitch = () => { sw.setAttribute('aria-checked', S.on); mark(S); };
    // keep = true when the visitor takes over: the tour stops, but a clip that is playing carries on
    S.stopFor = (text, keep) => { S.on = false; if (!keep) pausePlayer(S); clearHot(S); setSwitch(); cap.textContent = text; };
    S.setOn = () => { S.on = true; S.userOff = false; S.i = -1; setSwitch(); };
    sw.addEventListener('click', () => { if (S.on) { S.userOff = true; S.stopFor('Animation off. Every control is yours.'); } else S.setOn(); kick(); });
    // A real press on a control hands over. Hovering does not, and the tour's own clicks never fire these events.
    const handOver = ev => { if (!S.on || sw.contains(ev.target)) return; if (ev.pointerType === 'touch' && ev.target.closest('canvas,svg')) return; /* a finger on a plot is usually scrolling */ if (ev.target.closest('button,input,select,a,canvas,svg,summary')) S.stopFor('You have the controls. The tour resumes when you scroll back here.', true); };
    root.addEventListener('pointerdown', handOver, true); root.addEventListener('keydown', ev => { if (!['Tab', 'Shift', 'Alt', 'Control', 'Meta', 'Escape'].includes(ev.key)) handOver(ev); }, true);
    setSwitch();
    whenReady(id).then(() => { S.ready = true; mark(S); kick(); }); live.push(S); });

  // The state a viewer sees: playing, waiting to be scrolled to, or stopped.
  function mark(S) { const live = S.on && S.seen && S.ready; S.root.classList.toggle('anim-live', live); S.box.dataset.state = live ? 'live' : S.on ? 'wait' : 'off';
    S.stateEl.textContent = live ? `Playing · step ${Math.max(0, S.i) + 1} of ${S.steps.length}` : S.on ? 'Plays when centred' : S.userOff ? 'Stopped' : 'Paused'; if (!S.on) S.bar.style.width = '0'; }
  function clearHot(S) { $$('.anim-hot', S.root).forEach(e => e.classList.remove('anim-hot')); }
  // Whatever a demo was playing must stop with the tour, and carry on if the tour resumes in the same step.
  function pausePlayer(S) { const p = $('.transport .btn', S.root); if (p && p.textContent === 'Pause') { p.click(); return true; } return false; }
  function apply(S, a) { if (a[0] === 'c') { const b = $(a[1], S.root); if (!b) return; b.click(); b.classList.add('anim-hot'); }
    else if (a[0] === 'v') { const e = document.getElementById(a[1]); e.value = a[2]; e.dispatchEvent(new Event('input')); }
    else { const e = document.getElementById(a[1]); S.slides.push([e, +e.value, a[2]]); const c = e.closest('.ctl'); if (c) c.classList.add('anim-hot'); } }
  function begin(S, i) { S.i = i; S.t = 0; S.slides = []; clearHot(S); const [text, , acts] = S.steps[i]; S.cap.textContent = text; acts.forEach(a => apply(S, a)); mark(S); }

  let running = false, last = 0;
  function frame(now) { const dt = Math.min(.1, (now - last) / 1000); last = now; let any = false;
    live.forEach(S => { if (!S.on || !S.ready || !S.seen || document.hidden) return; any = true;
      if (S.i < 0) { begin(S, 0); return; }
      S.t += dt; const dur = S.steps[S.i][1]; let done = S.t; for (let k = 0; k < S.i; k++) done += S.steps[k][1]; S.bar.style.width = (done / S.total * 100).toFixed(1) + '%';
      S.slides.forEach(([e, a, b]) => { e.value = a + (b - a) * ease(Math.min(1, S.t / (dur * .85))); e.dispatchEvent(new Event('input')); });
      if (S.t >= dur) begin(S, (S.i + 1) % S.steps.length); });
    if (any) requestAnimationFrame(frame); else running = false; }
  function kick() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); }

  // Only what crosses the middle of the screen plays, so a long page never animates out of sight.
  const seen = new IntersectionObserver(es => es.forEach(e => { const S = live.find(x => x.root === e.target); if (!S) return; S.seen = e.isIntersecting;
    if (S.on) { if (!S.seen) S.resumePlay = pausePlayer(S); else if (S.resumePlay) { const p = $('.transport .btn', S.root); if (p && p.textContent === 'Play') p.click(); S.resumePlay = null; } }
    if (!S.seen && !S.on && !S.userOff) S.setOn(); /* a press pauses the tour for this visit only */ mark(S); if (S.seen) kick(); }), { rootMargin: '-35% 0px -35% 0px' });
  live.forEach(S => seen.observe(S.root));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
}
