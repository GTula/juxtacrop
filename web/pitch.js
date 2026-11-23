// Pitch mode (/pitch/ or ?pitch): the scroll story becomes the deck for the live 5-minute pitch.
// Each stop matches a moment of the final script. Advance with the on-screen buttons, a clicker
// (PageDown/PageUp), the arrows, Space or Enter. F toggles fullscreen.
import { SHOTS } from './timeline.js';
import { CROPS, PARCELS } from './field-model.js';

// The pitch is in Spanish and tells the story of Juan; the public site stays in English with Alex.
const FARMER='Juan';
const VIDEO_SOURCES=['./assets/pitch-demo.mp4','./assets/juxtacrop-pitch-hq.mp4','./assets/juxtacrop-pitch.mp4'];
const TEAM='Manuela Guedez · Ignacio Carbajal · Tadeo Rodriguez · Guillermo Tula';

// A scroll stop is a chapter index plus a progress inside it (see timeline.js and field-model.js).
// `ms` stretches the glide where the scroll drives an animation worth watching.
export const STOPS=[
  {chapter:0,at:0},             // Manuela · "¿Cuándo creen que empezó a hacerse este pan?"
  {chapter:2,at:0,ms:3800},     // Manuela · "En Uruguay, hablar del campo…" (Earth → Uruguay → Río Negro)
  {chapter:3,at:0,ms:2600},     // Ignacio · "Imaginemos a Juan." (the dive lands on the field)
  {chapter:3,at:.93,ms:3400},   // Ignacio · "Acaba de terminar una cosecha de soja…" (paddocks and crops)
  {chapter:4,at:.12},           // Ignacio · "Si llueve poco…"
  {chapter:5,at:.12},           // Ignacio · "Si llueve demasiado…"
  {chapter:7,at:.12,ms:2200},   // Tadeo · satellites and NASA data
  {video:true},                 // Demo video
  {chapter:6,at:.88,ms:1600},   // Guillermo · "Hoy, Juan puede consultar…" (same field, another plan)
  {chapter:9,at:0,ms:2200},     // Ignacio · "En Uruguay sabemos lo que significa el campo."
  {card:true},                  // Manuela · the bread again, logo and team
];

const NEXT=new Set(['ArrowRight','ArrowDown','PageDown',' ','Enter']);
const PREV=new Set(['ArrowLeft','ArrowUp','PageUp','Backspace']);
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const isScrollStop=stop=>stop.chapter!==undefined;

// Spanish copy for pitch mode. Headlines follow what the team says, kept short so the screen
// only accompanies the speakers.
const CHAPTERS={
  orbit:{kicker:'NASA Space Apps 2026 · Field Shift',title:'Todo alimento<br>empieza<br>en un campo.'},
  country:{kicker:'Visto desde la órbita',title:'El planeta guarda<br>un registro.',tag:'Uruguay'},
  region:{kicker:'Río Negro, Uruguay',title:'Mucho más<br>que producción.'},
  field:{kicker:'Juan · Río Negro',title:'Tres parcelas.<br>Una decisión.',plan:['Soja','Invierno sin cubrir','Soja']},
  dry:{kicker:'Futuro uno · Año seco',title:'¿Y si la lluvia<br>nunca llega?',sign:['Escenario seco','Condiciones ilustrativas']},
  wet:{kicker:'Futuro dos · Año lluvioso',title:'¿Y si<br>nunca para?',sign:['Escenario lluvioso','Condiciones ilustrativas']},
  rotation:{kicker:'Qué hace JuxtaCrop',title:'El productor decide.<br>Los datos informan.',plan:['Soja','Avena negra','Maíz']},
  data:{kicker:'Datos abiertos de NASA',title:'El espacio da<br>el contexto.',sources:['Lluvia','Clima','Humedad del suelo','Vegetación en el tiempo']},
  film:{title:'Preparados para<br>más de un futuro.'},
  closing:{title:'Mejores decisiones hoy.<br>Campos productivos mañana.'},
  team:{eyebrow:'Las personas detrás de juxtacrop',title:'Hecho con curiosidad.<br>Con raíces en Uruguay.',lead:'Estudiantes de la Universidad Católica del Uruguay (UCU).',role:'Estudiante · UCU'},
};
const LABELS={orbit:'Observación de la Tierra',country:'Uruguay · América del Sur',region:'Río Negro, Uruguay · 32,75° S, 57,71° O',field:'Campo ilustrativo de Juan',dry:'Supuestos más secos · Capa ilustrativa',wet:'Supuestos más húmedos · Capa ilustrativa',rotation:'El mismo campo. Otro plan.',data:'Observación de la Tierra + conocimiento local',film:'El video',closing:'Una mirada más clara a la próxima temporada',team:'El equipo de juxtacrop'};
const CROP_NAMES={corn:'Maíz',soy:'Soja',wheat:'Trigo',oats:'Avena negra'};
const PARCEL_NAMES={North:'Norte',West:'Oeste',East:'Este'};
// Strings the map keeps writing while it animates.
const WORDS={...PARCEL_NAMES,Corn:'Maíz',Soybeans:'Soja',Wheat:'Trigo','Black oat cover':'Avena negra',Unassigned:'Sin asignar',Crops:'Cultivos',
  'Illustrative landscape':'Paisaje ilustrativo','Not a forecast or measured field':'No es un pronóstico ni un campo medido','Illustrative boundaries and crops':'Límites y cultivos ilustrativos'};

