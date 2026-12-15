// Ayuda integrada (UD6): panel contextual con F1, ayuda de campo, buscador, recorrido guiado
// y copias de seguridad que documenta el manual de administración.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");
const raiz = path.join(__dirname, "..");
const leer = (ruta) => JSON.parse(fs.readFileSync(path.join(raiz, ruta), "utf8"));

// jsdom no refleja la propiedad «inert» en el atributo, como hacen los navegadores.
const reflejarInert = (w) =>
  Object.defineProperty(w.HTMLElement.prototype, "inert", {
    configurable: true,
    get() { return this.hasAttribute("inert"); },
    set(valor) { this.toggleAttribute("inert", Boolean(valor)); },
  });

async function abrir(t, almacenamiento = { "Alfredo.iu.recorrido.v1": "visto" }) {
  const errores = [];
  const consola = new VirtualConsole();
  consola.on("jsdomError", (error) => errores.push(error));
  const dom = new JSDOM(fs.readFileSync(path.join(raiz, "index.html"), "utf8"), {
    url: "http://localhost/",
    runScripts: "outside-only",
    pretendToBeVisual: true,
    virtualConsole: consola,
  });
  t.after(() => {
    dom.window.close();
    assert.deepEqual(errores, []);
  });
  await new Promise((resolve) => dom.window.addEventListener("load", resolve, { once: true }));
  for (const [clave, valor] of Object.entries(almacenamiento)) dom.window.localStorage.setItem(clave, valor);
  reflejarInert(dom.window);
  dom.window.fetch = async (ruta) => ({ ok: true, json: async () => leer(ruta) });
  for (const nombre of ["componentes", "pedidos", "vistas", "informes", "ayuda", "chat"])
    dom.window.eval(fs.readFileSync(path.join(raiz, `js/${nombre}.js`), "utf8"));
  const app = new dom.window.Alfredo.iu.AplicacionIU();
  await app.iniciar();
  dom.window.Alfredo.iu.aplicacion = app;
  return { app, w: dom.window, d: dom.window.document, iu: dom.window.Alfredo.iu };
}

