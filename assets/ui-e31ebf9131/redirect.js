// Keep bookmarks, search parameters and anchors on the same origin.
const link=document.getElementById('destination');
const url=new URL(link.href);
if(url.origin===location.origin&&url.pathname!==location.pathname){
  url.search=location.search;
  if(location.hash)url.hash=location.hash;
  link.href=url.href;
  location.replace(url.href);
}
