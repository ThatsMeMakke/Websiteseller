(()=>{
 const bar=document.querySelector('.innerNav'),button=document.querySelector('.navToggle');
 if(!bar)return;
 function menu(open){bar.classList.toggle('menuOn',open);button.setAttribute('aria-expanded',String(open))}
 button.addEventListener('click',()=>menu(!bar.classList.contains('menuOn')));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&bar.classList.contains('menuOn')){menu(false);button.focus()}});
 document.addEventListener('click',e=>{if(!bar.contains(e.target)||e.target.closest('a'))menu(false)});
 bar.addEventListener('focusout',e=>{if(!bar.contains(e.relatedTarget))menu(false)});
 const update=()=>bar.classList.toggle('deep',scrollY>45);
 update();addEventListener('scroll',update,{passive:true});
})();

;(()=>{
 const panels=Array.from(document.querySelectorAll('details:not(#meeting-details)')).filter(p=>!p.closest('form'));
 if(!panels.length)return;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){panels.forEach(p=>p.open=true);return}
 const observer=new IntersectionObserver(items=>{
  for(let row of items){
   if(!row.isIntersecting)continue;
   observer.unobserve(row.target);
   const item=row.target.parentElement;if(item.open)continue;
   item.open=true;
   const para=item.querySelector('p');if(para&&para.animate)para.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0px)'}],{duration:270,easing:'ease-out'});
  }
 },{rootMargin:'0px 0px -14% 0px'});
 for(let item of panels){const sum=item.querySelector('summary');if(!sum)continue;
  sum.addEventListener('click',()=>observer.unobserve(sum),{once:true});observer.observe(sum)}
})();
