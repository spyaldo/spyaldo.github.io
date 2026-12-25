'use strict';
const root=document.documentElement, chapters=[...document.querySelectorAll('.chapter')], main=document.querySelector('#stage'),track=document.querySelector('#scroll-track'), links=[...document.querySelectorAll('nav a,.rail a')],progress=document.querySelector('#progress'),box=document.querySelector('#player-box');
const art=chapters.map(c=>c.querySelector('.art img')), contents=chapters.map(c=>[...c.querySelectorAll('.content,.network-header,.network-panel,.broadcast-inner,.scene-bottom,.vertical-type')]),n=chapters.length, ids=chapters.map(c=>c.id);
const motion=matchMedia('(min-width: 768px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)');
let pinned=false,current=-1,pending=false,scrollMax=1,step=1,trackTop=0,visible=new Set(),iframe=null,position=0;
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function loadPlayer(){if(iframe)return;iframe=document.createElement('iframe');iframe.title='SPYALDO — Official Twitch Live Player';iframe.src='https://player.twitch.tv/?channel=spyaldo&parent=spyaldo.github.io&autoplay=false';iframe.allowFullscreen=true;iframe.setAttribute('allow','fullscreen; picture-in-picture; encrypted-media');iframe.setAttribute('referrerpolicy','strict-origin-when-cross-origin');box.append(iframe)}
function stopPlayer(){if(iframe){iframe.remove();iframe=null}}
function active(i){if(i===current)return;current=i;const id=ids[i];for(const link of links){if(link.hash==='#'+id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')}
 if(pinned){for(let j=0;j<n;j++){chapters[j].classList.toggle('active',i===j);chapters[j].inert=i!==j;chapters[j].setAttribute('aria-hidden',String(i!==j))}
 if(i!==n-1)stopPlayer()}
}
function setLayer(i,opacity,scale,shift,contentOpacity,order){if(i<0||i>=n)return;let c=chapters[i];c.style.visibility='visible';c.style.opacity=opacity.toFixed(3);c.style.zIndex=order;art[i].style.transform='translate3d('+shift.toFixed(2)+'px,0,0) scale('+scale.toFixed(4)+')';for(const item of contents[i]){item.style.opacity=contentOpacity.toFixed(3);if(item.matches('.network-panel'))continue;item.style.transform='translate3d('+(-shift*.38).toFixed(2)+'px,0,0)'} }
function update(){pending=false;if(!pinned){let i=0;for(let j=0;j<n;j++)if(chapters[j].getBoundingClientRect().top<innerHeight*.53)i=j;active(i);progress.style.transform='scaleX('+clamp(scrollY/scrollMax)+')';return}
 position=clamp((scrollY-trackTop)/step,0,n-1);const base=Math.min(n-1,Math.floor(position)),f=position-base;
 const t=smooth((f-.15)/.70), next=base+1, showNext=next<n&&t>.0001, keep=new Set([base]);
 if(showNext)keep.add(next);
 for(const i of visible){if(!keep.has(i)){chapters[i].style.visibility='hidden';chapters[i].style.opacity='0'}}visible=keep;
 const oldText=1-smooth((f-.15)/.38),newText=smooth((f-.49)/.36);
 // Full-viewport cross-dissolve and opposing camera movement. Only two compositor layers update.
 setLayer(base,1,1.045+.07*t,-18*t,oldText,0);
 if(showNext)setLayer(next,t,1.115-.07*t,18*(1-t),newText,1);
 if(!showNext&&next<n){chapters[next].style.visibility='hidden';chapters[next].style.opacity='0'}
 const i=showNext&&t>=.55?next:base;active(i);
 // Do not place the Twitch embed under an outgoing chapter or partially obscured screen.
 if(i===n-1&&t<.985&&base!==n-1){stopPlayer()}else if(i===n-1&&(base===n-1||t>=.985))loadPlayer();
 progress.style.transform='scaleX('+(position/(n-1))+')';
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(update)}}
function measure(){const was=pinned,old=Math.max(0,current);pinned=motion.matches;root.classList.toggle('cinema',pinned);
 if(pinned){step=innerHeight*.86;track.style.setProperty('--scroll-distance',(step*(n-1))+'px');trackTop=track.getBoundingClientRect().top+scrollY;}
 else{track.style.removeProperty('--scroll-distance');for(let i=0;i<n;i++){const c=chapters[i];c.inert=false;c.removeAttribute('aria-hidden');c.removeAttribute('style');c.classList.remove('active');art[i].style.removeProperty('transform');for(const item of contents[i])item.removeAttribute('style')}visible.clear()}
 scrollMax=Math.max(1,document.documentElement.scrollHeight-innerHeight);
 if(was!==pinned&&current>=0){current=-1;if(pinned)window.scrollTo(0,trackTop+step*old);else chapters[old].scrollIntoView({behavior:'instant'})}
 schedule()
}
function go(i,behavior='smooth'){if(i<0||i>=n)return;if(pinned)window.scrollTo({top:trackTop+step*i,behavior});else chapters[i].scrollIntoView({behavior,block:'start'});history.replaceState(null,'','#'+ids[i])}
for(const anchor of document.querySelectorAll('a[href^="#"]')){anchor.addEventListener('click',e=>{const i=ids.indexOf(anchor.hash.slice(1));if(i<0)return;e.preventDefault();go(i,motion.matches?'smooth':'auto')})}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',measure,{passive:true});motion.addEventListener?.('change',measure);
const observer=new IntersectionObserver(entries=>{if(!pinned&&entries.some(e=>e.isIntersecting))loadPlayer()},{rootMargin:'100px'});observer.observe(box);
document.querySelector('#copy').addEventListener('click',async()=>{const status=document.querySelector('#copy-status');try{await navigator.clipboard.writeText('SPYALDO');status.textContent='COPIED.'}catch{status.textContent='@SPYALDO'}setTimeout(()=>status.textContent='',3000)});
fetch('content.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{for(const e of document.querySelectorAll('[data-field]')){if(typeof data[e.dataset.field]==='string')e.textContent=data[e.dataset.field]}for(const a of document.querySelectorAll('[data-social]')){const url=data.socials?.[a.dataset.social];try{const u=new URL(url);if(u.protocol==='https:')a.href=u.href}catch{}}}).catch(()=>{});
measure();const requested=ids.indexOf(location.hash.slice(1));if(requested>=0)requestAnimationFrame(()=>go(requested,'instant'));else schedule();
