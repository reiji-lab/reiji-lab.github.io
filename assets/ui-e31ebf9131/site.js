import { $, lang, tr, jump, pageTop, queueReturn } from './shared.js';

import {showImage} from './gallery.js';
const nav=$('#nav');
function openMenu(){nav.showModal()}
function focusSection(id){
 if(id==='comment'&&$('.aiFold'))$('.aiFold').open=true;
 const node=document.getElementById(id);
 if(node){jump(id);return true}
 return false;
}
document.addEventListener('click',e=>{
 const el=e.target.closest('a,button,dialog');
 if(!el||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
 let {do:act,zoom:img,to:target}=el.dataset;
 if(el.matches('a.lang')){
   try{
     const nodes=[...document.querySelectorAll('main .docPart,main section[id],main [data-place],#latest-list > [id]')];
     const nearest=nodes.reverse().find(x=>x.getClientRects().length&&x.getBoundingClientRect().top<$('.top').offsetHeight+90);
     const parent=nearest?.closest('section[id]');
     if(nearest&&scrollY>160)sessionStorage.setItem('language-transfer',JSON.stringify({
       path:el.pathname,time:Date.now(),id:nearest.id,place:nearest.dataset.place,
       section:parent?.id,offset:nearest.getBoundingClientRect().top,comment:!!$('.aiFold[open]'),
       filters:history.state?.filters
     }));
   }catch{}
   return;
 }
 if(el.tagName==='A'&&el.target!=='_blank'&&el.origin===location.origin&&el.pathname===location.pathname&&el.search===location.search){
    if(nav.open)nav.close();
    e.preventDefault();
    if(el.hash){
       const id=decodeURIComponent(el.hash.slice(1));
       if(focusSection(id))history.replaceState(history.state,'',el.hash);
    }else{
       history.replaceState(history.state,'',location.pathname+location.search);pageTop();
    }
    return;
 }
 if(nav.open&&el.tagName==='A')nav.close();
 if(img){e.preventDefault();showImage(img,el);return}
 if(target){e.preventDefault();focusSection(target);return}

if(el.tagName==='DIALOG'){if(el===e.target&&el===$('#nav')){let r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientY>r.bottom)el.close()}return}

switch(act){

case 'close':el.closest('dialog').close();break;
case 'top':history.replaceState(history.state,'',location.pathname+location.search);pageTop();break;
case 'scale':{let v=$('.viewport'),on=v.classList.toggle('scaled');el.setAttribute('aria-pressed',on);el.textContent=on?tr('Fit','全体'):tr('Zoom in','拡大');v.scrollLeft=(v.scrollWidth-v.clientWidth)/2;v.scrollTop=(v.scrollHeight-v.clientHeight)/2;v.focus();break}
case 'menu':openMenu();break;

}

});

if(location.hash==='#comment'&&$('.aiFold'))$('.aiFold').open=true;
try{
 const saved=JSON.parse(sessionStorage.getItem('language-transfer')||'null');
 sessionStorage.removeItem('language-transfer');
 if(saved&&saved.path===location.pathname&&Date.now()-saved.time<15000&&!location.hash){
   if(saved.filters)history.replaceState({...history.state,filters:saved.filters},'');
   if(saved.comment&&$('.aiFold'))$('.aiFold').open=true;
   window.addEventListener('pageshow',async()=>{
     await document.fonts.ready;
     const exact=saved.id?document.getElementById(saved.id):saved.place?[...document.querySelectorAll('[data-place]')].find(n=>n.dataset.place===saved.place):null;
     const target=exact||document.getElementById(saved.section);
     if(target){
       const offset=exact?Math.max(saved.offset,-target.offsetHeight+120):$('.top').offsetHeight+35;
       window.scrollBy(0,target.getBoundingClientRect().top-offset);
     }
   },{once:true});
 }
}catch{}
document.fonts.ready.then(queueReturn);
