'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover:hover) and (pointer:fine)');
const scenes = [
  {name:'Загородный дом, визуализация', markers:[[62,37,'Деревянный фасад'],[82,62,'Панорамные окна']]},
  {name:'Городская квартира, визуализация',markers:[[58,42,'Фактурная штукатурка'],[79,68,'Натуральный текстиль']]},
  {name:'СПА-комплекс, фото с объекта',markers:[[64,32,'Деревянные рейки'],[78,63,'Зона отдыха']]}
];
let sceneIndex = 0, requestedScene = 0;
async function setScene(next) {
  const index = requestedScene = (next + scenes.length) % scenes.length;
  const image = $$('.scene')[index];
  if (image.dataset.src) {
    const src = innerWidth <= 900 && image.dataset.small || image.dataset.src;
    if (image.getAttribute('src') !== src) image.src = src;
    try { await image.decode(); }
    catch { if (!image.naturalWidth) return; }
    if (requestedScene !== index) return;
  }
  sceneIndex = index;
  const scene = scenes[sceneIndex];
  $$('.scene').forEach((image,i)=>image.classList.toggle('active',i===sceneIndex));
  $$('.spot').forEach((spot,i)=>{
    const [x,y,name] = scene.markers[i];
    spot.style.setProperty('--x',x+'%');
    spot.style.setProperty('--y',y+'%');
    spot.querySelector('span').textContent=name;
    spot.setAttribute('aria-label',name);
    spot.setAttribute('aria-expanded','false');
  });
  $('#current').textContent = String(sceneIndex+1).padStart(2,'0');
  $('.progress i').style.transform = 'translate('+sceneIndex*100+'%,-.5px)';
  $('#scene-name').textContent=scene.name;
  $('.hero').dataset.scene=sceneIndex;
}
setScene(0);
$('.carousel .prev').onclick=()=>setScene(requestedScene-1);
$('.carousel .next').onclick=()=>setScene(requestedScene+1);
document.addEventListener('click',evt=>{
  const hit=evt.target.closest('.spot');
  $$('.spot').forEach(spot=>spot.setAttribute('aria-expanded',String(hit===spot && spot.getAttribute('aria-expanded')!=='true')));
});
function swipe(element,change) {
  let start;
  element.addEventListener('touchstart',e=>{
    start=e.touches.length===1 && !e.target.closest('button,a') ? e.touches[0] : null;
  },{passive:true});
  element.addEventListener('touchend',e=>{
    if(!start) return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>52 && Math.abs(dx)>Math.abs(dy)*1.5) change(dx<0?1:-1);
    start=null;
  },{passive:true});
}
swipe($('.hero'),delta=>setScene(requestedScene+delta));
$('#navigation nav').replaceChildren(...$$('header nav a').map(link=>link.cloneNode(true)));
$$('[data-open]').forEach(button=>button.onclick=()=>{
  const dialog=document.getElementById(button.dataset.open);
  button.closest('dialog')?.close();
  dialog.showModal();
  dialog.scrollTop=0;
  if(dialog.id==='film') $('video').play().catch(()=>{});
});
$$('dialog').forEach(dialog=>{
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect();
    const backdrop=e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);
    if(e.target.closest('a[href^="#"]')||backdrop)dialog.close();
  });
});
$('#film').onclose=()=>{ $('video').pause(); $('video').currentTime=0; };
$('#order').onclose=()=>$('#copy-status').textContent='';
$('#copy-phone').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('.contact-row a').href.slice(4));
    $('#copy-status').textContent='Номер скопирован';
  }catch{
    const range=document.createRange();
    range.selectNodeContents($('.contact-row a'));
    const selection=getSelection();
    selection.removeAllRanges(); selection.addRange(range);
    $('#copy-status').textContent='Номер выделен для копирования';
  }
};
$$('details').forEach(item=>item.addEventListener('toggle',()=>{
  if(item.open)$$('details').forEach(other=>{if(other!==item)other.open=false;});
}));
function chooser(selector,onChange) {
  const items=$$(selector);
  items.forEach(button=>button.onclick=()=>{
    items.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    onChange(button);
  });
}
chooser('[data-filter]',button=>{
  const type=button.dataset.filter;
  $$('[data-project]').forEach(card=>card.hidden=type!=='all' && card.dataset.type!==type);
});
const projects=[
  {photos:[['house','Дом среди сосен']],description:'Два этажа, угловое остекление и широкая терраса. Камень и вертикальные деревянные рейки связывают фасад с окружающим лесом.'},
  {photos:[['flat','Кухня-гостиная']],description:'Встроенная кухня в отделке из тёмного дерева переходит в светлую гостиную у панорамных окон. Мягкий свет над рабочей поверхностью отделяет кухню от зоны отдыха.'},
  {photos:[['dining','Столики у окна'],['restaurant','Обеденный зал'],['bar','Барная стойка'],['site','Этап отделки'],['bar-before','Монтаж каркаса стойки']],description:'Большие окна по периметру зала, открытые коммуникации под потолком и барная стойка с облицовкой под мрамор.'},
  {photos:[['spa','Зона отдыха'],['lobby','Холл'],['mosaic','Хаммам'],['sauna','Сауна'],['lounge','Шезлонги']],description:'От деревянных реек в холле до мелкой мозаики в хаммаме. Скрытая подсветка подчёркивает рельеф стен и контуры скамей.'}
];
let projectIndex=0,photoIndex=0;
function photo(offset) {
  const {photos,description}=projects[projectIndex];
  photoIndex=(photoIndex+offset+photos.length)%photos.length;
  const card=$('[data-project="'+projectIndex+'"]');
  const [file,alt]=photos[photoIndex];
  $('#gallery img').src='assets/'+file+'.webp';
  $('#gallery img').alt=alt;
  $('#gallery small').textContent=photos.length===1?'Визуализация':alt+' · '+(photoIndex+1)+' / '+photos.length;
  $('#project-title').textContent=card.querySelector('strong').textContent;
  $('#gallery p').textContent=description;
  $$('.gallery-photo button').forEach(button=>button.hidden=photos.length===1);
}
$$('[data-project]').forEach(card=>{
  card.onclick=()=>{
    projectIndex=Number(card.dataset.project);
    photoIndex=0;photo(0);$('#gallery').showModal();$('#gallery').scrollTop=0;
  };
  const cover=card.querySelector('div');
  card.onpointermove=evt=>{
    if(!fine.matches||reduced.matches)return;
    const r=card.getBoundingClientRect();
    cover.style.setProperty('--rx',(0.5-(evt.clientY-r.top)/r.height)*8+'deg');
    cover.style.setProperty('--ry',((evt.clientX-r.left)/r.width-.5)*9+'deg');
  };
  card.onpointerleave=()=>{cover.style.removeProperty('--rx');cover.style.removeProperty('--ry');};
});
$('#gallery .prev').onclick=()=>photo(-1);
$('#gallery .next').onclick=()=>photo(1);
swipe($('.gallery-photo'),photo);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')$$('.spot').forEach(spot=>spot.setAttribute('aria-expanded','false'));
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  const delta=e.key==='ArrowRight'?1:-1;
  if($('#gallery').open)photo(delta);
  else if(!$('#home').contains(e.target) && e.target!==document.body)return;
  else if(!document.querySelector('dialog[open]') && scrollY<innerHeight/2)setScene(requestedScene+delta);
});
const range=$('.compare-view input');
range.oninput=()=>{
  $('.compare-view').style.setProperty('--split',range.value+'%');
  range.setAttribute('aria-valuetext',range.value+'% до ремонта');
};
range.oninput();
chooser('[data-pair]',button=>{
  const pair=button.dataset.pair;
  $('#before-photo').src='assets/'+pair+'-before.webp';
  $('#after-photo').src='assets/'+pair+'.webp';
  $('#pair-description').textContent=pair==='hall'
    ?'В зале сохранили открытый потолок. За тёплый свет отвечают подвесы над столами, а за мягкий дневной — полупрозрачные шторы вдоль окон.'
    :'Сначала собрали металлический каркас и подвели коммуникации. Затем облицевали стойку светлыми плитами под мрамор и добавили подвесы над столешницей.';
  range.value=42;range.oninput();
});