function translate(node){
  if(node.nodeType!==Node.TEXT_NODE)return;
  let value=node.nodeValue,next=value.replace(/Alex’s field/g,`Campo de ${FARMER}`).replace(/Alex/g,FARMER);
  const key=next.trim();if(WORDS[key])next=next.replace(key,WORDS[key]);
  if(next!==value)node.nodeValue=next;
}
function translateTree(root){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let node=walker.nextNode();node;node=walker.nextNode())translate(node);
}
function toSpanish(main){
  document.documentElement.lang='es';
  SHOTS.forEach(shot=>{if(LABELS[shot.id])shot.label=LABELS[shot.id];});
  Object.entries(CROP_NAMES).forEach(([key,name])=>{if(CROPS[key])CROPS[key].name=name;});
  PARCELS.forEach(parcel=>{parcel.name=PARCEL_NAMES[parcel.name]||parcel.name;});
  Object.entries(CHAPTERS).forEach(([id,copy])=>{
    const section=document.querySelector(`[data-chapter="${id}"]`);if(!section)return;
    const set=(selector,html)=>{const el=section.querySelector(selector);if(el&&html)el.innerHTML=html;};
    set('.chapter-kicker',copy.kicker);set('h1, h2',copy.title);set('.place-tag',copy.tag);
    set('.eyebrow',copy.eyebrow);set('.team-heading p',copy.lead);
    if(copy.role)section.querySelectorAll('.team-list p').forEach(p=>{p.textContent=copy.role;});
    if(copy.plan)section.querySelectorAll('.field-plan>span:not([aria-hidden])').forEach((el,i)=>{el.textContent=copy.plan[i];});
    if(copy.sign)set('.scenario-sign>span:last-child',`${copy.sign[0]} <small>${copy.sign[1]}</small>`);
    if(copy.sources)section.querySelectorAll('.data-sources small').forEach((el,i)=>{el.textContent=copy.sources[i];});
  });
  translateTree(main);
  // The field map rewrites its labels on every frame: translate them as they change.
  new MutationObserver(records=>records.forEach(record=>{
    if(record.type==='characterData')translate(record.target);
    else record.addedNodes.forEach(node=>node.nodeType===Node.TEXT_NODE?translate(node):translateTree(node));
  })).observe(document.querySelector('#world-stage'),{subtree:true,childList:true,characterData:true});
}

