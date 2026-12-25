'use strict';
const root=document.documentElement,body=document.body,scene=document.querySelector('#experience'),stage=document.querySelector('#stage');
const chapters=[...document.querySelectorAll('[data-chapter]')], arts=[...document.querySelectorAll('[data-art]')], jumpers=[...document.querySelectorAll('[data-jump]')];
const names=['OPENING','THE WORLD','BROADCAST','CONNECT'];const ids=chapters.map(el=>el.id);
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const ease=n=>{n=clamp(n);return n*n*(3-2*n)};
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const toggle=document.querySelector('#motionToggle'), text=document.querySelector('#motionText'), canvas=document.querySelector('#weather');
const number=document.querySelector('#chapterNumber'),chapterName=document.querySelector('#chapterName'),progress=document.querySelector('#progressFill'),next=document.querySelector('#nextChapter'),nextLabel=document.querySelector('#nextLabel'),flare=document.querySelector('.transition-flare');
let disabled=reduce.matches, cinematic=false, current=0, position=0, frame=0, weatherFrame=0, lastTime=0, particles=[], cw=0,ch=0, pointerX=0,pointerY=0, rainCount=0;
try{const saved=localStorage.getItem('spyaldo-motion-v2');if(saved)disabled=saved==='off'}catch(_){}
const ctx=canvas.getContext('2d',{alpha:true});
function setUI(i){
 if(current!==i){current=i}
 number.textContent=String(i+1).padStart(2,'0');chapterName.textContent=names[i];
 for(const link of document.querySelectorAll('.nav [data-jump]')){if(+link.dataset.jump===i)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')}
 for(const link of document.querySelectorAll('.chapter-rail [data-jump]')){if(+link.dataset.jump===i)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current')}
 let n=i===3?0:i+1;next.dataset.jump=String(n);next.href='#'+ids[n];nextLabel.textContent=i===3?'Back to opening':i===0?'Scroll to explore':'Next chapter';
}
function scrollPosition(){const box=scene.getBoundingClientRect();const distance=scene.offsetHeight-stage.offsetHeight;return distance>0?clamp(-box.top/distance)*3:0}
function paint(){
 frame=0;if(!cinematic)return;position=scrollPosition();
 const base=Math.min(3,Math.floor(position));const f=position-base;const reveal=base===3?0:ease((f-.23)/.54);const active=reveal>.5?Math.min(3,base+1):base;
 for(let i=0;i<4;i++){
  let art=arts[i],chapter=chapters[i],on=(i===base||i===base+1&&base<3);let a=0,cut='none',scale=1.03;
  if(i===base){a=1;scale=1.035+f*.095}
  else if(i===base+1&&base<3){a=reveal>0?1:0;scale=1.14-reveal*.075;const pct=clamp(reveal)*125-12;cut='polygon(0 0,'+(pct+12)+'% 0,'+(pct-12)+'% 100%,0 100%)';if(reveal>=.999)cut='none'}
  art.style.opacity=String(a);art.style.zIndex=String(i);art.style.clipPath=cut;art.style.setProperty('--zoom',scale.toFixed(4));
  const ca=i===base?1-ease((f-.19)/.27):i===base+1&&base<3?ease((f-.45)/.30):0;
  chapter.style.opacity=String(ca);chapter.classList.toggle('active',i===active);chapter.inert=i!==active;chapter.setAttribute('aria-hidden',String(i!==active));let shift=i===base?-f*24:(1-reveal)*45;
  chapter.querySelector('.chapter-content').style.transform='translate3d(0,'+shift.toFixed(1)+'px,0) scale('+(1+(i===base?f*.025:0))+')';
 }
 progress.style.width=(position/3*100)+'%';flare.style.opacity=String(Math.sin(Math.PI*reveal)*.37);setUI(active)
}
function schedule(){if(cinematic&&!frame)frame=requestAnimationFrame(paint);else if(!cinematic){let y=innerHeight*.45,idx=0;for(let i=0;i<chapters.length;i++){if(chapters[i].getBoundingClientRect().top<y)idx=i}setUI(idx);progress.style.width=(idx/3*100)+'%'}}
function goTo(i,behavior='smooth'){
 i=clamp(i,0,3);if(cinematic){const y=scene.getBoundingClientRect().top+window.scrollY+(scene.offsetHeight-stage.offsetHeight)*i/3;window.scrollTo({top:y,behavior});}
 else chapters[i].scrollIntoView({behavior,block:'start'});
 history.replaceState(null,'','#'+ids[i])
}
for(const a of jumpers){a.addEventListener('click',ev=>{ev.preventDefault();goTo(+a.dataset.jump,disabled?'auto':'smooth')})}
function resizeWeather(){cw=stage.clientWidth;ch=stage.clientHeight;const dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=cw*dpr;canvas.height=ch*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);rainCount=cw<640?58:100;particles=Array.from({length:rainCount},()=>({x:Math.random()*cw,y:Math.random()*ch,v:260+Math.random()*580,len:15+Math.random()*47,a:.06+Math.random()*.22,size:.6+Math.random()*1.2,drift:Math.random()*.5+.2}));}
function weather(now){weatherFrame=0;if(!cinematic||document.hidden)return;const dt=Math.min((now-lastTime)/1000||.016,.04);lastTime=now;ctx.clearRect(0,0,cw,ch);
 const snow=position>=2.48,train=position>.5&&position<1.5;const amt=snow?.82:train?.46:1;
 for(let p of particles){if(snow){p.y+=dt*(28+p.v*.035);p.x-=dt*(9+20*p.drift)}else{p.y+=p.v*dt;p.x-=p.v*.17*dt;}
 if(p.y>ch+60||p.x<-60){p.y=-p.len-Math.random()*100;p.x=Math.random()*(cw+100)}
 if(train&&p.drift>.46)continue;
 ctx.beginPath();ctx.strokeStyle='rgba(210,189,240,'+(p.a*amt)+')';ctx.fillStyle='rgba(224,208,241,'+(p.a*amt)+')';ctx.lineWidth=p.size*.75;
 if(snow){ctx.arc(p.x,p.y,p.size*.9,0,Math.PI*2);ctx.fill()}else{ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.len*.17,p.y+p.len);ctx.stroke()}
 }weatherFrame=requestAnimationFrame(weather)
}
function configure(scrollToCurrent=false){let was=cinematic,prev=current;cinematic=!disabled&&innerHeight>=520;
 body.classList.toggle('is-cinematic',cinematic);toggle.setAttribute('aria-pressed',String(disabled));toggle.setAttribute('aria-label',disabled?'Enable cinematic motion':'Pause cinematic motion');text.textContent=disabled?'MOTION OFF':'MOTION ON';
 if(cinematic){resizeWeather();paint();if(!weatherFrame&&!document.hidden){lastTime=performance.now();weatherFrame=requestAnimationFrame(weather)}}
 else{if(weatherFrame)cancelAnimationFrame(weatherFrame);weatherFrame=0;for(const c of chapters){c.style.opacity='';c.inert=false;c.removeAttribute('aria-hidden');c.querySelector('.chapter-content').style.transform=''}root.style.setProperty('--vx','0px');root.style.setProperty('--vy','0px')}
 if(scrollToCurrent&&was!==cinematic)goTo(prev,'auto');else schedule()
}
toggle.addEventListener('click',()=>{disabled=!disabled;try{localStorage.setItem('spyaldo-motion-v2',disabled?'off':'on')}catch(_){}configure(true)})
reduce.addEventListener?.('change',()=>{disabled=reduce.matches;configure(true)});
stage.addEventListener('pointermove',e=>{if(!cinematic||e.pointerType!=='mouse')return;const r=stage.getBoundingClientRect();pointerX=clamp((e.clientX-r.left)/r.width)-.5;pointerY=clamp((e.clientY-r.top)/r.height)-.5;root.style.setProperty('--vx',(-pointerX*18).toFixed(1)+'px');root.style.setProperty('--vy',(-pointerY*12).toFixed(1)+'px')});
stage.addEventListener('pointerleave',()=>{root.style.setProperty('--vx','0px');root.style.setProperty('--vy','0px')});
window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',()=>configure(false));document.addEventListener('visibilitychange',()=>{if(document.hidden){if(weatherFrame)cancelAnimationFrame(weatherFrame);weatherFrame=0}else if(cinematic){lastTime=performance.now();weatherFrame=requestAnimationFrame(weather)}});
document.querySelector('#copyHandle').addEventListener('click',async()=>{const status=document.querySelector('#copyStatus');try{await navigator.clipboard.writeText('SPYALDO');status.textContent='Handle copied.';}catch(_){status.textContent='@SPYALDO';}setTimeout(()=>{status.textContent=''},4000)})
configure();const requested=ids.indexOf(location.hash.slice(1));if(requested>0)requestAnimationFrame(()=>goTo(requested,'auto'));
