'use strict';
const chapters=[...document.querySelectorAll('.chapter')], links=[...document.querySelectorAll('nav a,.rail a')],progress=document.querySelector('#progress');
let current='',pending=false,scrollMax=1;
function resize(){scrollMax=Math.max(1,document.documentElement.scrollHeight-innerHeight);schedule();}
function schedule(){if(!pending){pending=true;requestAnimationFrame(update)}}
function update(){pending=false;let id=chapters[0].id;for(const chapter of chapters){if(chapter.getBoundingClientRect().top<=innerHeight*.52)id=chapter.id}
progress.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/scrollMax))+')';
if(id!==current){current=id;for(const link of links){if(link.hash==='#'+id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')}}
}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',resize,{passive:true});resize();
let playerLoaded=false;const box=document.querySelector('#player-box');
function loadPlayer(){if(playerLoaded)return;playerLoaded=true;const iframe=document.createElement('iframe');
iframe.title='SPYALDO — Official Twitch Live Player';iframe.src='https://player.twitch.tv/?channel=spyaldo&parent=spyaldo.github.io&autoplay=false';iframe.allowFullscreen=true;iframe.setAttribute('allow','fullscreen; picture-in-picture; encrypted-media');iframe.setAttribute('referrerpolicy','strict-origin-when-cross-origin');box.append(iframe);}
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){loadPlayer();observer.disconnect()}},{rootMargin:'180px'});observer.observe(box)}else loadPlayer();
document.querySelector('#copy').addEventListener('click',async()=>{const status=document.querySelector('#copy-status');try{await navigator.clipboard.writeText('SPYALDO');status.textContent='COPIED.'}catch{status.textContent='@SPYALDO'}setTimeout(()=>status.textContent='',3000)});
fetch('content.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Content unavailable');return r.json()}).then(data=>{for(const e of document.querySelectorAll('[data-field]')){if(typeof data[e.dataset.field]==='string')e.textContent=data[e.dataset.field]}for(const a of document.querySelectorAll('[data-social]')){const url=data.socials?.[a.dataset.social];try{const u=new URL(url);if(u.protocol==='https:')a.href=u.href}catch{}}}).catch(()=>{});
