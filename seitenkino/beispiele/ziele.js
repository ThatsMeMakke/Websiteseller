const intro = document.querySelector('#intro');
const links = [...document.querySelectorAll('.brief nav a')];
const steps = links.map(a=>document.querySelector(a.hash));
const section = document.querySelector('.brief');
const track = section.parentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let selected = -1, stride = 0, offset = 0;
function select(i) {
  if (selected === i) return;
  selected = i;
  links.forEach((a,n)=>{
    a.setAttribute('aria-current',String(i===n));
    steps[n].hidden = i!==n;
  });
}
function measure() {
  track.classList.remove('sticky');
  const vh = document.documentElement.clientHeight;
  const maxHeight = Math.max(...links.map((_,i)=>{select(i);return section.offsetHeight}));
  const fits = !reduced.matches && maxHeight <= vh;
  stride = fits ? Math.round(vh*.45) : 0;
  offset = Math.max(0,Math.floor((vh-maxHeight)/2));
  track.style.setProperty('--top',offset+'px');
  track.style.setProperty('--size',maxHeight+'px');
  track.style.setProperty('--travel',stride*3+'px');
  track.classList.toggle('sticky',fits);
}
function progress() {
  if (stride) select(Math.min(3,Math.max(0,Math.round((offset-track.getBoundingClientRect().top)/stride))));
}
function go(i) {
  select(i);
  if (stride) window.scrollBy(0,track.getBoundingClientRect().top-offset+i*stride);
  else steps[i].scrollIntoView({block:'nearest'});
}
links.forEach((a,i)=>a.onclick=e=>{
  e.preventDefault();
  go(i);
});
function layout(){
  const old=selected;
  measure();
  if(stride)progress();else select(Math.max(0,old));
}
select(0);
layout();
document.fonts.ready.then(()=>{
  layout();
  const idx=links.findIndex(a=>a.hash===location.hash);
  if(idx>=0)go(idx);
});
window.addEventListener('scroll',progress,{passive:true});
window.addEventListener('resize',layout);
reduced.addEventListener('change',layout);

let resume = !reduced.matches;
intro.muted=true;
if (!resume) intro.pause();
new IntersectionObserver(([entry])=>{
  if (!entry.isIntersecting) {
    resume = !intro.paused;
    intro.pause();
  } else if (resume && !reduced.matches && !document.querySelector('dialog').open) {
    intro.play().catch(()=>{});
  }
}).observe(intro);
reduced.addEventListener('change',()=>{if(reduced.matches)intro.pause()});
const form=document.querySelector('#anfrage');
const note=form.elements.nachricht;
note.oninput=()=>note.setCustomValidity(note.value.trim()?'':'Beschreibe dein Vorhaben kurz.');
form.onsubmit=e=>{e.preventDefault();document.querySelector('#direct').click()};
document.querySelector('#entwurf').onclick=e=>{
  const data=new FormData(form);
  e.currentTarget.href='mailto:Info@SeitenKino.de?subject='+encodeURIComponent(data.get('thema'))+'&body='+encodeURIComponent([note.value,data.get('name'),data.get('email')].join('\n'));
};

const dialog = document.querySelector('dialog');
const movie = dialog.querySelector('video');
const full = dialog.querySelector('a');
const image = full.querySelector('img');
document.querySelectorAll('[data-open]').forEach(link => link.addEventListener('click', event => {
  if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const id = link.dataset.open;
  movie.hidden = id !== 'film';
  full.hidden = !movie.hidden;
  if (movie.hidden) {
    image.alt = document.querySelector('#' + id + ' img').alt;
    image.src = full.href = link.href;
  } else {
    movie.poster = 'assets/film.webp';
    movie.src = link.href;
  }
  intro.pause();
  dialog.showModal();
  if (!movie.hidden) movie.play().catch(() => { /* Player controls remain available. */ });
}));
dialog.querySelector('button').onclick = () => dialog.close();
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
dialog.onclose = () => {
  movie.pause();
  movie.removeAttribute('src');
  movie.load();
};
