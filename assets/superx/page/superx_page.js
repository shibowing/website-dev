/* SuperX project page (draft): theme, section nav. */
(function () {
  var root = document.getElementById('sxp'); if (!root) return;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* theme: ?theme=dark|light, else system preference; toggle button flips it */
  var q = new URLSearchParams(location.search).get('theme'), sys = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  function setTheme(t) { root.dataset.theme = t; var b = document.getElementById('sxp-thm'); if (b) b.setAttribute('aria-label', 'Switch to ' + (t === 'dark' ? 'light' : 'dark') + ' theme');
  }
  setTheme(q === 'dark' || q === 'light' ? q : (sys ? 'dark' : 'light'));
  document.getElementById('sxp-thm').addEventListener('click', function () { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); });
  var IO = 'IntersectionObserver' in window;
  /* active section in the sticky nav */
  var links = [].slice.call(root.querySelectorAll('.sxp-nav a[href^="#"]'));
  if (IO) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); }); }); }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); }); }
})();
(function(){var t=document.getElementById('sxp-mxb'),m=document.getElementById('sxp-mx');if(t&&m)t.addEventListener('click',function(){var h=!m.hidden;m.hidden=h;t.textContent=h?'Show matrix':'Hide matrix';t.setAttribute('aria-expanded',String(!h));});})();
(function(){var root=document.getElementById('sxp');if(!root)return;
var c=document.getElementById('sxp-ctg');if(c)c.addEventListener('click',function(){var off=root.classList.toggle('toc-off');c.setAttribute('aria-expanded',String(!off));});
var q=document.getElementById('sxp-q');if(!q)return;
document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==q&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();q.focus();}});
q.addEventListener('keydown',function(e){if(e.key!=='Enter')return;var s=q.value.trim().toLowerCase();if(!s)return;
var secs=[].slice.call(root.querySelectorAll('section[id]'));var hit=function(x){return x.textContent.toLowerCase().indexOf(s)>=0;};for(var i=0;i<secs.length;i++){if(hit(secs[i])){([].slice.call(secs[i].querySelectorAll('.sxp-cc[id], .sxp-part[id]')).filter(hit)[0]||secs[i]).scrollIntoView({behavior:'smooth'});return;}}q.value='';q.placeholder='No match';});
})();
(function(){var t=document.getElementById('sxp-cmpb'),m=document.getElementById('sxp-cmp');if(t&&m)t.addEventListener('click',function(){var h=!m.hidden;m.hidden=h;t.textContent=h?'Show comparison':'Hide comparison';t.setAttribute('aria-expanded',String(!h));});})();
/* v9: mobile menu, copy buttons */
(function(){var m=document.getElementById('sxp-mnu'),n=document.getElementById('sxp-toc');if(m&&n){var set=function(o){n.classList.toggle('open',o);m.setAttribute('aria-expanded',String(o));};m.addEventListener('click',function(){set(!n.classList.contains('open'));});n.addEventListener('click',function(e){if(e.target.closest('a'))set(false);});document.addEventListener('keydown',function(e){if(e.key==='Escape')set(false);});}
[].forEach.call(document.querySelectorAll('.sxp-copy'),function(b){b.addEventListener('click',function(){var p=document.getElementById(b.dataset.copy),done=function(t){b.textContent=t;setTimeout(function(){b.textContent='Copy';},1600);},sel=function(){var r=document.createRange();r.selectNodeContents(p);var s=getSelection();s.removeAllRanges();s.addRange(r);done('Press Ctrl+C');};if(navigator.clipboard)navigator.clipboard.writeText(p.innerText.trim()).then(function(){done('Copied');},sel);else sel();});});})();
/* left sidebar: mark the section being read */
(function(){var ls=[].slice.call(document.querySelectorAll('.sxp-toc a[href^="#"]')),bar=document.getElementById('sxp-toc'),cur=null,t=0;if(!ls.length)return;
var S=ls.map(function(a){return document.getElementById(a.getAttribute('href').slice(1));});
function spy(){t=0;var c=0,y=innerHeight*.3;S.forEach(function(s,i){if(s&&s.getBoundingClientRect().top<=y)c=i;});if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)c=ls.length-1;if(c===cur)return;cur=c;
ls.forEach(function(a,i){a.classList.toggle('on',i===c);if(i===c)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
var a=ls[c],r=a.getBoundingClientRect(),b=bar.getBoundingClientRect();if(r.top<b.top+8||r.bottom>b.bottom-8)bar.scrollTop+=r.top-b.top-b.height/2;}
function q(){if(!t)t=requestAnimationFrame(spy);}addEventListener('scroll',q,{passive:true});addEventListener('resize',q);spy();})();
/* hero clips: loop only the part that shows the robot */
[].forEach.call(document.querySelectorAll('video[data-to]'),function(v){var a=+v.dataset.from,b=+v.dataset.to;function s(){if(v.currentTime<a-.3||v.currentTime>=b)v.currentTime=a;}v.addEventListener('loadedmetadata',s);v.addEventListener('timeupdate',s);});
/* hero clips play while their tile is visible (the crop makes the video itself larger than the tile) */
(function(){var t=[].slice.call(document.querySelectorAll('.sxp-t9'));if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var io=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target.querySelector('video');if(e.isIntersecting){var p=v.play();if(p&&p.catch)p.catch(function(){});}else v.pause();});},{threshold:.2});t.forEach(function(x){io.observe(x);});})();

