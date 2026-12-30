// Only the original production hostname and previously measured routes.
const key=document.currentScript.dataset.id;
if(location.hostname==='reiji-lab.org'&&key){
 const script=document.createElement('script');
 script.async=true;
 script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(key);
 window.dataLayer=window.dataLayer||[];
 function gtag(){window.dataLayer.push(arguments)}
 gtag('js',new Date());
 gtag('config',key);
 document.head.append(script);
}
