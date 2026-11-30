const el = id => document.getElementById(id);
const asientos = new Map();
let cliente = sessionStorage.getItem('cliente-butacas');
let estado, seleccion, rondaEnviada;
let ocupada = false;
let conectado = false;

for (const letra of 'ABCDE') {
  const fila = document.createElement('div');
  fila.className = 'fila';
  const rotulo = document.createElement('span');
  rotulo.textContent = letra;
  rotulo.setAttribute('aria-hidden', 'true');
  fila.append(rotulo);
  for (let n = 1; n <= 8; n++) {
    const id = letra + n;
    const asiento = document.createElement('button');
    asiento.className = 'asiento';
    asiento.textContent = id;
    asiento.onclick = () => {
      seleccion = id;
      el('mensaje').textContent = '';
      render();
    };
    asientos.set(id, asiento);
    fila.append(asiento);
  }
  el('plano').append(fila);
}

async function api(ruta, datos) {
  const headers = {'X-Butacas': '1'};
  if (cliente) headers['X-Cliente'] = cliente;
  const opciones = datos === undefined ? {headers} :
    {method: 'POST', headers, body: JSON.stringify(datos)};
  const resp = await fetch('/api/' + ruta, opciones);
  const contenido = await resp.json();
  if (!resp.ok) throw Object.assign(new Error(contenido.error), {codigo: resp.status});
  return contenido;
}

function render() {
  const reservas = estado?.butacas || {};
  const reserva = reservas[seleccion];
  const prueba = estado?.prueba;
  const esperando = prueba?.fase === 'esperando';
  const enCurso = ['esperando', 'lista'].includes(prueba?.fase);
  for (const [id, boton] of asientos) {
    const r = reservas[id];
    boton.classList.toggle('mia', Boolean(r?.mia));
    boton.classList.toggle('ocupada', Boolean(r && !r.mia));
    boton.setAttribute('aria-label', id + ', ' + (r ? (r.mia ? 'tu reserva' : 'ocupada') : 'libre'));
    boton.setAttribute('aria-pressed', String(id === seleccion));
  }
  el('butaca').textContent = seleccion || '—';
  el('disponibilidad').textContent = reserva ? (reserva.mia ? 'Tu reserva' : 'Reservada por ' + reserva.titular) :
    (seleccion ? 'Disponible' : 'Elige una butaca');
  el('accion').textContent = reserva?.mia ? 'Cancelar reserva' : 'Reservar butaca';
  el('accion').disabled = !conectado || !seleccion || ocupada || Boolean(reserva && !reserva.mia) ||
    (seleccion === 'B4' && enCurso);
  el('competir').textContent = esperando && prueba.participas ? 'Salir de la espera' : 'Competir por B4';
  el('competir').disabled = !conectado || ocupada || prueba?.fase === 'lista' || Boolean(reservas.B4);
  if (enCurso) {
    el('resultado').textContent = esperando ? (prueba.participas ? 'Esperando al segundo cliente…' :
      'Otro cliente está esperando. Puedes unirte.') : 'Las dos peticiones compiten por B4…';
  } else if (prueba?.fase === 'terminada' && prueba.participas) {
    el('resultado').textContent = prueba.ganador === estado.cliente ? 'Has reservado B4.' :
      'B4 ya está reservada por ' + prueba.ganador + '.';
  } else if (prueba?.fase === 'caducada' && prueba.participas) {
    el('resultado').textContent = 'La prueba ha caducado. Puedes repetirla.';
  } else {
    el('resultado').textContent = reservas.B4 ? 'Libera B4 para empezar la prueba.' : '';
  }
}

async function competir(ronda) {
  rondaEnviada = ronda;
  try {
    await api('competir', {ronda});
  } catch (error) {
    el('resultado').textContent = error.message;
  }
}

async function escuchar() {
  while (true) {
    try {
      if (!cliente) {
        cliente = (await api('sesion', {})).cliente;
        sessionStorage.setItem('cliente-butacas', cliente);
      }
      estado = await api('estado?desde=' + (estado?.version ?? -1));
      conectado = true;
      el('conexion').textContent = estado.cliente + ' · En directo';
      const prueba = estado.prueba;
      if (prueba?.fase === 'lista' && prueba.participas && rondaEnviada !== prueba.id) {
        competir(prueba.id);
      }
      render();
    } catch (error) {
      conectado = false;
      if (error.codigo === 401) {
        sessionStorage.removeItem('cliente-butacas');
        cliente = null;
        estado = null;
      }
      el('conexion').textContent = 'Reconectando…';
      render();
      await new Promise(resolve => setTimeout(resolve, 1200));
    }
  }
}

async function ejecutar(ruta, datos) {
  ocupada = true;
  el('mensaje').textContent = '';
  render();
  try {
    await api(ruta, datos);
  } catch (error) {
    el('mensaje').textContent = error.message;
  } finally {
    ocupada = false;
    render();
  }
}

el('accion').onclick = () => ejecutar(estado.butacas[seleccion]?.mia ? 'cancelar' : 'reservar',
  {butaca: seleccion});
el('competir').onclick = () => {
  const prueba = estado.prueba;
  if (prueba?.fase === 'esperando' && prueba.participas) {
    ejecutar('retirar', {ronda: prueba.id});
  } else {
    seleccion = 'B4';
    ejecutar('participar', {});
  }
};
render();
escuchar();
