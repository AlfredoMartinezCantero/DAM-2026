
async function iniciar(){
const respuesta=await fetch('plantillas.json',{cache:'no-cache'});
if(!respuesta.ok)throw new Error('HTTP '+respuesta.status);
const plantillas=await respuesta.json();
const colores={HTML:'#c0392b',CSS:'#2471a3',JavaScript:'#927000',PHP:'#7250a0',SQL:'#087e75',Python:'#287d50',C:'#475569',Bash:'#374151',Git:'#b84b26'};
const grid=document.querySelector('main'), buscador=document.querySelector('#buscador'), filtros=document.querySelector('#filtros');
const activos=new Set();
const claveFavoritos='biblioteca_codigo_favoritos_v1';
let favoritos=new Set();
try{const datos=JSON.parse(localStorage.getItem(claveFavoritos)||'[]');if(Array.isArray(datos))favoritos=new Set(datos);}catch(e){}
let soloFavoritos=false;
for(const p of plantillas){if(favoritos.delete(p.titulo))favoritos.add(p.id);}
const esFavorito=p=>favoritos.has(p.id);
function alternarFavorito(p){
  esFavorito(p)?favoritos.delete(p.id):favoritos.add(p.id);
  try{localStorage.setItem(claveFavoritos,JSON.stringify([...favoritos]));}catch(e){console.warn('No se pudieron guardar los favoritos',e);}
  actualizar(true);
}
function ordenadas(){return plantillas.map((p,i)=>({p,a:tarjetas[i]})).sort((x,y)=>Number(esFavorito(y.p))-Number(esFavorito(x.p)));}

const normalizar=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const tecnologias=[...new Set(plantillas.flatMap(p=>p.tecnologias))].sort();
function boton(texto,clase,accion){const b=document.createElement('button');b.type='button';b.textContent=texto;b.className=clase;b.onclick=accion;return b;}
function alternar(t){activos.has(t)?activos.delete(t):activos.add(t);actualizar();}
const iconos={estrella:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/>',copiar:'<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V4H4v12h4"/>',descargar:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',ok:'<path d="m4 12 5 5L20 6"/>'};
function icono(b,t){b.innerHTML=`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconos[t]}</svg>`;}
function accion(tipo,label,fn){const b=boton('',tipo,fn);icono(b,tipo);b.title=label;b.setAttribute('aria-label',label);return b;}
async function copiar(texto,b){try{if(navigator.clipboard&&isSecureContext){await navigator.clipboard.writeText(texto);}else{const a=document.createElement('textarea');a.value=texto;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok;try{ok=document.execCommand('copy');}finally{a.remove();}if(!ok)throw Error();}icono(b,'ok');b.title='¡Copiado!';}catch{b.title='Error al copiar';}clearTimeout(b.temporizador);b.temporizador=setTimeout(()=>{icono(b,'copiar');b.title='Copiar código'},1500);}
function descargar(p){const extensiones={HTML:'html',CSS:'css',JavaScript:'js',PHP:'php',SQL:'sql',Python:'py',C:'c',Bash:'sh',Git:'sh',MongoDB:'js',JSON:'json'};const nombre=normalizar(p.titulo).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'codigo';const url=URL.createObjectURL(new Blob([p.codigo],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=nombre+'.'+(extensiones[p.tecnologias[0]]||'txt');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const tarjetas=plantillas.map(p=>{const a=document.createElement('article');a.style.background=colores[p.tecnologias[0]]||'#475569';const contenido=document.createElement('div');contenido.className='contenido';const h=document.createElement('header'), titulo=document.createElement('h2');titulo.textContent=p.titulo;const b=accion('copiar','Copiar código',()=>copiar(p.codigo,b));const d=accion('descargar','Descargar código',()=>descargar(p));const estrella=accion('estrella','Añadir a favoritos',()=>alternarFavorito(p));const acciones=document.createElement('div');acciones.className='acciones';acciones.append(estrella,b,d);const tags=document.createElement('div');tags.className='etiquetas';p.tecnologias.forEach(t=>{const b=boton(t,'pildora',()=>alternar(t));b.dataset.tecnologia=t;tags.append(b);});h.append(titulo,tags,acciones);const pre=document.createElement('pre'),code=document.createElement('code');code.textContent=p.codigo;pre.append(code);contenido.append(h,pre);a.append(contenido);grid.append(a);return a;});
// Escritura visual sin modificar el código original ni sus dimensiones.
let escrituraRAF=0;
function cancelarEscritura(){
  cancelAnimationFrame(escrituraRAF);
  tarjetas.forEach(a=>{a.classList.remove('escribiendo');a.querySelector('.write-on')?.remove();});
}
function iniciarEscritura(visibles){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const velocidad=Number(getComputedStyle(document.documentElement).getPropertyValue('--speed'))||1;
  const dibujo=(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--drawDuration'))||650)*velocidad;
  const escritura=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--writeSpeed'))||200;
  const fundido=400*velocidad;
  let inicio=0;
  const trabajos=visibles.map(({a})=>{
    const pre=a.querySelector('pre'), codigo=pre.querySelector('code').textContent;
    const caracteres=Array.from(codigo), duracion=Math.max(50,caracteres.length*1000/escritura)*velocidad;
    a.style.setProperty('--inicio',`${inicio}ms`);
    const capa=document.createElement('span');capa.className='write-on';capa.setAttribute('aria-hidden','true');pre.append(capa);
    a.classList.add('escribiendo');
    const trabajo={a,capa,caracteres,desde:inicio+dibujo+fundido,duracion:duracion,ultimo:-1};
    inicio+=dibujo+fundido+duracion;
    return trabajo;
  });
  const comienzo=performance.now();
  function paso(ahora){
    let pendientes=false;
    for(const t of trabajos){
      if(t.terminado)continue;
      const avance=Math.max(0,Math.min(1,(ahora-comienzo-t.desde)/t.duracion));
      const n=Math.floor(avance*t.caracteres.length);
      if(n!==t.ultimo){t.capa.textContent=t.caracteres.slice(0,n).join('');t.ultimo=n;}
      if(avance===1){t.a.classList.remove('escribiendo');t.capa.remove();t.terminado=true;}else pendientes=true;
    }
    if(pendientes)escrituraRAF=requestAnimationFrame(paso);
  }
  escrituraRAF=requestAnimationFrame(paso);
}
function actualizar(animar=false){cancelarEscritura();tarjetas.forEach(a=>{a.classList.remove("entrada");});const prev=new Map();if(animar===true){tarjetas.filter(a=>!a.hidden).forEach(a=>{prev.set(a,a.getBoundingClientRect());a.getAnimations().forEach(x=>x.cancel());});}const palabras=normalizar(buscador.value).trim().split(/\s+/).filter(Boolean);const coincide=p=>palabras.every(x=>normalizar(p.titulo+' '+p.tecnologias.join(' ')+' '+p.codigo).includes(x));const visible=p=>coincide(p)&&(!soloFavoritos||esFavorito(p))&&[...activos].every(t=>p.tecnologias.includes(t));let n=0;plantillas.forEach((p,i)=>{tarjetas[i].hidden=!visible(p);const estrella=tarjetas[i].querySelector('.estrella');const marcado=esFavorito(p);estrella.classList.toggle('activo',marcado);estrella.setAttribute('aria-pressed',marcado);estrella.title=marcado?'Quitar de favoritos':'Añadir a favoritos';estrella.setAttribute('aria-label',estrella.title+' — '+p.titulo);if(!tarjetas[i].hidden)n++;});ordenadas().forEach(({a})=>grid.append(a));filtros.replaceChildren();const todos=boton('Todas · '+plantillas.filter(coincide).length,'filtro'+(!activos.size&&!soloFavoritos?' activo':''),()=>{activos.clear();soloFavoritos=false;actualizar();});todos.setAttribute('aria-pressed',!activos.size&&!soloFavoritos);filtros.append(todos);const cantidadFavoritos=plantillas.filter(p=>esFavorito(p)&&coincide(p)&&[...activos].every(t=>p.tecnologias.includes(t))).length;const filtroEstrella=boton('★ Favoritos · '+cantidadFavoritos,'filtro favoritos'+(soloFavoritos?' activo':''),()=>{soloFavoritos=!soloFavoritos;actualizar();});filtroEstrella.setAttribute('aria-pressed',soloFavoritos);filtros.append(filtroEstrella);tecnologias.forEach(t=>{const cantidad=plantillas.filter(p=>coincide(p)&&(!soloFavoritos||esFavorito(p))&&p.tecnologias.includes(t)&&[...activos].filter(x=>x!==t).every(x=>p.tecnologias.includes(x))).length;const b=boton(t+' · '+cantidad,'filtro'+(activos.has(t)?' activo':''),()=>alternar(t));b.setAttribute('aria-pressed',activos.has(t));filtros.append(b);});document.querySelectorAll('.pildora').forEach(b=>{b.classList.toggle('activo',activos.has(b.dataset.tecnologia));b.setAttribute('aria-pressed',activos.has(b.dataset.tecnologia));});document.querySelector('#contador').textContent=n+' de '+plantillas.length+' plantillas';document.querySelector('#vacio').hidden=n!==0;reorganizar();if(animar!==true){void grid.offsetWidth;ordenadas().filter(({a})=>!a.hidden).forEach(({a},i)=>{a.style.setProperty("--secuencia",i);a.classList.add("entrada")});iniciarEscritura(ordenadas().filter(({a})=>!a.hidden));}if(animar===true&&!matchMedia("(prefers-reduced-motion: reduce)").matches){tarjetas.filter(a=>!a.hidden&&prev.has(a)).forEach(a=>{const f=prev.get(a),l=a.getBoundingClientRect();if(!l.width||!l.height)return;const z=parseFloat(getComputedStyle(grid).zoom)||1,dx=(f.left-l.left)/z,dy=(f.top-l.top)/z,sx=f.width/l.width,sy=f.height/l.height;if(Math.abs(dx)+Math.abs(dy)+Math.abs(sx-1)+Math.abs(sy-1)>.01)a.animate([{transformOrigin:"top left",transform:`translate(${dx}px,${dy}px) scale(${sx},${sy})`},{transformOrigin:"top left",transform:"none"}],{duration:(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--favoriteDuration"))||650)*Number(getComputedStyle(document.documentElement).getPropertyValue("--speed")||1),easing:"cubic-bezier(.22,.75,.22,1)"});});}}
const ctx=document.createElement('canvas').getContext('2d');
function reorganizar(){
  const ancho=grid.clientWidth, gap=parseFloat(getComputedStyle(grid).columnGap)||14;
  const columnas=Math.max(1,Math.floor((ancho+gap)/((parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cellWidth"))||55)+gap)));
  grid.style.gridTemplateColumns=`repeat(${columnas},minmax(0,1fr))`;
  const real=(ancho-(columnas-1)*gap)/columnas;
  const visibles=ordenadas().map(({a})=>a).filter(a=>!a.hidden);
  let fila=[], usados=0, numero=1;
  function cerrarFila(){
    if(!fila.length)return;
    const sobrantes=columnas-usados;
    let inicio=1;
    fila.forEach(({a,span},i)=>{
      const extra=Math.floor(sobrantes/fila.length)+(i<sobrantes%fila.length?1:0);
      const total=span+extra;
      a.style.gridColumn=`${inicio} / span ${total}`;
      a.style.gridRow=String(numero);
      inicio+=total;
    });
    fila=[]; usados=0; numero++;
  }
  visibles.forEach(a=>{
    const c=a.querySelector('code'), s=getComputedStyle(c);
    ctx.font=s.fontSize+' '+s.fontFamily;
    const max=Math.max(...c.textContent.split('\n').map(l=>ctx.measureText(l.replace(/\t/g,'  ')).width));
    const span=Math.max(1,Math.min(columnas,Math.ceil((Math.max(240,max+72)+gap)/(real+gap))));
    if(usados+span>columnas)cerrarFila();
    fila.push({a,span}); usados+=span;
  });
  cerrarFila();
}
buscador.addEventListener('input',()=>actualizar());window.addEventListener('resize',reorganizar);document.fonts.ready.then(reorganizar);actualizar();

const root=document.documentElement, drawer=document.querySelector('.drawer');const gear=document.querySelector('.gear');function toggleDrawer(open){drawer.hidden=!open;gear.setAttribute('aria-expanded',String(open));if(open)drawer.querySelector('.close').focus();}gear.onclick=()=>toggleDrawer(drawer.hidden);document.querySelector('.close').onclick=()=>toggleDrawer(false);document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleDrawer(false)});
const ns='http://www.w3.org/2000/svg';function outline(a){const w=a.clientWidth,h=a.clientHeight;if(!w||!h)return;let svg=a.querySelector(':scope > .outline');if(!svg){svg=document.createElementNS(ns,'svg');svg.setAttribute('class','outline');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(ns,'path');path.setAttribute('pathLength','1');svg.append(path);a.prepend(svg)}const c=Math.min(parseFloat(getComputedStyle(root).getPropertyValue('--cut')),w/4,h/4),m=Math.max(1,parseFloat(getComputedStyle(root).getPropertyValue("--stroke"))/2+.5);a.style.setProperty("--actual-cut",c+"px");svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.firstChild.setAttribute('d',`M${m} ${m} H${w-c-m} L${w-m} ${c+m} V${h-m} H${m} Z`)}const panels=[document.querySelector('.toolbar'),...tarjetas];const ro=new ResizeObserver(es=>es.forEach(e=>outline(e.target)));tarjetas.forEach((a,i)=>a.style.setProperty('--tone',`calc(var(--h) + ${Object.keys(colores).indexOf(plantillas[i].tecnologias[0])} * var(--spread))`));panels.forEach(a=>{ro.observe(a);outline(a)});
const groups=[
['Identidad corporativa',[['h','Tono',0,360,1,'',210],['s','Saturación',0,100,1,'%',35],['spread','Variación de tono',0,90,1,'',35]]],
['Ventanas y cristal',[['l','Luminosidad',78,100,1,'%',94],['opacity','Opacidad',0,100,1,'%',75],['blur','Difuminado',0,40,1,'px',12],['codeTint','Intensidad del fondo de código',0,40,1,'%',9]]],
['Contornos',[['outlineOn','Mostrar contornos',0,1,1,'',1,'switch'],['stroke','Grosor',0,4,.5,'',1],['outlineCustom','Color independiente',0,1,1,'',0,'switch'],['outlineH','Tono',0,360,1,'',210],['outlineS','Saturación',0,100,1,'%',35],['outlineL','Luminosidad',0,100,1,'%',32]]],
['Geometría y tipografía',[['zoom','Zoom',60,160,5,'%',100],['font','Tamaño de letra',10,22,1,'px',14],['gap','Separación',4,28,1,'px',14],['cut','Chaflán',0,40,1,'px',22],['padding','Margen interior',8,40,1,'px',20],['cellWidth','Unidad de columna',25,150,5,'px',55]]],
['Animaciones',[['speed','Duración relativa global',.4,2,.1,'',1],['drawDuration','Duración del dibujo del contorno',50,2000,50,'ms',650],['writeSpeed','Velocidad write-on (caracteres/segundo)',50,2000,50,'',200],['favoriteDuration','Reordenación de favoritos',100,1500,50,'ms',650]]],
['Fondo de pantalla',[['bgH','Tono',0,360,1,'',210],['bgS','Saturación',0,100,1,'%',0],['bgL','Luminosidad',0,100,1,'%',100],['bgTint','Intensidad del tinte',0,100,1,'%',15],['bgBlur','Difuminado',0,60,1,'px',0]]],
['Cuadrícula interactiva',[['hoverOn','Activar cuadrícula',0,1,1,'',1,'switch'],['hoverRadius','Radio de activación',0,300,5,'px',100],['hoverSize','Tamaño de celda',12,80,1,'px',28],['hoverGap','Separación de celdas',0,8,1,'px',2],['hoverAlpha','Opacidad máxima',0,100,1,'%',30],['hoverLight','Luminosidad',0,100,1,'%',100],['hoverFade','Duración del fundido',0,2000,20,'ms',380]]]];
const specs=groups.flatMap(g=>g[1]);let settings={};try{settings=JSON.parse(localStorage.getItem('biblioteca-ui-v4')||'{}')||{}}catch{};
const inputs=new Map();const host=document.querySelector('#ui-controls');
function hex(h,s,l){s/=100;l/=100;const a=s*Math.min(l,1-l);const f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return '#'+f(0)+f(8)+f(4)}
const picker=document.createElement('input');picker.type='color';picker.setAttribute('aria-label','Color corporativo');const preview=document.createElement('div');preview.className='palette';
for(const [title,rows] of groups){const d=document.createElement('details'),summary=document.createElement('summary');summary.textContent=title;d.append(summary);host.append(d);if(title==='Identidad corporativa'){d.open=true;d.append(picker,preview)}for(const [k,label,min,max,step,unit,def,kind] of rows){const l=document.createElement('label'),i=document.createElement('input'),out=document.createElement('output');l.textContent=label;l.append(out);i.type=kind==='switch'?'checkbox':'range';i.min=min;i.max=max;i.step=step;let v=Number(settings[k]??def);v=Number.isFinite(v)?Math.max(min,Math.min(max,v)):def;i.value=v;i.checked=!!v;l.append(i);d.append(l);inputs.set(k,{i,out,unit,def,kind});i.oninput=applyUI;if(['speed','drawDuration','writeSpeed'].includes(k))i.onchange=()=>actualizar()}}
function applyUI(){for(const [k,{i,out,unit,kind}] of inputs){const v=kind==='switch'?Number(i.checked):Number(i.value);settings[k]=v;root.style.setProperty('--'+k,v+unit);out.textContent=kind==='switch'?(v?'ON':'OFF'):v+unit}root.classList.toggle('custom-outline',!!settings.outlineCustom);root.classList.toggle('no-outline',!settings.outlineOn);root.classList.toggle('hover-off',!settings.hoverOn);picker.value=hex(settings.h,settings.s,32);preview.replaceChildren(...Array.from({length:9},(_,i)=>{const e=document.createElement('span');e.style.background=`hsl(${settings.h+i*settings.spread} ${settings.s}% 32%)`;return e}));try{localStorage.setItem('biblioteca-ui-v4',JSON.stringify(settings))}catch{}reorganizar();panels.forEach(outline);panels.forEach(buildHover)}
picker.oninput=()=>{const [r,g,b]=picker.value.slice(1).match(/../g).map(x=>parseInt(x,16)/255);const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;let h=0;if(d)h=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;inputs.get('h').i.value=Math.round(h*60);inputs.get('s').i.value=Math.round(d?100*d/(1-Math.abs(2*l-1)):0);applyUI()};
function buildHover(p){let g=p.querySelector(':scope > .hover-grid');if(!g){g=document.createElement('div');g.className='hover-grid';g.setAttribute('aria-hidden','true');p.prepend(g)}if(!settings.hoverOn||p.hidden)return;const cols=Math.max(1,Math.ceil(p.clientWidth/settings.hoverSize)),rows=Math.max(1,Math.ceil(p.clientHeight/settings.hoverSize));if(g.dataset.shape===cols+'x'+rows)return;g.dataset.shape=cols+'x'+rows;g.style.gridTemplateColumns=`repeat(${cols},1fr)`;g.style.gridTemplateRows=`repeat(${rows},1fr)`;g.replaceChildren(...Array.from({length:cols*rows},()=>document.createElement('i')))}
const hoverRO=new ResizeObserver(es=>es.forEach(e=>buildHover(e.target)));panels.forEach(p=>{hoverRO.observe(p);p.addEventListener('pointermove',e=>{if(!settings.hoverOn)return;const g=p.querySelector('.hover-grid');if(!g)return;const radius=settings.hoverRadius;for(const c of g.children){const r=c.getBoundingClientRect(),dist=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);c.style.setProperty('--strength',radius?Math.max(0,1-dist/radius):0);c.classList.toggle('lit',dist<radius)}});p.addEventListener('pointerleave',()=>p.querySelectorAll('.lit').forEach(c=>c.classList.remove('lit'))) });
document.querySelector('#reset-ui').onclick=()=>{for(const {i,def} of inputs.values()){i.value=def;i.checked=!!def}applyUI();actualizar()};applyUI();actualizar();

}
iniciar().catch(e=>{document.querySelector("main").textContent="No se pudo cargar el catálogo: "+e.message;});

(()=>{

  const canvas = document.querySelector("#world-canvas");
  const ctx = canvas.getContext("2d");

  const hourInput = document.querySelector("#world-hour");
  const modeInput = document.querySelector("#world-mode");
  const clock = document.querySelector("#world-clock");
  const period = document.querySelector("#world-period");

  // ==========================================
  // CONFIGURATION
  // ==========================================

  const config = {
    layers: 12,
    mountainHeight: 0.22,
    roughness: 0.48,
    atmosphereDensity: 2.4,
    animationSpeed: 0.15,

    // Duration of a complete day in seconds
    dayDuration: 120,

    // Optional celestial elements
    showStars: true,
    showSun: true,
    showMoon: true,

    showControls: true
  };

  let width;
  let height;
  let seed = Math.random() * 100000;
  let hour = 8;
  let mode = "cycle";
  let mountains = [];
  let stars = [];
  let previousTime = null;

  // ==========================================
  // TIME OF DAY PALETTES
  // ==========================================

  const palettes = [

    {
      hour: 0,
      name: "Midnight",
      sky: [
        [5, 9, 25],
        [16, 26, 53],
        [48, 59, 88]
      ],
      terrain: [8, 13, 25],
      atmosphere: [62, 76, 105],
      density: 1.8
    },

    {
      hour: 4,
      name: "Night",
      sky: [
        [9, 15, 36],
        [29, 39, 72],
        [75, 78, 111]
      ],
      terrain: [12, 19, 34],
      atmosphere: [75, 87, 118],
      density: 2.1
    },

    {
      hour: 6,
      name: "Dawn",
      sky: [
        [52, 61, 115],
        [238, 154, 145],
        [255, 208, 160]
      ],
      terrain: [36, 36, 62],
      atmosphere: [181, 162, 179],
      density: 3.2
    },

    {
      hour: 8,
      name: "Morning",
      sky: [
        [85, 155, 213],
        [163, 212, 237],
        [244, 228, 203]
      ],
      terrain: [52, 77, 70],
      atmosphere: [179, 203, 210],
      density: 2.8
    },

    {
      hour: 12,
      name: "Midday",
      sky: [
        [40, 123, 197],
        [121, 188, 232],
        [217, 237, 245]
      ],
      terrain: [48, 77, 57],
      atmosphere: [181, 211, 226],
      density: 1.8
    },

    {
      hour: 16,
      name: "Afternoon",
      sky: [
        [87, 154, 203],
        [177, 208, 223],
        [244, 213, 162]
      ],
      terrain: [65, 74, 55],
      atmosphere: [195, 198, 183],
      density: 2.2
    },

    {
      hour: 19,
      name: "Sunset",
      sky: [
        [255, 203, 120],
        [255, 156, 120],
        [201, 130, 131]
      ],
      terrain: [19, 23, 58],
      atmosphere: [145, 169, 178],
      density: 2.4
    },

    {
      hour: 20.5,
      name: "Twilight",
      sky: [
        [35, 44, 99],
        [111, 77, 132],
        [221, 130, 126]
      ],
      terrain: [17, 19, 43],
      atmosphere: [112, 105, 151],
      density: 2.6
    },

    {
      hour: 24,
      name: "Midnight",
      sky: [
        [5, 9, 25],
        [16, 26, 53],
        [48, 59, 88]
      ],
      terrain: [8, 13, 25],
      atmosphere: [62, 76, 105],
      density: 1.8
    }

  ];

  // ==========================================
  // MATHEMATICAL FUNCTIONS
  // ==========================================

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smooth(t) {
    return t * t * (3 - 2 * t);
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function mixColor(a, b, t) {
    return a.map((v, i) => lerp(v, b[i], t));
  }

  function rgb(color) {
    return `rgb(${color.map(v =>
      Math.round(clamp(v, 0, 255))
    ).join(",")})`;
  }

  function random(x) {
    const n = Math.sin(
      x * 127.1 + seed * 311.7
    ) * 43758.5453123;

    return n - Math.floor(n);
  }

  function noise(x) {
    const i = Math.floor(x);
    const f = x - i;

    return lerp(
      random(i),
      random(i + 1),
      smooth(f)
    );
  }

  function fractalNoise(x, octaves = 6) {
    let result = 0;
    let amplitude = 1;
    let frequency = 1;
    let total = 0;

    for (let i = 0; i < octaves; i++) {
      result += noise(x * frequency) * amplitude;
      total += amplitude;

      amplitude *= config.roughness;
      frequency *= 2.1;
    }

    return result / total;
  }

  // ==========================================
  // INTERPOLATE TIME OF DAY
  // ==========================================

  function getLighting(hour) {

    hour = ((hour % 24) + 24) % 24;

    let a = palettes[0];
    let b = palettes[1];

    for (let i = 0; i < palettes.length - 1; i++) {

      if (
        hour >= palettes[i].hour &&
        hour < palettes[i + 1].hour
      ) {
        a = palettes[i];
        b = palettes[i + 1];
        break;
      }
    }

    const t = smooth(
      (hour - a.hour) / (b.hour - a.hour)
    );

    return {
      name: t < 0.5 ? a.name : b.name,

      sky: a.sky.map((color, i) =>
        mixColor(color, b.sky[i], t)
      ),

      terrain: mixColor(a.terrain, b.terrain, t),

      atmosphere: mixColor(
        a.atmosphere,
        b.atmosphere,
        t
      ),

      density: lerp(a.density, b.density, t)
    };
  }

  // ==========================================
  // GENERATE PROCEDURAL WORLD
  // ==========================================

  function generateMountains() {

    mountains = [];

    for (let i = 0; i < config.layers; i++) {

      const depth = 1 - i / (config.layers - 1);

      mountains.push({
        depth,

        offset: random(i + 50) * 1000,

        frequency: lerp(2.5, 9, depth),

        amplitude: height *
          config.mountainHeight *
          lerp(1.2, 0.55, depth),

        base: height *
          lerp(1.04, 0.43, depth),

        speed: lerp(1, 0.05, depth)
      });
    }
  }

  function generateStars() {

    stars = [];

    for (let i = 0; i < 250; i++) {

      stars.push({
        x: random(i * 3 + 1000),
        y: random(i * 3 + 1001) * 0.65,
        radius: random(i * 3 + 1002) * 1.3 + 0.2,
        phase: random(i + 3000) * Math.PI * 2
      });
    }
  }

  function generateWorld() {

    seed = Math.random() * 100000;

    if (mode === "random") {
      hour = Math.random() * 24;
    }

    generateMountains();
    generateStars();
  }

  // ==========================================
  // DRAW SKY
  // ==========================================

  function drawSky(lighting) {

    const gradient = ctx.createLinearGradient(
      0, 0,
      width * 0.2, height * 0.6
    );

    gradient.addColorStop(0, rgb(lighting.sky[0]));
    gradient.addColorStop(0.5, rgb(lighting.sky[1]));
    gradient.addColorStop(1, rgb(lighting.sky[2]));

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  // ==========================================
  // SUN, MOON AND STARS
  // ==========================================

  function drawStars(time) {

    if (!config.showStars) return;

    const darkness = clamp(
      (Math.abs(hour - 12) - 6) / 3,
      0, 1
    );

    if (darkness <= 0) return;

    stars.forEach(star => {

      const twinkle =
        0.75 + Math.sin(
          time * 0.001 + star.phase
        ) * 0.25;

      ctx.beginPath();

      ctx.fillStyle =
        `rgba(230,240,255,${darkness * twinkle * 0.8})`;

      ctx.arc(
        star.x * width,
        star.y * height,
        star.radius,
        0,
        Math.PI * 2
      );

      ctx.fill();
    });
  }

  function drawCelestialBody(isMoon) {

    const localHour = isMoon
      ? (hour + 12) % 24
      : hour;

    if (localHour < 6 || localHour > 20) return;

    const progress = (localHour - 6) / 14;

    const x = width * (0.05 + progress * 0.9);

    const y = height * (
      0.48 - Math.sin(progress * Math.PI) * 0.37
    );

    const radius = Math.min(width, height) *
      (isMoon ? 0.017 : 0.028);

    const glowRadius = radius * (isMoon ? 3 : 7);

    const glow = ctx.createRadialGradient(
      x, y, radius * 0.5,
      x, y, glowRadius
    );

    glow.addColorStop(
      0,
      isMoon
        ? "rgba(190,210,255,0.18)"
        : "rgba(255,230,160,0.35)"
    );

    glow.addColorStop(1, "rgba(255,230,160,0)");

    ctx.fillStyle = glow;
    ctx.fillRect(
      x - glowRadius,
      y - glowRadius,
      glowRadius * 2,
      glowRadius * 2
    );

    ctx.beginPath();
    ctx.fillStyle = isMoon ? "#dce6f5" : "#fff3c9";
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // ==========================================
  // ATMOSPHERIC PERSPECTIVE
  // ==========================================

  function mountainColor(depth, lighting) {

    const density =
      lighting.density *
      config.atmosphereDensity / 2.4;

    const fog = 1 - Math.exp(-depth * density);

    return mixColor(
      lighting.terrain,
      lighting.atmosphere,
      fog
    );
  }

  // ==========================================
  // DRAW MOUNTAIN RANGE
  // ==========================================

  function drawMountain(mountain, lighting, time) {

    ctx.beginPath();
    ctx.moveTo(0, height);

    const movement =
      (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : time) *
      config.animationSpeed *
      mountain.speed *
      0.0001;

    for (let x = 0; x <= width + 3; x += 3) {

      const position =
        x / width * mountain.frequency +
        mountain.offset +
        movement;

      const shape = fractalNoise(position);

      const y = mountain.base -
                shape * mountain.amplitude;

      ctx.lineTo(x, y);
    }

    ctx.lineTo(width, height);
    ctx.closePath();

    const color = mountainColor(
      mountain.depth,
      lighting
    );

    const gradient = ctx.createLinearGradient(
      0,
      mountain.base - mountain.amplitude,
      0,
      height
    );

    gradient.addColorStop(0, rgb(color));

    gradient.addColorStop(
      1,
      rgb(mixColor(color, lighting.terrain, 0.35))
    );

    ctx.fillStyle = gradient;
    ctx.fill();
  }

  // ==========================================
  // UPDATE CLOCK
  // ==========================================

  function updateClock(lighting) {

    const totalMinutes = Math.floor(hour * 60);

    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;

    clock.textContent =
      String(h).padStart(2, "0") + ":" +
      String(m).padStart(2, "0");

    period.textContent = lighting.name;

    hourInput.value = hour;
  }

  // ==========================================
  // ANIMATION LOOP
  // ==========================================

  function animate(time) {

    if (document.hidden || !document.querySelector('#world-enabled').checked) { previousTime = null; requestAnimationFrame(animate); return; }
    if (previousTime !== null && time - previousTime < 32) { requestAnimationFrame(animate); return; }
    const delta = previousTime === null
      ? 0
      : Math.min((time - previousTime) / 1000, 0.1);

    previousTime = time;

    if (mode === "cycle" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {

      hour += delta * 24 / config.dayDuration;
      hour %= 24;
    }

    const lighting = getLighting(hour);

    drawSky(lighting);
    drawStars(matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : time);

    if (config.showSun) {
      drawCelestialBody(false);
    }

    if (config.showMoon) {
      drawCelestialBody(true);
    }

    // Farthest mountains first
    mountains.forEach(mountain => {
      drawMountain(mountain, lighting, time);
    });

    updateClock(lighting);

    requestAnimationFrame(animate);
  }

  // ==========================================
  // EVENTS
  // ==========================================

  function resize() {

    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;

    generateMountains();
  }

  

  document.querySelector("#world-generate")
    .addEventListener("click", generateWorld);

  modeInput.addEventListener("change", () => {

    mode = modeInput.value;

    if (mode === "random") {
      generateWorld();
    }
  });

  hourInput.addEventListener("input", () => {

    hour = Number(hourInput.value);

    mode = "manual";
    modeInput.value = "manual";
  });

  window.addEventListener("resize", resize);

  if (!config.showControls) {
    document.querySelector("#world-controls").style.display = "none";
  }

  resize();
  generateWorld();

  requestAnimationFrame(animate);


 document.querySelector('#world-enabled').onchange=e=>document.body.classList.toggle('world-off',!e.target.checked);
 document.querySelector('#world-duration').oninput=e=>config.dayDuration=Number(e.target.value);
 document.querySelector('#world-speed').oninput=e=>config.animationSpeed=Number(e.target.value);
 for(const [id,key] of [['stars','showStars'],['sun','showSun'],['moon','showMoon']]) document.querySelector('#world-'+id).onchange=e=>config[key]=e.target.checked;
})();