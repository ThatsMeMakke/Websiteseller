(()=>{
 const $=s=>document.querySelector(s),nl=document.documentElement.lang==='nl';
 const media={
   kino:['/kino/assets/city.webp','/kino/assets/title.webp','/kino/assets/weld.webp'],
   installation:['/kino/assets/shk2.webp','/kino/assets/shk.webp','/kino/assets/heizraum.webp'],
   bauunternehmer:['/kino/assets/haus-4.webp','/kino/assets/haus-2.webp','/kino/assets/haus-3.webp']
 };
 const pick=(choice,n)=>media[choice.dataset.trade][n-1];
 window.skShow=(choice,n)=>{
   if(!media[choice.dataset.trade])return false;
   const picture=$('#enlarge'),movie=$('#spot'),ad=choice.dataset.trade==='kino'&&n===1;
   $('#example').href=choice.dataset.url;
   $('#poster').hidden=true;picture.hidden=ad;movie.hidden=!ad;
   if(ad){
     movie.poster='/kino/assets/ufo.webp';movie.src='/kino/assets/ufo.mp4';movie.setAttribute('aria-label',nl?'Ufo in de werkplaats':'Ein UFO in der Werkstatt');
   }else{
     const img=picture.querySelector('img');img.src=pick(choice,n);img.alt=choice.textContent;
     picture.querySelector('span').textContent=nl?'Afbeelding vergroten ↗':'Motiv vergrößern ↗';
   }
   return true;
 };
 window.skZoom=(choice,n)=>{
   if(!media[choice.dataset.trade])return false;
   const dialog=$('#zoom'),a=dialog.querySelector('a'),img=dialog.querySelector('img');
   img.src=a.href=pick(choice,n);img.alt=choice.textContent;
   a.setAttribute('aria-label',nl?'Afbeelding openen':'Bild öffnen');dialog.showModal();return true;
 };
 const bar=$('#invite'),pilot=$('#pilot');
 if(nl&&bar){
   const hide=()=>{bar.hidden=true;try{sessionStorage.setItem('test-nl','1')}catch{}};
   bar.hidden=!!location.hash;try{if(sessionStorage.getItem('test-nl'))bar.hidden=true}catch{}
   bar.querySelector('button').onclick=hide;
   bar.querySelector('a').onclick=()=>{hide();pilot.checked=true;pilot.dispatchEvent(new Event('input',{bubbles:true}))};
   bar.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 }
 if(pilot&&new URLSearchParams(location.search).get('testbetrieb')==='1'){
   pilot.checked=true;
   const general=document.querySelector('[name="thema"]');
   if(general&&general!==pilot)general.checked=false;
   pilot.dispatchEvent(new Event('change',{bubbles:true}));
 }
})();

if(new URLSearchParams(location.search).get('thema')==='website'){
 for(const item of document.querySelectorAll('input[name="thema"]'))item.checked=item.value==='Website';
}
