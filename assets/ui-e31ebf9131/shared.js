export const $=selector=>document.querySelector(selector);
export const page=document.body.dataset.page, lang=document.documentElement.lang;
export const context=JSON.parse($('#page-context').textContent);
export const tr=(en,ja)=>lang==='ja'?ja:en;
export const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const isArea=()=>!!context.catalog?.areas[page];
export function preserve(f){history.replaceState({...history.state,filters:f},'')}

/* Preserve the starting position for in-page moves, even when a menu supplied the link. */
const reduceTravel=matchMedia('(prefers-reduced-motion: reduce)');
let travelFrame=0,topFrame=0;
function stopTravel(){
 if(travelFrame)cancelAnimationFrame(travelFrame);
 travelFrame=0;
}
for(const eventName of ['pointerdown','wheel','touchstart','keydown','popstate','pagehide'])
 window.addEventListener(eventName,stopTravel,{capture:true,passive:true});
function moveToPart(node,focus=node,center=false){
 if(!node)return;
 stopTravel();
 const from=scrollY;
 const targetY=()=>{
  if(node===document.documentElement||node.id==='readStart')return 0;
  const box=node.getBoundingClientRect();
  const head=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
  const gap=parseFloat(getComputedStyle(node).scrollMarginTop)||0;
  const inset=center?(innerHeight-box.height)/2:head+gap;
  return Math.min(Math.max(0,document.documentElement.scrollHeight-innerHeight),Math.max(0,scrollY+box.top-inset))
 };
 const distance=Math.abs(targetY()-from);
 const finish=()=>{
  travelFrame=0;
  window.scrollTo(0,targetY());
  if(focus?.isConnected)focus.focus({preventScroll:true});
  updateReturn();
 };
 if(reduceTravel.matches||distance<5){finish();return}
 // A short local move and a return through many screens should not feel identical.
 const duration=Math.min(1450,300+235*Math.log2(1+distance/Math.max(innerHeight,440)));
 let begin;
 function move(now){
  if(!node.isConnected){stopTravel();return}
  begin??=now;
  const t=Math.max(0,Math.min(1,(now-begin)/duration));
  if(t===1||reduceTravel.matches){finish();return}
  const progress=t*t*(3-2*t);
  window.scrollTo(0,from+(targetY()-from)*progress);
  travelFrame=requestAnimationFrame(move);
 }
 travelFrame=requestAnimationFrame(move);
}
function jump(id,focus){
 const target=document.getElementById(id);
 if(!target)return;
 moveToPart(target,focus===undefined?target:focus)
}
function pageTop(){moveToPart(document.documentElement,$('.top .brand'))}
function updateReturn(){
 const slot=$('footer .returnSlot'),b=$('[data-do="top"]');
 if(!slot||!b)return;
 const rect=slot.getBoundingClientRect();
 const far=scrollY>Math.min(460,innerHeight*.62);
 const room=rect.bottom-innerHeight+Math.max(15,Math.min(30,innerWidth*.02));
 const away=room>0&&far;
 const nav=$('.top29 .bar');
 if(away&&(page==='home'||isArea()||page==='about')&&nav.querySelector('.menubtn').offsetWidth>0){
  if(b.parentElement!==nav){
   b.classList.remove('afloat','inView');
   nav.insertBefore(b,nav.querySelector('.utils'));
  }
  return;
 }
 const bar=$('.articleAF .stickyIndex');
 const rail=bar?.offsetHeight&&bar.getBoundingClientRect().bottom>$('.top').offsetHeight;
 if(rail){
  if(b.parentElement!==bar){
   b.classList.remove('afloat');
   bar.append(b);
  }
  b.classList.toggle('inView',scrollY>140);
  return;
 }
 if(b.parentElement!==slot){b.classList.remove('inView');slot.append(b)}
 if(away){
  const progress=Math.max(0,1-room/115);
  const edge=Math.min(44,Math.max(8,(innerWidth-rect.right-50)/2));
  const dockedX=innerWidth-rect.right;
  const right=edge+(dockedX-edge)*progress;
  const val=right.toFixed(1)+'px';
  if(b.style.getPropertyValue('--return-x')!==val)b.style.setProperty('--return-x',val);
 }
 b.classList.toggle('afloat',away)
}
function queueReturn(){
 if(!topFrame)topFrame=requestAnimationFrame(()=>{topFrame=0;updateReturn()})
}
window.addEventListener('scroll',queueReturn,{passive:true});
window.addEventListener('resize',queueReturn,{passive:true});
new ResizeObserver(queueReturn).observe($('#app'));

new ResizeObserver(()=>{document.documentElement.style.setProperty('--barheight',$('.top').offsetHeight+'px')}).observe($('#app'));

queueReturn();
export {reduceTravel,jump,moveToPart,pageTop,queueReturn};
