// Old bookmarks and switches used by the original pages.
function followOldBookmarks(){
 const root=document.documentElement, path=location.pathname, key=location.hash.slice(1);
 const url=new URL(location.href);
 if(root.dataset.page==='home'){
   const ja=root.lang==='ja';
   const aliases={profile:'/about/',email:'/about/#about-contact',pickup:'/#selected-works'};
   if(Object.hasOwn(aliases,key)){
     const dest=new URL((ja?'/ja':'')+aliases[key],url);
     dest.search=url.search;
     location.replace(dest.href);
   }
 }
 if(root.dataset.page==='57'){
   const request=url.searchParams.get('lang');
   const pref=['ja','en'].includes(request)?request:key.match(/-(ja|en)(?:-title)?$/)?.[1];
   if(pref==='ja'&&root.lang==='en')url.pathname='/ja'+path;
   if(pref==='en'&&root.lang==='ja')url.pathname=path.slice(3);
   if(pref)url.searchParams.delete('lang');
   url.hash=key.replace(/^(?:lang-ja|lang-en)$/,'main').replace(/-(?:en|ja)(?:-title)?$/,'').replace('background-title','background');
   if(url.href!==location.href)location.replace(url.href);
 }
}
followOldBookmarks();
window.addEventListener('hashchange',followOldBookmarks);