export function initPitch(getAnchors){
  const root=document.documentElement,main=document.querySelector('main');
  toSpanish(main);
  let current=0,frame=0,gliding=false;

  const maxScroll=()=>Math.max(0,root.scrollHeight-innerHeight);
  const positionOf=index=>{
    const anchors=getAnchors(),{chapter,at}=STOPS[index];
    const start=anchors[chapter]??0,end=anchors[chapter+1]??start;
    // Rounded up and nudged past the anchor so the browser's integer scrollY lands inside the chapter.
    return Math.min(maxScroll(),Math.max(0,Math.ceil(start+at*(end-start))+(index?2:0)));
  };
  // After a manual scroll, continue from the scroll stop closest to where the page is.
  const nearest=()=>{
    let best=0;
    STOPS.forEach((stop,i)=>{if(isScrollStop(stop)&&Math.abs(positionOf(i)-scrollY)<Math.abs(positionOf(best)-scrollY))best=i;});
    return best;
  };

  // The headline of each chapter is shown in a fixed caption, so a stop never catches it half-scrolled.
  const chapters=[...document.querySelectorAll('.journey-content [data-chapter]')];
  const caption=document.createElement('div');
  caption.setAttribute('aria-hidden','true');
  main.appendChild(caption);
  let shown=-1,swap=0;
  function showChapter(i){
    shown=i;const section=chapters[i],inner=section?.querySelector('.chapter-inner');
    if(!section?.classList.contains('chapter')||!inner){caption.className='pitch-caption is-empty';caption.replaceChildren();return;}
    const clone=inner.cloneNode(true);clone.removeAttribute('style');clone.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
    caption.className=`${section.className} pitch-caption is-out`;caption.replaceChildren(clone);
    requestAnimationFrame(()=>requestAnimationFrame(()=>caption.classList.remove('is-out')));
  }
  function captionTo(i,delay){
    clearTimeout(swap);
    if(i===shown){caption.classList.remove('is-out');return;}
    caption.classList.add('is-out');swap=setTimeout(()=>showChapter(i),delay);
  }
  const chapterAt=y=>{let index=0;getAnchors().forEach((a,i)=>{if(y>=a)index=i;});return index;};

  // Full-screen layers for the stops that are not part of the scroll story.
  const videoLayer=document.createElement('div');
  videoLayer.className='pitch-layer pitch-video';
  const video=document.createElement('video');
  video.playsInline=true;video.preload='auto';
  VIDEO_SOURCES.forEach(src=>{const source=document.createElement('source');source.src=src;source.type='video/mp4';video.appendChild(source);});
  const videoState=document.createElement('span');
  videoState.className='pitch-video-state';videoState.setAttribute('aria-hidden','true');
  // The video waits on its poster with a play button: the team starts it when they are ready.
  const poster=document.createElement('img');
  poster.className='pitch-video-poster';poster.src='./assets/pitch-video-poster.jpg';poster.alt='';
  videoLayer.append(video,poster,videoState);
  const showReady=()=>{videoLayer.classList.add('is-ready');videoState.textContent='▶';videoState.classList.remove('is-visible');};
  video.addEventListener('play',()=>videoLayer.classList.remove('is-ready'));
  // Click the video or press K / P to pause and resume it; the state flashes briefly.
  const toggleVideo=()=>{
    const starting=videoLayer.classList.contains('is-ready');
    if(video.paused)video.play().catch(()=>{});else video.pause();
    if(starting)return;
    videoState.textContent=video.paused?'❚❚':'▶';
    videoState.classList.remove('is-visible');void videoState.offsetWidth;videoState.classList.add('is-visible');
  };
  videoLayer.addEventListener('click',toggleVideo);
  const card=document.createElement('div');
  card.className='pitch-layer pitch-card';
  card.innerHTML=`<img class="pitch-card-symbol" src="./assets/symbol.png" alt=""><h2>Preparados para<br>más de un futuro.</h2><img class="pitch-card-logo" src="./assets/logo.png" alt="juxtacrop"><p>${TEAM}</p><small>NASA Space Apps 2026 · Field Shift</small>`;
  main.append(videoLayer,card);
  const showLayer=layer=>{
    [videoLayer,card].forEach(l=>l.classList.toggle('is-active',l===layer));
    video.pause();
    if(layer===videoLayer){video.currentTime=0;showReady();}
  };

  // On-screen controls: previous, position, next.
  const controls=document.createElement('div');
  controls.className='pitch-controls';
  controls.innerHTML='<button type="button" data-step="-1" aria-label="Anterior">‹</button><span class="pitch-count"></span><button type="button" data-step="1" aria-label="Siguiente">›</button>';
  document.body.appendChild(controls);
  const count=controls.querySelector('.pitch-count');
  const updateCount=()=>{count.textContent=`${Math.max(0,current)+1} / ${STOPS.length}`;};
  controls.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    button.blur();hideHint();step(Number(button.dataset.step));
  });

  function go(index){
    index=Math.max(0,Math.min(STOPS.length-1,index));
    const stop=STOPS[index],forward=index>current;
    current=index;updateCount();cancelAnimationFrame(frame);gliding=false;
    if(!isScrollStop(stop)){showLayer(stop.video?videoLayer:card);return;}
    showLayer(null);
    const from=scrollY,to=positionOf(index),distance=to-from;
    if(Math.abs(distance)<1){captionTo(stop.chapter,0);return;}
    const auto=Math.min(2600,Math.max(900,600+Math.abs(distance)/innerHeight*550));
    const duration=forward&&stop.ms?stop.ms:forward?auto:Math.min(auto,1100);
    captionTo(stop.chapter,Math.max(300,duration*.55));
    const startTime=performance.now();gliding=true;
    const tick=now=>{
      const t=Math.min(1,(now-startTime)/duration);
      scrollTo({top:from+distance*ease(t),behavior:'instant'});
      if(t<1)frame=requestAnimationFrame(tick);else gliding=false;
    };
    frame=requestAnimationFrame(tick);
  }
  const step=direction=>go((current<0?nearest():current)+direction);

  const manual=()=>{if(gliding){cancelAnimationFrame(frame);gliding=false;}showLayer(null);current=-1;updateCount();};
  addEventListener('wheel',manual,{passive:true});
  addEventListener('touchmove',manual,{passive:true});
  addEventListener('scroll',()=>{if(!gliding)captionTo(chapterAt(scrollY),250);},{passive:true});

  const hint=document.createElement('div');
  hint.className='pitch-hint';
  hint.innerHTML='<span>Modo pitch</span><span><kbd>→</kbd> siguiente</span><span><kbd>←</kbd> anterior</span><span><kbd>F</kbd> pantalla completa</span><span><kbd>K</kbd> iniciar / pausar video</span>';
  document.body.appendChild(hint);
  const hideHint=()=>hint.classList.add('is-hidden');
  setTimeout(hideHint,6000);

  addEventListener('keydown',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey)return;
    if(event.target.closest?.('input,textarea,select,[contenteditable]'))return;
    if(NEXT.has(event.key)){event.preventDefault();hideHint();step(1);}
    else if(PREV.has(event.key)){event.preventDefault();hideHint();step(-1);}
    else if((event.key==='k'||event.key==='K'||event.key==='p'||event.key==='P')&&videoLayer.classList.contains('is-active')){event.preventDefault();toggleVideo();}
    else if(event.key==='Home'){event.preventDefault();go(0);}
    else if(event.key==='End'){event.preventDefault();go(STOPS.length-1);}
    else if(event.key==='f'||event.key==='F'){
      event.preventDefault();
      if(document.fullscreenElement)document.exitFullscreen?.();else root.requestFullscreen?.().catch(()=>{});
    }
  });

  // The cursor disappears while the team talks and comes back on any movement.
  let idle=0;
  const wake=()=>{root.classList.remove('pitch-idle');clearTimeout(idle);idle=setTimeout(()=>root.classList.add('pitch-idle'),2200);};
  addEventListener('mousemove',wake,{passive:true});wake();

  // The prototype opens beside the pitch, so coming back never loses the place.
  document.querySelectorAll('a[href^="./demo"]').forEach(link=>{link.target='_blank';link.rel='noopener';});

  if('scrollRestoration' in history)history.scrollRestoration='manual';
  if(!location.hash)scrollTo({top:0,behavior:'instant'});
  else current=-1;
  showChapter(chapterAt(scrollY));updateCount();
  return {go,stops:STOPS};
}