const tecla = (w, objetivo, key) =>
  objetivo.dispatchEvent(new w.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
const ir = (app, id) => app.cambiarModulo(id);

test("F1 y «?» abren la ayuda de la pantalla actual, y Escape la cierra devolviendo el foco", async (t) => {
  const { app, w, d } = await abrir(t);
  const ayuda = leer("data/ayuda.json");
  ir(app, "productos");
  const capa = d.querySelector("#ayudaCapa");
  const boton = d.querySelector("#ayudaAbrir");
  boton.focus();

  tecla(w, boton, "F1");
  assert.equal(capa.hidden, false);
  assert.equal(d.querySelector("#ayudaTitulo").textContent, "Ayuda · Productos");
  assert.equal(d.activeElement, d.querySelector("#ayudaTitulo"));
  const contenido = d.querySelector(".ayuda-contenido").innerHTML.trim();
  assert.equal(contenido, ayuda.pantallas.productos.html);
  const enlace = d.querySelector('#ayudaCuerpo a[href^="ayuda/usuario/productos/"]');
  assert.ok(enlace, "enlaza el apartado del manual");
  assert.equal(enlace.target, "_blank");
  assert.equal(d.querySelector(".workspace").inert, true, "el resto de la página queda inerte");

  tecla(w, d.querySelector("#ayudaTitulo"), "Escape");
  assert.equal(capa.hidden, true);
  assert.equal(d.activeElement, boton);

  // «?» fuera de un campo de texto también abre la ayuda; dentro de un campo se escribe.
  tecla(w, d.body, "?");
  assert.equal(capa.hidden, false);
  d.querySelector(".ayuda-fondo[data-ayuda-cerrar]").click();
  assert.equal(capa.hidden, true);
  const buscador = d.querySelector("#buscador");
  buscador.focus();
  tecla(w, buscador, "?");
  assert.equal(capa.hidden, true);
});

test("cada pantalla del menú tiene su propia ayuda, no un enlace genérico", async (t) => {
  const { app, d } = await abrir(t);
  const vistos = new Set();
  for (const { id } of app.estado.menu) {
    ir(app, id);
    app.panelAyuda.abrir();
    const html = d.querySelector(".ayuda-contenido").innerHTML;
    assert.doesNotMatch(html, /No hay ayuda específica/, id);
    vistos.add(html);
    app.panelAyuda.cerrar();
  }
  assert.equal(vistos.size, app.estado.menu.length);
});

test("los campos muestran su ayuda, la enlazan con aria-describedby y F1 explica el campo activo", async (t) => {
  const { app, w, d } = await abrir(t);
  const campos = leer("data/ayuda-campos.json").pantallas;
  ir(app, "clientes");
  d.querySelector("#nuevo").click();
  for (const [campo, { ayuda }] of Object.entries(campos.clientes.campos)) {
    const control = d.querySelector(`#juDrawerForm [name="${campo}"]`);
    assert.ok(control, `existe el campo ${campo}`);
    const nota = d.getElementById(control.getAttribute("aria-describedby"));
    assert.equal(nota?.textContent, ayuda, campo);
  }
  const email = d.querySelector('#juDrawerForm [name="email"]');
  email.focus();
  tecla(w, email, "F1");
  assert.equal(d.querySelector("#ayudaCampoTitulo").textContent, "Campo: Correo electrónico");
  assert.equal(d.querySelector(".ayuda-campo p").textContent, campos.clientes.campos.email.ayuda);
  tecla(w, d.activeElement, "Escape");
  assert.equal(d.activeElement, email, "vuelve al campo");
  assert.ok(d.querySelector("#juDrawer.abierto"), "Escape cierra solo la ayuda");
});

test("todas las ayudas de campo de data/ayuda-campos.json están enlazadas en la interfaz", async (t) => {
  const { app, d } = await abrir(t);
  const campos = leer("data/ayuda-campos.json").pantallas;
  const abrirFormulario = {
    clientes: () => d.querySelector("#nuevo").click(),
    productos: () => d.querySelector("#nuevo").click(),
    pedidos: () => d.querySelector("#nuevo").click(),
    informes: () => {},
    configuracion: () => {},
  };
  for (const [pantalla, { campos: lista }] of Object.entries(campos)) {
    ir(app, pantalla);
    abrirFormulario[pantalla]();
    for (const campo of Object.keys(lista)) {
      const control = d.querySelector(`[data-ayuda="${pantalla}.${campo}"]`);
      assert.ok(control, `${pantalla}.${campo} tiene data-ayuda`);
      const id = `ayuda-${pantalla}-${campo}`;
      assert.ok(d.getElementById(id), `${pantalla}.${campo} tiene texto visible`);
      assert.match(control.getAttribute("aria-describedby") ?? "", new RegExp(`\\b${id}\\b`));
    }
    app.drawer.cerrar();
  }
});

test("el buscador de la ayuda encuentra apartados del manual y anuncia el resultado", async (t) => {
  const { app, w, d, iu } = await abrir(t);
  app.panelAyuda.abrir();
  const consulta = d.querySelector("#ayudaConsulta");
  consulta.value = "copia de seguridad";
  consulta.dispatchEvent(new w.Event("input"));
  const enlaces = [...d.querySelectorAll("#ayudaResultados a")].map((a) => a.getAttribute("href"));
  assert.ok(enlaces.length > 0);
  assert.ok(enlaces.some((h) => h.startsWith("ayuda/admin/administracion/")), enlaces.join());
  assert.match(d.querySelector("#ayudaResultadosEstado").textContent, /apartados? encontrados?/);

  consulta.value = "zzzz palabra inexistente";
  consulta.dispatchEvent(new w.Event("input"));
  assert.equal(d.querySelectorAll("#ayudaResultados li").length, 0);
  assert.match(d.querySelector("#ayudaResultadosEstado").textContent, /No hay apartados/);

  // Sin tildes ni mayúsculas, y el título pesa más que el texto.
  const temas = [
    { pagina: "A", titulo: "Otra cosa", enlace: "a/", texto: "habla de la preparación" },
    { pagina: "B", titulo: "Preparación de pedidos", enlace: "b/", texto: "" },
  ];
  assert.deepEqual(iu.BuscadorAyuda.buscar(temas, "PREPARACION").map((r) => r.enlace), ["b/", "a/"]);
});

test("el recorrido guiado cambia de pantalla, atrapa el teclado y se recuerda al terminar", async (t) => {
  const { app, w, d } = await abrir(t, {});
  ir(app, "resumen");
  const invitacion = d.querySelector(".ayuda-invitacion");
  assert.ok(invitacion, "invita la primera vez");
  d.querySelector("#invitacionEmpezar").click();
  const recorridos = leer("data/recorridos.json").recorridos;
  const pasos = recorridos["primeros-pasos"].pasos;
  assert.match(d.querySelector("#recorridoPaso").textContent, new RegExp(`1 de ${pasos.length}`));
  assert.equal(d.querySelector("#recorridoTitulo").textContent, pasos[0].titulo);
  d.querySelector("#recorridoSiguiente").click();
  d.querySelector("#recorridoSiguiente").click();
  assert.equal(app.estado.moduloActivo, pasos[2].ruta);
  assert.equal(d.querySelector("#recorridoTitulo").textContent, pasos[2].titulo);
  assert.equal(d.querySelector(".recorrido-tarjeta").getAttribute("role"), "dialog");

  // Mientras está abierto, F1 no abre la ayuda y Escape lo cierra.
  tecla(w, d.activeElement, "F1");
  assert.equal(d.querySelector("#ayudaCapa").hidden, true);
  tecla(w, d.activeElement, "Escape");
  assert.equal(d.querySelector("#recorrido"), null);
  assert.equal(w.localStorage.getItem("Alfredo.iu.recorrido.v1"), "visto");
  assert.equal(d.activeElement, d.querySelector("#ayudaAbrir"));
  ir(app, "resumen");
  assert.equal(d.querySelector(".ayuda-invitacion"), null, "no vuelve a invitar");
});

test("todos los pasos de los recorridos señalan un control que existe en su pantalla", async (t) => {
  const { app, d } = await abrir(t);
  for (const [id, recorrido] of Object.entries(leer("data/recorridos.json").recorridos)) {
    for (const paso of recorrido.pasos) {
      ir(app, paso.ruta);
      assert.ok(d.querySelector(paso.selector), `${id}: ${paso.selector} en ${paso.ruta}`);
    }
  }
});

test("copia de seguridad: crea, valida, restaura con confirmación y restablece", async (t) => {
  const { app, w, d, iu } = await abrir(t);
  const { CopiaSeguridad } = iu;
  const modulos = app.estado.modulos;
  const copia = JSON.parse(JSON.stringify(CopiaSeguridad.crear(modulos, new Date("2026-12-15T10:00:00Z"))));
  assert.equal(copia.version, 1);
  assert.equal(copia.exportado, "2026-12-15T10:00:00.000Z");
  assert.deepEqual(JSON.parse(JSON.stringify(CopiaSeguridad.validar(copia, modulos))), {
    clientes: copia.clientes.length,
    productos: copia.productos.length,
    pedidos: copia.pedidos.length,
    exportado: copia.exportado,
  });

  assert.throws(() => CopiaSeguridad.validar([], modulos), /no contiene una copia/);
  assert.throws(() => CopiaSeguridad.validar({ ...copia, version: 2 }, modulos), /versión 1/);
  assert.throws(() => CopiaSeguridad.validar({ ...copia, pedidos: undefined }, modulos), /lista de pedidos/);
  const huerfano = {
    ...copia,
    pedidos: [{ id: 1, nombre: "Pedido #1", cliente_id: 999, cliente: "Nadie", fecha: "2026-12-01", estado: "pendiente", notas: "",
      lineas: [{ producto_id: copia.productos[0].id, nombre: copia.productos[0].nombre, cantidad: 1, precio_centimos: Math.round(copia.productos[0].precio * 100) }],
      preparacion: null, total: copia.productos[0].precio }],
  };
  assert.throws(() => CopiaSeguridad.validar(huerfano, modulos), /cliente|Revisa los pedidos/);

  // Si el navegador rechaza una escritura, no queda ninguna clave a medias.
  const almacen = new Map([[modulos.clientes.clave, "antes"]]);
  let escrituras = 0;
  const falso = {
    getItem: (k) => (almacen.has(k) ? almacen.get(k) : null),
    setItem: (k, v) => { if (++escrituras === 2) throw new Error("lleno"); almacen.set(k, v); },
    removeItem: (k) => almacen.delete(k),
  };
  assert.throws(() => CopiaSeguridad.aplicar(copia, modulos, falso), /No se ha modificado ningún dato/);
  assert.equal(almacen.get(modulos.clientes.clave), "antes");
  assert.equal(almacen.has(modulos.productos.clave), false);

  // Restaurar desde la pantalla Configuración: pide confirmación y recarga.
  let recargas = 0;
  app.recargar = () => recargas++;
  ir(app, "configuracion");
  const nueva = { ...copia, clientes: copia.clientes.map((c, i) => (i ? c : { ...c, nombre: "Restaurada" })) };
  const vista = new iu.ConfiguracionIU(app);
  await vista.restaurar(new w.Blob([JSON.stringify(nueva)], { type: "application/json" }));
  assert.match(d.querySelector("#juModal").textContent, /Restaurar copia/);
  assert.equal(recargas, 0, "no restaura sin confirmar");
  d.querySelector("#restaurarConfirmar").click();
  assert.equal(recargas, 1);
  assert.equal(JSON.parse(w.localStorage.getItem(modulos.clientes.clave))[0].nombre, "Restaurada");

  // Un archivo no válido no toca los datos.
  const guardado = w.localStorage.getItem(modulos.clientes.clave);
  await vista.restaurar(new w.Blob(["no es json"], { type: "application/json" }));
  assert.equal(w.localStorage.getItem(modulos.clientes.clave), guardado);
  assert.match(d.querySelector(".ju-toast-stack").textContent, /El archivo no es un JSON válido/);

  // Restablecer borra los registros guardados y conserva las preferencias.
  w.localStorage.setItem("Alfredo.iu.preferencias.v1", JSON.stringify({ compacta: true, umbral: 3 }));
  vista.confirmarRestablecer();
  d.querySelector("#restablecerConfirmar").click();
  assert.equal(recargas, 2);
  for (const id of CopiaSeguridad.modulos) assert.equal(w.localStorage.getItem(modulos[id].clave), null);
  assert.notEqual(w.localStorage.getItem("Alfredo.iu.preferencias.v1"), null);
});

test("sin los archivos de ayuda la aplicación funciona y lo indica en el panel", async (t) => {
  const errores = [];
  const consola = new VirtualConsole();
  consola.on("jsdomError", (e) => errores.push(e));
  const dom = new JSDOM(fs.readFileSync(path.join(raiz, "index.html"), "utf8"), {
    url: "http://localhost/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: consola,
  });
  t.after(() => dom.window.close());
  await new Promise((r) => dom.window.addEventListener("load", r, { once: true }));
  dom.window.fetch = async (ruta) => {
    if (/ayuda|recorridos/.test(ruta)) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, json: async () => leer(ruta) };
  };
  for (const nombre of ["componentes", "pedidos", "vistas", "informes", "ayuda"])
    dom.window.eval(fs.readFileSync(path.join(raiz, `js/${nombre}.js`), "utf8"));
  const app = new dom.window.Alfredo.iu.AplicacionIU();
  await app.iniciar();
  app.cambiarModulo("clientes");
  assert.ok(dom.window.document.querySelector("#escenario table"));
  app.panelAyuda.abrir();
  assert.match(dom.window.document.querySelector(".ayuda-contenido").textContent, /No hay ayuda específica/);
  assert.deepEqual(errores, []);
});
