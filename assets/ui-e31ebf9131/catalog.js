export function catalogue(context, state, renderRow) {
 const {page, lang, db, chapters, areas, recent29, search, indexURL} = context;
 const f=state, findAJ=x=>search?.[x.i]||'';
 const subjectItem=renderRow, resultRow=renderRow;
 const tag=()=>`<a class="uline" href="${indexURL}">${name('I')}</a>`;
 const by=id=>db.find(k=>k.i===+id);

const tr=(e,j)=>lang==='ja'?j:e, pick=a=>tr(...a),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const names={P:['Performances','演奏'],W:['Creative Works','創作'],R:['Explorations & Research','探究・研究'],U:['Tools & Instruments','ツール・楽器'],T:['Themes','テーマから探す'],I:['All records','全記録'],D:['Resources','資料'],about:['About Reiji','禮司について'],home:['Home','ホーム']};
const topics=[null,['Musical Interpretation','演奏解釈','What should linger through a rest?','休符の間、どの音を残すか。',20],['Melody, Arrangement & Improvisation','旋律・編曲・即興','How can an ensemble play a bird’s call?','鳥の声を合奏に移すには。',29],['Mathematics & Geometry','数学・幾何学','How can you hold a four-dimensional object?','四次元の図形を手に取るには。',38],['Iteration, Orbits & Fractals','反復・軌道・フラクタル','What appears as the picture grows?','拡大すると、どんな形が現れるか。',35],['Tuning, Harmony & Notation','音律・和声・記譜','When is a small pitch difference worth keeping?','どんなときに、音のずれを残すか。',43],['Waves, Harmonics & Timbre','波・倍音・音色','How does a sound fade?','音はどう消えていくか。',50],['Instruments & Interfaces','楽器・鍵盤・操作','Which pitches need their own keys?','どの音に専用の鍵が必要か。',70]];
const theme=n=>pick(topics[n]),question=n=>pick(topics[n].slice(2)),name=k=>names[k]?pick(names[k]):by(k)?pick(by(k).title):theme(+k.slice(1));

function searchIcon(){return '<i class="glass" aria-hidden="true"></i>'}

const subjects29={
 tuning:{short:['Tuning','音律'],title:['Tuning & Musical Structure','音律と音楽構造'],image:130,within:x=>x.t.includes(5)||x.t.includes(2)||x.i===63},
 acoustics:{short:['Acoustics','音響'],title:['Sound & Acoustics','音と音響'],image:85,within:x=>x.t.includes(6)},
 mathematics:{short:['Mathematics','数学'],title:['Mathematics','数学'],image:26,within:x=>x.t.includes(3)||x.t.includes(4)},
 performance:{short:['Instruments & Performance','楽器と演奏'],title:['Instruments & Performance','楽器と演奏'],image:54,within:x=>x.act.includes('P')||x.t.includes(7)},
 resources:{short:['Tools & Resources','ツール・資料'],title:['Tools & Resources','ツール・資料'],within:x=>/[UD]/.test(x.act)}
};
for(const [k,o] of Object.entries(subjects29))names[k]=o.title;

const sectionRows=()=>db;
const isArea=()=>Object.hasOwn(areas,page);
const areaRows=()=>sectionRows().filter(subjects29[page].within);

const archiveModes=()=>[['',tr('By subject','テーマ別')],['new',tr('Newest first','新しい順')],['old',tr('Oldest first','古い順')],['title',tr('By title','題名順')]];
const sectionOrder=key=>archiveModes().find(([k])=>k===key)?.[1];
const shortRecord=x=>[22,23,24].includes(x.i)?undefined:recent29[x.i];
const titleForListing=x=>pick(shortRecord(x)?.[0]||x.title)+(shortRecord(x)||!x.bwv?'':' BWV '+x.bwv);
const ordered=(rows,sort)=>{
 const collator=new Intl.Collator(lang,{numeric:true,sensitivity:'base'});
 return [...rows].sort((a,b)=>{
  if(sort==='title')return collator.compare(titleForListing(a),titleForListing(b));
  if(!a.date||!b.date)return Number(!!b.date)-Number(!!a.date);
  return (sort==='new'?-1:1)*a.date.localeCompare(b.date)
 })
};
function contentsOf(rows){
 if(f.sort==='title')return [{label:tr('By title','題名順'),items:ordered(rows,'title')}];
 if(f.sort==='old'||f.sort==='new'){
   const years=new Map();
   for(const x of ordered(rows,f.sort)){
     const yr=x.date.slice(0,4);
     if(!years.has(yr))years.set(yr,[]);
     years.get(yr).push(x)
   }
   return Array.from(years,([yr,items])=>({label:yr?yr+tr('','年'):tr('Undated','日付未記載'),items,order:yr?f.sort:'title'})).map(g=>g.order==='title'?{...g,items:ordered(g.items,'title')}:g)
 }
 const used=new Set(),pool=new Map(rows.map(x=>[x.i,x])),grouped=[];
 for(const [key,ids,intro] of chapters[page]){
   const matches=[];
   for(const id of ids)if(pool.has(id)&&!used.has(id)){matches.push(pool.get(id));used.add(id)}
   if(matches.length)grouped.push({label:pick(key),items:ordered(matches,'new'),order:'new',intro:pick(intro)})
 }
 const rest=rows.filter(x=>!used.has(x.i));
 if(rest.length)grouped.push({label:tr('Other entries','その他の記録'),items:ordered(rest,'new'),order:'new'});
 return grouped
}

// The reading order and the search facets are independent.
const summariesEnabled=()=>f.notes!==false;
const appliedFilters=()=>['q','part','year','act','t'].filter(k=>f[k]).length;
function studyLabels(){
 const n=appliedFilters();
 return searchIcon()+'<span>'+tr('Search & filters','検索・絞り込み')+(n?' ('+n+')':'')+'</span>'
}
function hasFacet(r){
 if(!f.part)return true;
 return chapters[page][Number(f.part)-1][1].includes(r.i);
}

function numberOf(n){return tr(n+(n===1?' entry':' entries'),n+'件')}
function archiveRail(groups,n){
 const nav=groups.length>1?`<nav aria-label="${tr('Jump to a section','一覧の目次')}">${groups.map((g,i)=>`<button class="jumpChapter" data-to="chapter-${i}" aria-controls="chapter-${i}" aria-label="${esc(g.label+', '+numberOf(g.items.length))}"><span>${esc(g.label)}</span><span class="tocCount">${g.items.length}</span></button>`).join('')}</nav>`:'';
 const clear=appliedFilters()?`<button data-resetstudy>${tr('Clear filters','絞り込みを解除')}</button>`:'';
 return `<div class="tocRail"><div class="tocInner" id="readingOrder" tabindex="-1">
 <div class="tocTitle"><span role="status" aria-atomic="true">${appliedFilters()?tr(n+' of '+numberOf(areaRows().length),'全'+areaRows().length+'件中 '+n+'件'):nav?tr('Contents','目次')+'<span class="tocTotal">'+tr(numberOf(n),'全'+numberOf(n))+'</span>':tr('All '+numberOf(n),'全'+numberOf(n))}</span>${clear}</div>
 ${nav}
 <button class="backToOrder" data-to="archive"><span aria-hidden="true">↑</span> ${tr('Back to sort & search','並び順・検索に戻る')}</button></div></div>`
}
function chapterBlock(g,i){
 const note=!appliedFilters()&&g.intro?`<p class="chapterLead">${esc(g.intro)}</p>`:'';
 const caption=g.order&&g.items.length>1?`<span class="orderHint">${esc(sectionOrder(g.order))}</span>`:'';
 return `<section class="bookPart" id="chapter-${i}" aria-labelledby="chapter-title-${i}" tabindex="-1">
   <div class="partTitle"><h3 id="chapter-title-${i}">${esc(g.label)}</h3>${caption}<button data-to="archive" aria-label="${tr('Back to contents','目次に戻る')}" class="smallUp"><span aria-hidden="true">↑</span></button></div>
   ${note}
   <div class="entryRun">${g.items.map(subjectItem).join('')}</div>
 </section>`
}
function areaList(){
 const rows=matchSet().filter(hasFacet),n=rows.length;
 if(!n)return `<div class="currentSlice" role="status">${tr('No matching entries.','条件に合う記録がありません。')}<button data-resetstudy>${tr('Clear filters','条件を解除')}</button></div>`;
 const groups=contentsOf(rows);
 return `<div class="reader29${summariesEnabled()?' summariesOn':''}${groups.length===1?' singleGroup':''}">
 ${archiveRail(groups,n)}<div class="chapterSet">
 ${groups.map(chapterBlock).join('')}
 <div class="bottomReturn"><button data-to="archive">↑　${tr('Back to all entries','記録一覧の先頭へ')}</button></div></div></div>`
}

const special={P:[[1,15,'Inventions','インヴェンション'],[16,21,'Well-Tempered Clavier','平均律クラヴィーア曲集'],[22,24,'Sinfonias','シンフォニア'],[25,27,'Arrangements & improvisation','編曲・即興']],W:[[28,29,'Compositions','作曲'],[25,26,'Arrangements','編曲'],[27,27,'Improvisation','即興'],[38,38,'Models','造形']],R:[[30,39,'Mathematics & space','数学・空間・自然現象'],[40,53,'Tuning & acoustics','音律・音響'],[54,70,'Design & testing','設計・検証']],U:[[55,56,'Browser apps','ブラウザで試す'],[60,60,'Desmos','Desmos'],[61,63,'Python','Python'],[71,71,'RTS-05 keyboard','RTS-05 鍵盤'],[54,70,'Design & guides','制作記・ガイド']],D:[[25,44,'Scores & audio','譜面・音源'],[49,51,'Tuning files','音律設定'],[61,63,'Python','Python'],[70,70,'Reports & software','研究資料・ソフトウェア']]};
const clearFold=s=>s.normalize('NFKC').toLowerCase().replace(/[\s.,・ー─‒–—:_&\-\/]/g,'');
const isTheme=()=>/^T\d/.test(page);

const scaleViews=[
['Scales & ratios','音階と比',[4,12,28,29,40,41,42,43,44,46,47,48,49,50,51,52,54,55,61,70,71]],
['Harmonic function','和音の働き',[3,4,5,7,9,10,11,12,13,18,27,51]],
['Notation & listening','記譜と聴き分け',[18,28,29,44,46,48,52,54,55]]];

function matchSet(){
let r=sectionRows().filter(x=>(subjects29[page]?.within(x)||page==='I'||isTheme()&&x.t.includes(+page[1])||!isTheme()&&x.act.includes(page))&&(!f.act||x.act.includes(f.act))&&(!f.t||x.t.includes(+f.t))&&(!f.year||(f.year==='nd'?!x.date:x.date.startsWith(f.year)))&&(!f.angle||scaleViews[+f.angle-1][2].includes(x.i))&&(!f.available||x.act.includes('D')));
if(f.sub&&special[page]){let [a,b]=special[page][f.sub-1];r=r.filter(x=>x.i>=a&&x.i<=b&&(page!=='U'||a!==54||[54,57,70].includes(x.i)))}
if(f.q){r=r.filter(x=>{const more={22:'パイプオルガン 教会 Garnier organ ガルニエ',23:'ピアノ Piano',24:'ピアノ Piano',25:'Cantata カンタータ',26:'ピアノ 独奏 編曲 演奏 トッカータとフーガ ニ短調 オルガン Toccata and Fugue Piano arrangement solo organ',27:'14のカノン',29:'birds 鳥の声',38:'120cell 正120胞体 立体模型',55:'temperament TET',70:'Reiji Tuning System 05 Reiji Exact Audio Engine 7 limit Euler lattice オイラー格子'};let corpus=[...(page==='I'?[findAJ(x)]:[]),...x.title,...x.blurb,...(x.i===24?['Piano','ピアノ']:[]),x.bwv?'BWV'+x.bwv+' バッハ Bach':'',...(isArea()?chapters[page].filter(g=>g[1].includes(x.i)).flatMap(g=>g[0]):[]),...(isArea()&&recent29[x.i]?recent29[x.i].flat():[]),...(isArea()?areas[page].picks.filter(row=>x.i===row[0]).flatMap(row=>row.slice(2).flat()):[]),x.i<16?'インベンション':'',x.date,more[x.i]||'',...x.t.flatMap(t=>topics[t].slice(0,2)),...x.files].map(v=>clearFold(v));return corpus.some(v=>v.includes(clearFold(f.q)))||f.q.trim().split(/\s+/).every(q=>corpus.some(v=>v.includes(clearFold(q))))})}
if(f.sort==='title')r.sort((a,b)=>pick(a.title).localeCompare(pick(b.title),lang,{numeric:true}));else if(f.order==='new'||page==='I'||subjects29[page])r.sort((a,b)=>b.date.localeCompare(a.date));else if(page==='U')r.sort((a,b)=>[55,56,71,60,54,57,70,61,62,63].indexOf(a.i)-[55,56,71,60,54,57,70,61,62,63].indexOf(b.i));else if(isTheme()){let lead=topics[+page[1]][4];r.sort((a,b)=>+(b.i===lead)-+(a.i===lead))}
return r
}

function listing(){let rows=matchSet();return `<p class="count" role="status">${tr(rows.length+(rows.length===1?' record':' records'),rows.length+' 件')}</p>${rows.length?rows.map(resultRow).join(''):`<div class="empty"><p>${tr('No records match these filters.','この条件に合う記録はありません。')}</p><button class="uline" data-do="clear">${tr('Reset filters','条件を解除')}</button>　${tag('I')}</div>`}`}

return {listing,areaList,studyLabels,archiveModes,summariesEnabled,appliedFilters,matchSet}
}
