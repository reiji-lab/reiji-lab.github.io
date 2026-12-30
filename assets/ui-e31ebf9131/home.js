import { $, tr, moveToPart, queueReturn, reduceTravel } from './shared.js';

import {preserve as store} from './shared.js';
const f=history.state?.filters||{}, preserve=()=>store(f);
const list=$('#latest-list'),dated29=[...list.children];

const batch29=10;

const shown29=()=>Math.min(dated29.length,f.latestShown||batch29);
function latestControls29(n){
 const next=Math.min(batch29,dated29.length-n);
 if(!next)return '';
 const label=tr('More Entries','もっと見る');
 return `<button type="button" aria-controls="latest-list" data-do="more-latest" aria-label="${label} · ${tr('Show the next '+next,'次の'+next+'件を表示')}">${label}</button>`
}
function latestStatus29(n){
 const total=dated29.length;
 return n<total?tr(`Showing ${n} of ${total}`,`${total}件中${n}件を表示`):tr(`All ${total} dated entries are shown.`,`日付のある記録を全${total}件表示しました。`)
}

function extendLatest29(button){
 const list=$('#latest-list');
 if(!list||!button.isConnected||list.hasAttribute('data-unfolding'))return;
 const start=list.children.length,items=dated29.slice(start,start+batch29);
 if(!items.length)return;
 const initial=list.getBoundingClientRect().height;
 const count=f.latestShown=start+items.length;
 const status=$('#latest-status');
 const complete=()=>{
   list.removeAttribute('data-unfolding');
   if(!list.isConnected)return;
   button.outerHTML=latestControls29(count);
   status.textContent=latestStatus29(count);
   queueReturn()
 };
 list.append(...items);
 preserve();
 const first=list.children[start],prior=first.previousElementSibling.querySelector('p');
 const fits=prior&&first.getBoundingClientRect().top-prior.getBoundingClientRect().top<innerHeight*.24;
 const marker=fits?prior:first.querySelector('.plate29');
 const finalHeight=list.getBoundingClientRect().height;
 if(reduceTravel.matches||!list.animate||finalHeight<=initial){
   complete();
   moveToPart(marker,first);
   return
 }
 // Let the scroll helper measure the full destination before clipping the feed.
 // Keep its interruptible scroll and the focus on the first newly added link.
 button.setAttribute('aria-disabled','true');
 list.setAttribute('data-unfolding','');
 moveToPart(marker,first);
 const height=px=>({height:px+'px'});
 const visible=initial+innerHeight;
 // Give the visible portion most of the time, regardless of how tall ten entries are.
 const frames=visible<finalHeight?[
   {...height(initial),easing:'cubic-bezier(.33,0,.61,.55)'},
   {...height(visible),offset:.74,easing:'cubic-bezier(.24,.12,.28,1)'},
   height(finalHeight)
 ]:[{...height(initial),easing:'cubic-bezier(.3,0,.3,1)'},height(finalHeight)];
 const motion=list.animate(frames,{duration:560});
 const finish=()=>motion.finish();
 const settle=()=>{
   reduceTravel.removeEventListener('change',finish);
   window.removeEventListener('pagehide',finish);
   complete()
 };
 reduceTravel.addEventListener('change',finish);
 window.addEventListener('pagehide',finish);
 motion.finished.then(settle,settle)
}

const count=shown29();
dated29.slice(count).forEach(node=>node.remove());
$('.more29 button').outerHTML=latestControls29(count);
$('#latest-status').textContent=latestStatus29(count);
document.addEventListener('click',event=>{
 const more=event.target.closest('[data-do="more-latest"]');if(more)extendLatest29(more);
});
