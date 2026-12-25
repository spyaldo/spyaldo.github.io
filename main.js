'use strict';
const root=document.documentElement, chapters=[...document.querySelectorAll('.chapter')], track=document.querySelector('#scroll-track'), links=[...document.querySelectorAll('nav a,.rail a')],progress=document.querySelector('#progress'),box=document.querySelector('#player-box');
const art=chapters.map(c=>c.querySelector('.art img')), elements=chapters.map(c=>[...c.querySelectorAll('.content,.network-header,.network-panel,.broadcast-inner,.scene-bottom,.vertical-type')]), socials=[...document.querySelectorAll('#socials a')],n=chapters.length,ids=chapters.map(c=>c.id),titles=['OPENING','NETWORK','THE WORLD','BROADCAST'];
const cut=document.querySelector('#cinematic-cut'),shutterA=cut.querySelector('.cut-a'),shutterB=cut.querySelector('.cut-b'),cutMark=cut.querySelector('.cut-mark'),cutTitle=document.querySelector('#cut-title'),cutCount=document.querySelector('#cut-count'),bars=[...document.querySelectorAll('#film-bars i')];
const motion=matchMedia('(min-width: 768px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)');
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)};
let pinned=false,current=-1,frame=0,step=1,trackTop=0,scrollMax=1,pos=0,target=0,clock=0,iframe=null,cutIndex=-1;
function loadPlayer(){if(iframe)return;iframe=document.createElement('iframe');iframe.title='SPYALDO — Official Twitch Live Player';iframe.src='https://player.twitch.tv/?channel=spyaldo&parent=spyaldo.github.io&autoplay=false';iframe.allowFullscreen=true;iframe.setAttribute('allow','fullscreen; picture-in-picture; encrypted-media');iframe.setAttribute('referrerpolicy','strict-origin-when-cross-origin');box.append(iframe)}
function stopPlayer(){if(iframe){iframe.remove();iframe=null}}
function active(i){if(current===i)return;current=i;const id=ids[i];
 for(const link of links){if(link.hash==='#'+id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')}
 if(pinned){for(let j=0;j<n;j++){const c=chapters[j],on=i===j;c.classList.toggle('active',on);c.style.visibility=on?'visible':'hidden';c.style.opacity=on?'1':'0';c.inert=!on;c.setAttribute('aria-hidden',String(!on))}if(i!==n-1)stopPlayer()}
}
function scenePaint(i,scale,x,y,angle,alpha,displace){
 art[i].style.transform='translate3d('+x.toFixed(1)+'%,'+y.toFixed(1)+'%,0) rotate('+angle.toFixed(2)+'deg) scale('+scale.toFixed(3)+')';
 for(const e of elements[i]){e.style.opacity=alpha.toFixed(3);if(e.matches('.network-panel'))e.style.transform='translate3d(-50%,-50%,0) translateX('+displace.toFixed(1)+'px)';else e.style.transform='translate3d('+displace.toFixed(1)+'px,0,0)'}
 if(i===1){for(let k=0;k<socials.length;k++){const offset=(1-alpha)*(k+1)*9;socials[k].style.transform='translate3d(0,'+offset.toFixed(1)+'px,0)';socials[k].style.opacity=clamp(alpha*1.3-k*.065).toFixed(3)}}
}
function paint(){
 const base=Math.min(n-1,Math.floor(pos)),f=pos-base,next=base+1,transition=next<n,opening=transition&&f<.5,i=opening?base:transition?next:base;
 if(!transition){active(base);scenePaint(base,1.045,0,0,0,1,0);cut.style.visibility='hidden';for(const b of bars)b.style.transform=b===bars[0]?'translate3d(0,-100%,0)':'translate3d(0,100%,0)';if(base===n-1)loadPlayer();return}
 // First half: accelerate into the current image. Second half: emerge into the next.
 const dive=ease((f-.07)/.39),arrive=ease((f-.51)/.45),direction=base===1?-1:1;
 active(i);
 if(opening){scenePaint(base,1.045+.31*dive,-8*dive*direction,2.2*dive,-1.6*dive*direction,1-ease((f-.08)/.29),-140*dive*direction)}
 else{const remain=1-arrive;scenePaint(next,1.045+.31*remain,7.5*remain*direction,-2.4*remain,1.6*remain*direction,ease((f-.58)/.34),155*remain*direction)}
 // The angled physical shutters close on the cut, then split open on the new scene.
 const close=f<.5?ease((f-.17)/.30):1-ease((f-.53)/.30);
 const m=base===1?'vertical':'horizontal';
 if(cutIndex!==base){cutIndex=base;cut.dataset.mode=m;cutTitle.textContent=titles[next];cutCount.textContent=String(next+1).padStart(2,'0')+' / '+String(n).padStart(2,'0')}
 const off=(1-close)*112,show=close>.003;
 cut.style.visibility=show?'visible':'hidden';
 if(show){const shiftA=m==='vertical'?'translate3d(0,'+(-off).toFixed(2)+'%,0)':'translate3d('+(-off).toFixed(2)+'%,0,0)',shiftB=m==='vertical'?'translate3d(0,'+off.toFixed(2)+'%,0)':'translate3d('+off.toFixed(2)+'%,0,0)';shutterA.style.transform=shiftA;shutterB.style.transform=shiftB;
 const marker=ease((close-.64)/.31);cutMark.style.opacity=marker.toFixed(3);cutMark.style.transform='translate3d(-50%,-50%,0) scale('+(1.04-.04*marker).toFixed(3)+')'}
 const frameUp=Math.sin(Math.PI*f)*72;bars[0].style.transform='translate3d(0,'+(-100+frameUp).toFixed(1)+'%,0)';bars[1].style.transform='translate3d(0,'+(100-frameUp).toFixed(1)+'%,0)';
 if(i===n-1&&f>=.96)loadPlayer();else if(i===n-1)stopPlayer();
}
function tick(now){frame=0;if(!pinned){let i=0;for(let j=0;j<n;j++)if(chapters[j].getBoundingClientRect().top<innerHeight*.53)i=j;active(i);progress.style.transform='scaleX('+clamp(scrollY/scrollMax)+')';return}
 const dt=Math.min(40,Math.max(8,now-clock||16));clock=now;
 const delta=target-pos;pos=Math.abs(delta)<.001?target:pos+delta*(1-Math.exp(-dt/85));
 if(Math.abs(target-pos)<.002)pos=target;
 paint();progress.style.transform='scaleX('+(pos/(n-1)).toFixed(4)+')';if(pos!==target)frame=requestAnimationFrame(tick)
}
function schedule(){if(pinned)target=clamp((scrollY-trackTop)/step,0,n-1);if(!frame){clock=performance.now();frame=requestAnimationFrame(tick)}}
function measure(){const was=pinned,old=Math.max(0,current);pinned=motion.matches;root.classList.toggle('cinema',pinned);
 if(pinned){step=innerHeight*1.08;track.style.setProperty('--scroll-distance',(step*(n-1))+'px');trackTop=track.getBoundingClientRect().top+scrollY;pos=target=clamp((scrollY-trackTop)/step,0,n-1);current=-1;}
 else{track.style.removeProperty('--scroll-distance');cut.removeAttribute('style');for(let i=0;i<n;i++){const c=chapters[i];c.inert=false;c.removeAttribute('aria-hidden');c.removeAttribute('style');c.classList.remove('active');art[i].removeAttribute('style');for(const item of elements[i])item.removeAttribute('style')}for(const social of socials)social.removeAttribute('style')}
 scrollMax=Math.max(1,document.documentElement.scrollHeight-innerHeight);
 if(was!==pinned&&old>0){if(pinned){window.scrollTo(0,trackTop+step*old);pos=target=old}else chapters[old].scrollIntoView({behavior:'instant'})}
 schedule()
}
function go(i,behavior='smooth'){if(i<0||i>=n)return;if(pinned){if(behavior==='instant'){pos=target=i;window.scrollTo({top:trackTop+step*i,behavior:'instant'});schedule()}else window.scrollTo({top:trackTop+step*i,behavior});}else chapters[i].scrollIntoView({behavior,block:'start'});history.replaceState(null,'','#'+ids[i])}
for(const anchor of document.querySelectorAll('a[href^="#"]')){anchor.addEventListener('click',e=>{const i=ids.indexOf(anchor.hash.slice(1));if(i<0)return;e.preventDefault();go(i,motion.matches?'smooth':'auto')})}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',measure,{passive:true});motion.addEventListener?.('change',measure);
const observer=new IntersectionObserver(entries=>{if(!pinned&&entries.some(e=>e.isIntersecting))loadPlayer()},{rootMargin:'100px'});observer.observe(box);
document.querySelector('#copy').addEventListener('click',async()=>{const status=document.querySelector('#copy-status');try{await navigator.clipboard.writeText('SPYALDO');status.textContent='COPIED.'}catch{status.textContent='@SPYALDO'}setTimeout(()=>status.textContent='',3000)});
fetch('content.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{for(const e of document.querySelectorAll('[data-field]')){if(typeof data[e.dataset.field]==='string')e.textContent=data[e.dataset.field]}for(const a of document.querySelectorAll('[data-social]')){const url=data.socials?.[a.dataset.social];try{const u=new URL(url);if(u.protocol==='https:')a.href=u.href}catch{}}}).catch(()=>{});
measure();const requested=ids.indexOf(location.hash.slice(1));if(requested>=0)requestAnimationFrame(()=>go(requested,'instant'));
