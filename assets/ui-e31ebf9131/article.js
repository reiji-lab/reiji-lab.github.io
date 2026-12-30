import { $, page, tr, context } from './shared.js';

const playAF='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3 21 12 6 21Z"/></svg>';
const pauseAF='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>';

let docFrame=0; const waveformAJ=()=>context;

function mountAF(){
 fitReadingAJ();

const player=$('.listenAF audio');if(player)player.controls=false;
 document.querySelector('.top29 nav [data-go="'+context.area+'"]')?.classList.add('current');

for(const sec of document.querySelectorAll('.docPart')){
 sec.querySelectorAll('.fromSource > p,.fromSource > h3,.fromSource > .legacy-rts-math,.fromSource > .legacy-rts-table-wrap,.fromSource > .legacy-p-img_mod,.fromSource > ul > li').forEach((e,n)=>e.dataset.place=sec.id+'-'+n)}

if([28,29].includes(+page)){
  const player=$('.listenAF audio'),seek=$('.waveAF input'),clock=$('.clockAF');
  const time=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
  const update=()=>{
   if(!player.isConnected)return;
   const length=player.duration||waveformAJ().duration;
   seek.max=length;seek.value=player.currentTime;
   clock.textContent=time(player.currentTime)+' / '+time(length);
   $('.elapsedAF').style.setProperty('clip-path','inset(0 '+Math.max(0,100-100*player.currentTime/length)+'% 0 0)');
   seek.setAttribute('aria-valuetext',clock.textContent);
   document.querySelectorAll('[data-listen]').forEach(b=>{
    b.setAttribute('aria-label',player.paused?tr('Play','再生'):tr('Pause','一時停止'));b.innerHTML=player.paused?playAF:pauseAF
   })
  };
  for(let s of ['timeupdate','loadedmetadata','play','pause','ended','seeking'])player.addEventListener(s,update);
  seek.addEventListener('input',()=>{player.currentTime=+seek.value;update()});update()
 }
 syncIndexAF()
}
const offsetAF=()=>$('.top').offsetHeight+($('.stickyIndex')?.offsetHeight||0);
function syncIndexAF(){
 if(docFrame||!$('.articleAF'))return;
 docFrame=requestAnimationFrame(()=>{
  docFrame=0;if(!$('.articleAF'))return;
  const active=[...document.querySelectorAll('.docPart,.relatedAF')].filter(x=>x.getBoundingClientRect().top<offsetAF()+60).pop()||$('.docPart');
  for(const btn of document.querySelectorAll('.paperAF nav [data-to]')){
   if(btn.dataset.to!==active.id){btn.removeAttribute('aria-current');continue}
   btn.setAttribute('aria-current','location');
   if(btn.closest('.mobileIndex'))$('.hereAF').textContent=btn.textContent;
   const list=btn.closest('.contentsAF nav');
   if(list){let rect=btn.getBoundingClientRect(),win=list.getBoundingClientRect();if(rect.top<win.top)list.scrollTop+=rect.top-win.top;else if(rect.bottom>win.bottom)list.scrollTop+=rect.bottom-win.bottom}
  }
 })
}
window.addEventListener('scroll',syncIndexAF,{passive:true});window.addEventListener('resize',syncIndexAF,{passive:true});

let adjustReadingAJ;
function fitReadingAJ(){
 adjustReadingAJ?.disconnect();
 const doc=document.querySelector('.articleAF .readingBody');
 if(!doc)return;
 for(const m of doc.querySelectorAll('.fromSource math[display="block"]')){
   const w=document.createElement('span');w.className='mathRowAJ';m.before(w);w.append(m);
 }
 const boxes=Array.from(doc.querySelectorAll('.mathRowAJ,.docTable'));
 if(!boxes.length)return;
 function adapt(){
  if(!doc.isConnected)return;
  for(const el of boxes){
   if(!el.clientWidth)continue;
   const eq=el.classList.contains('mathRowAJ');
   if(eq)el.removeAttribute('data-wide');
   if(eq&&el.scrollWidth>el.clientWidth+2)el.setAttribute('data-wide','');
   const wide=el.scrollWidth>el.clientWidth+2;
   if(eq) {
    if(wide){el.tabIndex=0;el.setAttribute('aria-label',tr('Scroll to read the equation','横にスクロールして数式を読む'))}
    else{el.removeAttribute('tabindex');el.removeAttribute('aria-label')}
   }else{
    const prev=el.previousElementSibling,has=prev?.classList.contains('scrollAJ');
    if(wide&&!has){
     const tip=document.createElement('p');tip.className='scrollAJ';tip.textContent=tr('Scroll across the table  ↔','表は横にスクロールできます　↔');el.before(tip);
    }else if(!wide&&has)prev.remove()
   }
  }
 }
 let width;
 adjustReadingAJ=new ResizeObserver(entries=>{let w=entries[0].contentRect.width;if(w!==width){width=w;adapt()}});
 adjustReadingAJ.observe(doc);doc.addEventListener('toggle',adapt,true);
 document.fonts.ready.then(adapt);
}

mountAF();
