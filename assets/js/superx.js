/* SuperX Week: lazy muted autoplay (preload=none + IntersectionObserver), featured view toggle, click-to-load teasers. */
(function(){
var RM=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function play(v){var p=v.play();if(p&&p.catch)p.catch(function(){});}
var vids=[].slice.call(document.querySelectorAll(".sx video[data-auto]"));
if(RM||!("IntersectionObserver" in window)){vids.forEach(function(v){v.controls=true;});}
else{var io=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;
 if(e.isIntersecting){if(v.dataset.user!=="paused")play(v);}else v.pause();});},{rootMargin:"120px 0px",threshold:0.25});
 vids.forEach(function(v){io.observe(v);v.addEventListener("click",function(){if(v.paused){v.dataset.user="";play(v);}else{v.dataset.user="paused";v.pause();}});});}
/* featured player: crops of one source video; rects are pixels in a 1280-wide frame */
var fp=document.getElementById("sx-fpv");
if(fp){var C=JSON.parse(document.getElementById("sx-clips").textContent),fv=fp.querySelector("video"),fc=document.getElementById("sx-fpcap"),st={clip:Object.keys(C)[0],view:"cam"};
 function apply(load){var c=C[st.clip],r=c[st.view];fp.style.setProperty("--ar",r[2]+"/"+r[3]);fp.style.setProperty("--vw",(100*1280/r[2])+"%");fp.style.setProperty("--vl",(-100*r[0]/r[2])+"%");fp.style.setProperty("--vt",(-100*r[1]/r[3])+"%");fc.innerHTML=c["cap_"+st.view];
  if(load){var was=!fv.paused;fv.poster=c.poster;fv.querySelector("source").setAttribute("src",c.src);fv.load();if(was)play(fv);}
  [].forEach.call(document.querySelectorAll("[data-sx-view]"),function(b){b.setAttribute("aria-pressed",b.dataset.sxView===st.view);});
  [].forEach.call(document.querySelectorAll("[data-sx-clip]"),function(b){b.setAttribute("aria-pressed",b.dataset.sxClip===st.clip);});}
 [].forEach.call(document.querySelectorAll("[data-sx-view]"),function(b){b.addEventListener("click",function(){st.view=b.dataset.sxView;apply(false);});});
 [].forEach.call(document.querySelectorAll("[data-sx-clip]"),function(b){b.addEventListener("click",function(){if(st.clip===b.dataset.sxClip)return;st.clip=b.dataset.sxClip;apply(true);});});
 fp.querySelector(".sx-play").addEventListener("click",function(){fp.classList.add("on");fv.controls=true;play(fv);});
 fv.addEventListener("play",function(){fp.classList.add("on");});apply(false);}
[].forEach.call(document.querySelectorAll(".sx-ph[data-mp4]"),function(b){b.addEventListener("click",function(){var v=document.createElement("video");v.controls=true;v.playsInline=true;v.preload="none";v.setAttribute("aria-label",b.getAttribute("aria-label"));v.src=b.dataset.mp4;b.parentNode.replaceChild(v,b);play(v);});});
})();
