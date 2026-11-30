import {RouteMap} from './mapa.js';

const el = id => document.getElementById(id);
const map = new RouteMap(el('chart'));
const states = {queued:'En cola', running:'Analizando', done:'Lista', failed:'Error'};
const format = (n, digits=0) => n.toLocaleString('es-ES', {maximumFractionDigits:digits});
const km = m => format(m / 1000, 2) + ' km';
function duration(s) {
  if (s === null) return 'Sin datos';
  if (s < 60) return s + ' s';
  if (s < 3600) return Math.floor(s/60) + ' min';
  return Math.floor(s/3600) + ' h ' + Math.floor(s%3600/60) + ' min';
}
let token = sessionStorage.getItem('atlas-token') || '';
let selected = '', routes = [], loaded = '', version = 0, lastList = '', polling = false;
function notice(text) { el('notice').hidden = !text; el('notice').textContent = text; }
async function api(url, options={}) {
  const headers = {...options.headers};
  if (token) headers.Authorization = 'Bearer ' + token;
  const reply = await fetch(url, {...options, headers});
  if (reply.status === 401) el('auth').hidden = false;
  const data = await reply.json();
  if (!reply.ok) throw Error(data.error || 'El servidor no pudo completar la petición.');
  return data;
}
function renderList() {
  const signature = JSON.stringify([routes,selected]);
  if (lastList === signature) return;
  lastList = signature;
  const focused = document.activeElement?.dataset.route;
  const items = routes.map(r => {
    const b = document.createElement('button');
    const name = document.createElement('strong'), meta = document.createElement('span');
    b.className = 'route' + (r.id === selected ? ' selected' : '');
    b.setAttribute('aria-pressed', String(r.id === selected)); b.dataset.route = r.id;
    name.textContent = r.name.replace(/\.gpx$/i,'');
    meta.className = 'meta';
    meta.textContent = [states[r.state], r.summary ? km(r.summary.distance_m) : null,
                        r.worker, r.attempts > 1 ? 'Intento ' + r.attempts : null].filter(Boolean).join(' · ');
    b.append(name,meta); b.onclick = () => { selected = r.id; renderList(); detail(); };
    return b;
  });
  if (!items.length) {
    const p = document.createElement('p'); p.className='empty-list';
    p.textContent='Tu colección está vacía.'; items.push(p);
  }
  el('routes').replaceChildren(...items); el('total').textContent=routes.length;
  items.find(item => focused && item.dataset.route === focused)?.focus({preventScroll:true});
}
async function detail() {
  const r = routes.find(row => row.id === selected);
  const summary = r?.summary;
  el('route-title').textContent = r ? r.name.replace(/\.gpx$/i,'') : 'Selecciona una ruta';
  el('distance').textContent = summary ? km(summary.distance_m) : '—';
  el('duration').textContent = summary ? duration(summary.duration_s) : '—';
  el('ascent').textContent = summary ? (summary.ascent_m === null ? 'Sin datos' : format(summary.ascent_m,1)+' m') : '—';
  el('points').textContent = summary ? format(summary.points) : '—';
  el('streets').disabled = !summary;
  if (loaded === r?.id && summary) return;
  const revision = ++version;
  loaded = ''; map.setGeometry([]); el('coordinates').textContent = '';
  el('map-tools').hidden = true; el('attribution').hidden = true; el('empty-map').hidden = false;
  el('empty-map').firstElementChild.textContent = r ? states[r.state] : 'Tu recorrido aparecerá aquí';
  el('empty-map').lastElementChild.textContent = r ? (r.error || (
    r.state === 'queued' ? 'Esperando a un trabajador disponible.' :
    r.state === 'running' ? 'Procesando los puntos GPS.' : 'Abriendo recorrido…')) :
    'Importa un GPX o carga las rutas de ejemplo.';
  if (!summary) return;
  try {
    const geometry = await api('/api/routes/' + r.id);
    if (revision !== version) return;
    map.setGeometry(geometry); loaded = r.id;
    const [lat,lon] = geometry[0][0];
    el('coordinates').textContent = 'Inicio · ' + lat.toFixed(4) + '°, ' + lon.toFixed(4) + '°';
    el('map-tools').hidden=false; el('empty-map').hidden=true; el('attribution').hidden=!map.online;
  } catch (err) {
    if (revision === version) el('empty-map').lastElementChild.textContent=err.message;
  }
}
async function refresh() {
  if (polling) return;
  polling = true;
  try {
    const data = await api('/api/routes');
    routes = data.routes;
    if (!routes.some(r => r.id === selected)) selected = routes[0]?.id || '';
    el('auth').hidden = true;
    el('connection').textContent = 'Servidor conectado';
    renderList(); await detail();
    const counts = Object.keys(states).map(s => routes.filter(r => r.state === s).length);
    el('queue').textContent = counts.map((n,i) => n+' '+['en cola','en análisis','listas','con error'][i]).join(' · ');
    const workers = data.workers.map(w => {
      const span = document.createElement('span');
      span.textContent = w.name + ' · ' + w.busy + '/' + w.capacity + ' procesos ocupados';
      return span;
    });
    el('workers').replaceChildren(...(workers.length ? workers : ['Sin trabajadores conectados. Arranca slave.py o utiliza iniciar.py.']));
  } catch (err) { el('connection').textContent = err.message; }
  finally { polling = false; }
}
async function upload(files) {
  const list = files ? [...files].filter(f => /\.gpx$/i.test(f.name)) : null;
  if (list && !list.length) { notice('La selección no contiene archivos GPX.'); return; }
  for (const id of ['examples','import','folder']) el(id).disabled=true;
  let items = [], errors = [];
  try {
    const headers = {'X-Atlas':'1'};
    if (list) {
      for (const [i,file] of list.entries()) {
        notice('Importando '+(i+1)+' de '+list.length+'…');
        try {
          if (file.size > 8*1024*1024) throw Error('Supera el máximo de 8 MiB.');
          const response = await api('/api/import', {method:'POST',body:file,
            headers:{...headers,'X-Filename':encodeURIComponent(file.name)}});
          items.push(...response.items);
        } catch (err) { errors.push(file.name+' · '+err.message); }
      }
    } else {
      items = (await api('/api/examples',{method:'POST',headers})).items;
    }
    if (items.length) selected = items[0].id;
    notice([items.filter(i=>i.new).length+' nuevas',items.filter(i=>!i.new).length+' ya importadas',...errors].join(' · '));
    await refresh();
  } catch (err) { notice(err.message); }
  finally {
    for (const id of ['examples','import','folder']) el(id).disabled=false;
    el('files').value=''; el('directory').value='';
  }
}
el('auth').onsubmit = e => {
  e.preventDefault(); token=el('token').value; sessionStorage.setItem('atlas-token',token); refresh();
};
el('examples').onclick=()=>upload(null);
el('import').onclick=()=>el('files').click(); el('files').onchange=e=>upload(e.target.files);
el('folder').onclick=()=>el('directory').click(); el('directory').onchange=e=>upload(e.target.files);
el('zoom-in').onclick=()=>map.zoomBy(1); el('zoom-out').onclick=()=>map.zoomBy(-1);
el('fit').onclick=()=>map.fit();
el('streets').onchange=e=>{map.online=e.target.checked; el('attribution').hidden=!map.online; map.draw();};
refresh(); setInterval(refresh,1200);
