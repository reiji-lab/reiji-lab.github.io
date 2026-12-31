import { $, context, isArea, jump, moveToPart } from './shared.js';

import {preserve as store} from './shared.js';
import {catalogue} from './catalog.js';
const originals=new Map(Array.from(document.querySelectorAll('#results [data-record]'),el=>[el.dataset.record,el.outerHTML]));
let f=history.state?.filters||{};
const preserve=()=>store(f);
let actions;
function bind(){
 actions=catalogue(context.catalog,f,item=>originals.get(String(item.i)));
}
bind();
const studyLabels=()=>actions.studyLabels(), areaList=()=>actions.areaList(),listing=()=>actions.listing();

function refreshStudy(){
 document.querySelectorAll('[data-order]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.order===(f.sort||'')));
 document.querySelectorAll('.areaControls select').forEach(s=>s.value=f[s.dataset.filter]||'');
 $('[data-lookup]').innerHTML=studyLabels();
 $('#results').innerHTML=areaList();
 scheduleContents();
 preserve()
}
let frameForBook=0, lastChapter;
function scheduleContents(){
 if(frameForBook||!isArea())return;
 frameForBook=requestAnimationFrame(()=>{
   frameForBook=0;
   const nav=$('.tocInner nav');
   if(!nav)return;
   const mark=$('.top29').offsetHeight+42;
   let active=0;
   document.querySelectorAll('.bookPart').forEach((section,i)=>{
     if(section.getBoundingClientRect().top<mark)active=i
   });
   if($('.chapterSet').getBoundingClientRect().bottom<innerHeight-40)active=nav.children.length-1;
   [...nav.children].forEach((x,i)=>{
    if(i===active){if(!x.hasAttribute('aria-current'))x.setAttribute('aria-current','location')}
    else x.removeAttribute('aria-current')
   });
   // Reveal a new chapter only inside the rail. Respect manual scrolling and keyboard focus.
   const item=nav.children[active];
   if(!item || item===lastChapter)return;
   lastChapter=item;
   const list=nav.scrollHeight>nav.clientHeight?nav:nav.parentElement;
   if(list.scrollHeight<=list.clientHeight || list.contains(document.activeElement))return;
   const row=item.getBoundingClientRect(), view=list.getBoundingClientRect();
   if(row.top<view.top || row.height>view.height)list.scrollTop+=row.top-view.top;
   else if(row.bottom>view.bottom)list.scrollTop+=row.bottom-view.bottom;
 })
}
window.addEventListener('scroll',scheduleContents,{passive:true});
function refitContents(){lastChapter=null;scheduleContents()}
window.addEventListener('resize',refitContents,{passive:true});
document.fonts.ready.then(refitContents);
document.addEventListener('change',e=>{
 if(e.target.id!=='summaries'||!isArea())return;
 f.notes=e.target.checked;
 $('.reader29')?.classList.toggle('summariesOn',f.notes);scheduleContents();preserve()
});
document.addEventListener('click',e=>{
 if(!isArea())return;
 const hit=e.target.closest('button');if(!hit)return;
 const ds=hit.dataset;
 if('lookup' in ds){
   f.open=!f.open;$('#refine').hidden=!f.open;hit.setAttribute('aria-expanded',!!f.open);preserve();
   if(f.open){if($('#refine').getBoundingClientRect().bottom>innerHeight)jump('archive',null);$('#q').focus({preventScroll:true})}
 }else if('resetstudy' in ds){
   const scrolled=$('#archive').getBoundingClientRect().top<0;
   f={open:f.open,sort:f.sort,notes:f.notes};bind();$('#q').value='';refreshStudy();
   if(scrolled)jump('archive',null);
   if(f.open)$('#q').focus({preventScroll:true});else $('[data-lookup]').focus({preventScroll:true})
 }else if('order' in ds){f.sort=ds.order;refreshStudy()}
});

function refreshList(){if(isArea()){refreshStudy();return}let count=Object.entries(f).filter(([k,v])=>v&&!['open','q'].includes(k)).length;let label=$('.filterctrl span');if(label)label.textContent=count?' ('+count+')':'';$('#results').innerHTML=listing();preserve()}
document.addEventListener('input',e=>{if(e.target.id==='q'){f.q=e.target.value;refreshList()}});
document.addEventListener('change',e=>{if(e.target.dataset.filter){f[e.target.dataset.filter]=e.target.type==="checkbox"?e.target.checked:e.target.value;refreshList()}});

function restore(){
 const query=$('#q');
 if(query)query.value=f.q||'';
 for(const el of document.querySelectorAll('[data-filter]')){
   const val=f[el.dataset.filter];
   if(el.type==='checkbox')el.checked=!!val;else el.value=val||'';
 }
 if(isArea()){
   $('#summaries').checked=f.notes!==false;
   $('#refine').hidden=!f.open;
   $('[data-lookup]').setAttribute('aria-expanded',!!f.open);
 }else $('[data-do="filters"]')?.setAttribute('aria-expanded',!!f.open);
 refreshList();
}
document.addEventListener('click',event=>{
 const btn=event.target.closest('[data-do]');
 if(btn?.dataset.do==='filters'){f.open=!f.open;btn.setAttribute('aria-expanded',!!f.open);preserve()}
 if(btn?.dataset.do==='clear'){
    f={};bind();restore();
    $('#q').focus({preventScroll:true});if($('#q').getBoundingClientRect().top<0)moveToPart($('#q'),$('#q'),true);
 }
});
if(history.state?.filters)restore();
scheduleContents();