/* Figure 1: select a part to light up its path and see it run. One automatic pass on wide screens, until the first click. */
(function () {
  var r = document.getElementById('sxf'); if (!r) return;
  var svg = r.querySelector('svg'), ps = document.getElementById('sxf-ps'), tb = document.getElementById('sxf-tour');
  var all = function (s) { return [].slice.call(r.querySelectorAll(s)); }, qs = all('.sxf-q'), pn = all('.sxf-p'), nd = all('.nd'), ks = all('svg [data-k]'), sel = 'so';
  var wide = matchMedia('(min-width:761px)'), RM = matchMedia('(prefers-reduced-motion: reduce)').matches, seen = false, over = false, done = RM;
  function light(k) {
    svg.classList.add('sel');
    ks.forEach(function (e) { e.classList.toggle('on', e.dataset.k.split(' ').indexOf(k) > -1); });
    nd.forEach(function (e) { e.classList.toggle('cur', e.dataset.n === k); });
  }
  function select(k) {
    sel = k; light(k); var t;
    pn.forEach(function (p) { var o = p.dataset.p === k; p.classList.toggle('on', o); if (o) t = p.dataset.t; });
    qs.forEach(function (q) { var o = q.dataset.t === t; q.classList.toggle('on', o); q.setAttribute('aria-pressed', o); });
    all('.sxf-ch button').forEach(function (b) { b.classList.toggle('on', b.dataset.go === k); });
    ps.style.setProperty('--p', t * 2);
  }
  function hold() { r.classList.toggle('hold', !seen || over); }
  function tour(on) { r.classList.toggle('touring', on); tb.hidden = RM; tb.textContent = on ? 'Pause tour' : 'Play tour'; if (!on) done = true; }
  r.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go],.nd'); if (!b || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); tour(false); ps.setAttribute('aria-live', 'polite');
    var y = b.getBoundingClientRect().top; select(b.dataset.go || b.dataset.n);
    var d = b.getBoundingClientRect().top - y; if (d) window.scrollBy({ top: d, behavior: 'instant' });
  });
  nd.forEach(function (n) { n.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') light(n.dataset.n); }); n.addEventListener('pointerleave', function () { light(sel); }); });
  r.addEventListener('pointerenter', function () { over = true; hold(); }); r.addEventListener('pointerleave', function () { over = false; hold(); });
  r.addEventListener('animationend', function (e) {
    if (e.animationName !== 'sxf-bar') return; var i = qs.indexOf(e.target.parentNode) + 1;
    if (i < qs.length) select(qs[i].dataset.go); else { tour(false); select('so'); }
  });
  tb.addEventListener('click', function () { var on = !r.classList.contains('touring'); if (on) over = false; tour(on); hold(); });
  select('so');
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen && !done && wide.matches) tour(true); hold(); }, { threshold: .55 }).observe(r);
})();

/* film: click to play, chapters fill as it runs */
(function () {
  var f = document.getElementById('flm'), v = document.getElementById('sxp-hv'); if (!f || !v) return;
  var c = [].slice.call(document.querySelectorAll('[data-hseek]')), t = c.map(function (b) { return +b.dataset.hseek; });
  function go(s) { f.classList.add('on'); v.controls = true; if (s != null) v.currentTime = s; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  document.getElementById('flm-b').addEventListener('click', function () { go(); v.focus({ preventScroll: true }); });
  c.forEach(function (b, i) { b.addEventListener('click', function () { go(t[i]); var y = f.getBoundingClientRect(); if (y.top < 60) f.scrollIntoView({ block: 'start' }); }); });
  function mark() { var n = v.currentTime, e = v.duration || 110; c.forEach(function (b, i) { var z = i + 1 < t.length ? t[i + 1] : e, k = Math.max(0, Math.min(1, (n - t[i]) / (z - t[i]))); b.querySelector('i').style.setProperty('--f', k); b.classList.toggle('on', n >= t[i] && n < z); }); }
  v.addEventListener('timeupdate', mark); v.addEventListener('seeked', mark);
  v.addEventListener('ended', function () { v.controls = false; v.currentTime = 0; v.load(); f.classList.remove('on'); c.forEach(function (b) { b.classList.remove('on'); b.querySelector('i').style.setProperty('--f', 0); }); });
})();
/* review mode for the team: ?review */
if(/[?&]review(&|=|$)/.test(location.search)){var rvs=document.createElement('script');rvs.src='/assets/superx/page/review.js';document.body.appendChild(rvs);}
