import { $, page, tr, esc, context } from './shared.js';

const getGalleryAF=()=>context.gallery||[];
const articleID=()=>Number(page);
const captionAF=(i,k)=>getGalleryAF()[k]?.[2]||'';
const im=(key,name)=>`<img alt="${esc(name)}" src="${esc(context.images[key][0])}" draggable="false">`;
const ipath=Object.fromEntries(Object.entries(context.images||{}).map(([k,v])=>[k,v[1]]));




function ext(h,t,c='uline'){return `<a href="${esc(h)}" target="_blank" rel="noopener noreferrer" class="${c}" title="${tr('Opens in a new tab','別タブで開きます')}">${t}</a>`}

const arcArrow=(angle=0)=>`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" style="transform:rotate(${angle}deg)" aria-hidden="true"><path d="M3 12h17m-6-6 6 6-6 6"/></svg>`;
const playAF='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3 21 12 6 21Z"/></svg>';
const pauseAF='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>';

function changePlateAF(step){
 const group=getGalleryAF(),slot=$('.photoSlot');
 const current=slot.querySelector('[data-zoom]');
 const n=(group.findIndex(x=>String(x[0])===current.dataset.zoom)+step+group.length)%group.length;
 const [id,text,caption]=group[n],fig=slot.querySelector('figure');
 fig.classList.remove('figure-'+current.dataset.zoom);
 fig.classList.add('figure-'+id);current.dataset.zoom=id;
 current.querySelector('img').outerHTML=im(id,text);
 current.setAttribute('aria-label',tr('Full image · ','拡大　')+text);
 current.classList.toggle('isExcerpt',page==='29'||(page==='70'&&id==='131'));
 fig.querySelector('figcaption > span').textContent=caption;
 fig.querySelector('.plateMoves span').textContent=(n+1)+' / '+group.length;
}

function showFigAF(id,b){
 const box=$('#light'),set=getGalleryAF(articleID()),n=set.findIndex(z=>z[0]===String(id)),ttl=captionAF(articleID(),Math.max(0,n));
 const player=[28,29].includes(+page)?`<button data-listen aria-label="${tr('Play or pause','再生・一時停止')}">${$('.listenAF audio').paused?playAF:pauseAF}</button>`:'';
 const next=step=>`<button data-lightstep="${step}" aria-label="${step<0?tr('Previous','前へ'):tr('Next','次へ')}">${arcArrow(step<0?180:0)}</button>`;
 box.classList.add('viewAF');box.dataset.plate=String(id);
 box.innerHTML=`<div class="lbar"><h2 id="ltitle">${esc(ttl)}</h2><div class="lightOpts">${player}<button data-do="scale" aria-pressed="false">${tr('Zoom in','拡大')}</button><button data-do="close">${tr('Close','閉じる')}　×</button></div></div>
 <div class="viewport" tabindex="0">${String(id)==='15'?'<span class="leafAF">'+im(id,ttl)+'</span>':im(id,n>=0?set[n][1]:ttl)}</div>
 <div class="lpFoot">${ipath[id]?ext(ipath[id],tr('Original image','原寸画像')+' ↗'):''}${set.length>1?`<div>${next(-1)}<span role="status">${n+1} / ${set.length}</span>${next(1)}</div>`:''}</div>`;
 if(!box.open){box.showModal();box.addEventListener('close',()=>{box.classList.remove('viewAF');box.textContent='';if(b?.isConnected)b.focus({preventScroll:true})},{once:true})}
 box.querySelector('[data-do="close"]').focus({preventScroll:true});
 const view=box.querySelector('.viewport');
 let drag;
 view.querySelector('img').addEventListener('click',()=>{if(!drag?.moved)box.querySelector('[data-do="scale"]').click()});
 view.addEventListener('pointerdown',e=>{drag=null;if(e.pointerType!=='mouse'||!view.classList.contains('scaled'))return;drag={x:e.clientX,y:e.clientY,l:view.scrollLeft,t:view.scrollTop,moved:false};view.setPointerCapture(e.pointerId)});
 view.addEventListener('pointermove',e=>{if(!drag||!view.hasPointerCapture(e.pointerId))return;view.scrollTo(drag.l+drag.x-e.clientX,drag.t+drag.y-e.clientY);drag.moved=true})
}
function flipAF(step){
 if(getGalleryAF(articleID()).length<2)return;
 const set=getGalleryAF(articleID()),n=set.findIndex(it=>it[0]===$('#light').dataset.plate);
 showFigAF(set[(n+step+set.length)%set.length][0]);$('#light [data-lightstep="'+step+'"]').focus()
}
document.addEventListener('keydown',e=>{
 if(!context.gallery)return;
 if($('#light').open&&['ArrowLeft','ArrowRight'].includes(e.key)&&!$('#light .scaled')){e.preventDefault();flipAF(e.key==='ArrowLeft'?-1:1)}
 if(e.key==='Escape')document.querySelectorAll('.mobileIndex[open]').forEach(x=>{x.open=false;x.querySelector('summary').focus()})
});
document.addEventListener('click',e=>{
 if(!context.gallery)return;
 const btn=e.target.closest('button,a');
 document.querySelectorAll('.mobileIndex[open]').forEach(x=>{if(!x.contains(e.target)||btn)x.open=false});
 if(!btn)return;
 const q=btn.dataset;
 if(q.step)changePlateAF(+q.step);
 if(q.lightstep)flipAF(+q.lightstep);
 if(q.to==='comment'&&$('.aiFold'))$('.aiFold').open=true;
 if('listen' in q){
   const player=$('.listenAF audio');
   if(player.paused)player.play().catch(()=>{player.controls=true;player.style.display='block'});else player.pause()
 }

if(btn.matches('.articleAF a[data-to]'))e.preventDefault();

},true)

function showImage(i,b){if(context.gallery){showFigAF(i,b);return}
let light=$('#light'),desc=b.querySelector('img').alt;
light.innerHTML=`<div class="lbar"><h2 id="ltitle">${esc(desc)}</h2><div class="lightOpts">${ipath[i]?ext(ipath[i],tr('Original image','原寸画像')):''}<button data-do="scale" aria-pressed="false">${tr('Zoom in','拡大')}</button><button data-do="close">${tr('Close','閉じる')}　×</button></div></div><div class="viewport" tabindex="0">${im(i,desc)}</div>`;
light.showModal();light.querySelector('[data-do="close"]').focus()}

export {showImage};
