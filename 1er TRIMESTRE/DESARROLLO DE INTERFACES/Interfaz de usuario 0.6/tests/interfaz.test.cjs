const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");
const raiz = path.join(__dirname, "..");

async function abrir(t, almacenamiento = {}) {
  const errores = [];
  const consola = new VirtualConsole();
  consola.on("jsdomError", (error) => errores.push(error));
  const dom = new JSDOM(
    fs.readFileSync(path.join(raiz, "index.html"), "utf8"),
    {
      url: "http://localhost/",
      runScripts: "outside-only",
      pretendToBeVisual: true,
      virtualConsole: consola,
    },
  );
  t.after(() => {
    dom.window.close();
    assert.deepEqual(errores, []);
  });
  await new Promise((resolve) =>
    dom.window.addEventListener("load", resolve, { once: true }),
  );
  for (const [clave, valor] of Object.entries(almacenamiento)) {
    dom.window.localStorage.setItem(clave, valor);
  }
  const estilos = dom.window.document.createElement("style");
  estilos.textContent = fs.readFileSync(
    path.join(raiz, "css/estilo.css"),
    "utf8",
  );
  dom.window.document.head.appendChild(estilos);
  dom.window.fetch = async (ruta) => ({
    ok: true,
    json: async () =>
      JSON.parse(fs.readFileSync(path.join(raiz, ruta), "utf8")),
  });
  for (const nombre of ["componentes", "pedidos", "vistas", "informes", "ayuda", "chat"])
    dom.window.eval(
      fs.readFileSync(path.join(raiz, `js/${nombre}.js`), "utf8"),
    );
  const app = new dom.window.Alfredo.iu.AplicacionIU();
  await app.iniciar();
  dom.window.Alfredo.iu.aplicacion = app;
  const chat = new dom.window.Alfredo.iu.ChatIU();
  return {
    app,
    chat,
    w: dom.window,
    d: dom.window.document,
    iu: dom.window.Alfredo.iu,
  };
}

async function recibirBorrador(chat, w, cambios = {}) {
  w.fetch = async () => ({
    ok: true,
    headers: { get: () => "application/json" },
    json: async () => ({ respuesta: "He preparado un borrador. Revísalo antes de guardar.", accion: {
      tipo: "preparar_cliente", datos: { nombre: "Nora", apellidos: "Sánchez Suárez", email: "nora@example.com", telefono: "683460193", empresa: "Empresa de prueba SL", observaciones: "Método de pago: Tarjeta. Fecha de creación: 18/05/2023.", ...cambios },
    } }),
  });
  chat.mostrar(true);
  chat.entrada.value = "Prepara un cliente con estos datos";
  await chat.enviar();
}

test("el chat prepara el formulario y solo guarda el cliente cuando el usuario lo revisa y envía", async (t) => {
  const { app, chat, d, w } = await abrir(t);
  const originales = JSON.stringify(app.estado.modulos.clientes.registros);
  assert.equal(d.querySelector(".workspace-footer"), null);
  await recibirBorrador(chat, w);
  assert.equal(JSON.stringify(app.estado.modulos.clientes.registros), originales);
  const boton = d.querySelector(".ju-chat-revisar");
  boton.click();
  const form = d.querySelector("#juDrawerForm");
  assert.equal(app.estado.moduloActivo, "clientes");
  assert.equal(form.elements.nombre.value, "Nora");
  assert.equal(form.elements.apellidos.value, "Sánchez Suárez");
  assert.equal(form.elements.telefono.value, "683 460 193");
  assert.equal(form.elements.empresa.value, "Empresa de prueba SL");
  assert.match(form.elements.observaciones.value, /Fecha de creación: 18\/05\/2023/);
  assert.equal(form.elements.fecha_nacimiento.value, "");
  assert.equal(form.elements.activo.checked, true);
  assert.equal(JSON.stringify(app.estado.modulos.clientes.registros), originales);
  assert.equal(form.querySelector('[type="submit"]').textContent, "Guardar cliente");
  assert.equal(boton.disabled, true);
  form.elements.nombre.value = "Nora corregida";
  form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  const nuevo = app.estado.modulos.clientes.registros.at(-1);
  assert.equal(nuevo.nombre, "Nora corregida");
  assert.equal(nuevo.email, "nora@example.com");
  assert.equal(nuevo.id, 3);
  assert.equal(JSON.parse(w.localStorage.getItem("Alfredo.iu.clientes.v1")).at(-1).nombre, "Nora corregida");
  assert.equal(d.querySelector("#juDrawer").inert, true);
});

test("un borrador incompleto exige los campos obligatorios y cancelar no crea registros", async (t) => {
  const { app, chat, d, w } = await abrir(t);
  await recibirBorrador(chat, w, { email: "" });
  d.querySelector(".ju-chat-revisar").click();
  const form = d.querySelector("#juDrawerForm");
  assert.equal(form.checkValidity(), false);
  form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  assert.equal(app.estado.modulos.clientes.registros.length, 2);
  d.querySelector("#juDrawerCancel").click();
  assert.equal(app.estado.modulos.clientes.registros.length, 2);
  assert.equal(w.localStorage.getItem("Alfredo.iu.clientes.v1"), null);
});

test("revisar un borrador no sobrescribe un editor abierto", async (t) => {
  const { app, chat, d, w } = await abrir(t);
  await recibirBorrador(chat, w);
  app.cambiarModulo("productos");
  app.drawer.abrirCrear();
  d.querySelector('#juDrawerForm [name="nombre"]').value = "Trabajo pendiente";
  d.querySelector(".ju-chat-revisar").click();
  assert.equal(app.estado.moduloActivo, "productos");
  assert.equal(d.querySelector('#juDrawerForm [name="nombre"]').value, "Trabajo pendiente");
  assert.match(chat.error.textContent, /formulario abierto/);
});

test("el asistente conserva la conversación al navegar y respeta los editores existentes", async (t) => {
  const { app, chat, d, w } = await abrir(t);
  w.fetch = async () => ({
    ok: true,
    headers: { get: () => "application/json" },
    json: async () => ({ respuesta: "Puedes crear clientes con el botón Nuevo." }),
  });
  d.querySelector("#chatAbrir").click();
  chat.entrada.value = "¿Cómo creo un cliente?";
  chat.formulario.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(chat.historial.length, 2);
  app.cambiarModulo("clientes");
  assert.equal(chat.panel.hidden, false);
  assert.equal(chat.historial.length, 2);
  d.querySelector("#nuevo").click();
  assert.equal(chat.panel.closest(".workspace").inert, true);
  assert.equal(d.querySelector("#juDrawer").inert, false);
  app.drawer.cerrar();
  assert.equal(chat.panel.closest(".workspace").inert, false);
  assert.equal(chat.historial.length, 2);
});

test("abre el resumen y todas las rutas, con manual integrado y componentes separados", async (t) => {
  const { app, d } = await abrir(t);
  assert.equal(d.querySelector("h1").textContent, "Resumen");
  assert.equal(d.querySelectorAll(".stats-grid .stat-card").length, 4);
  assert.equal(d.querySelectorAll(".chart").length, 1);
  for (const [ruta, titulo] of [
    ["clientes", "Clientes"],
    ["productos", "Productos"],
    ["pedidos", "Pedidos"],
    ["preparacion", "Preparación de pedidos"],
    ["identidad", "Manual de identidad"],
    ["configuracion", "Configuración"],
  ]) {
    app.cambiarModulo(ruta);
    assert.equal(d.querySelector("h1").textContent, titulo);
    assert.equal(
      d.querySelector('#navegacion [aria-current="page"]').dataset.id,
      ruta,
    );
  }
  app.cambiarModulo("componentes");
  assert.equal(d.querySelectorAll("#entidades article").length, 4);
  assert.equal(d.querySelector("#entidades").hidden, false);
  app.mostrarVista("Toasts");
  assert.ok(d.querySelector("[data-t]"));
  app.cambiarModulo("clientes");
  assert.equal(d.querySelector("#entidades").hidden, true);
});

test("crea, edita, busca y exporta clientes mediante los controles reales del DOM", async (t) => {
  const { app, d, w, iu } = await abrir(t);
  app.cambiarModulo("clientes");
  d.querySelector("#nuevo").click();
  assert.equal(d.querySelector("#juDrawer").inert, false);
  assert.equal(d.querySelector(".workspace").inert, true);
  let form = d.querySelector("#juDrawerForm");
  form.elements.nombre.value = "Mónica";
  form.elements.email.value = "monica@example.com";
  form.elements.empresa.value = "Estudio Sur";
  form.dispatchEvent(
    new w.Event("submit", { bubbles: true, cancelable: true }),
  );
  assert.equal(app.estado.modulo.registros.length, 3);
  assert.equal(d.querySelector("#juDrawer").inert, true);
  const busqueda = d.querySelector("#buscador");
  busqueda.value = "monica";
  busqueda.dispatchEvent(new w.Event("input", { bubbles: true }));
  assert.equal(d.querySelectorAll("tbody tr").length, 1);
  d.querySelector("tbody button").click();
  form = d.querySelector("#juDrawerForm");
  form.elements.nombre.value = "Mónica López";
  form.dispatchEvent(
    new w.Event("submit", { bubbles: true, cancelable: true }),
  );
  assert.ok(d.querySelector("tbody").textContent.includes("Mónica López"));
  let descarga;
  iu.Descargas.guardar = (nombre, contenido) => {
    descarga = { nombre, contenido };
  };
  d.querySelector("#exportarCSV").click();
  assert.equal(descarga.nombre, "alfredo-clientes.csv");
  assert.ok(descarga.contenido.includes("Mónica López"));
  assert.ok(!descarga.contenido.includes("Laura"));
  busqueda.value = "sin coincidencias";
  busqueda.dispatchEvent(new w.Event("input"));
  assert.ok(
    d
      .querySelector(".empty-state")
      .textContent.includes("No encontramos resultados"),
  );
  d.querySelector("#accionVacio").click();
  assert.equal(d.querySelectorAll("tbody tr").length, 3);
});

test("pagina, ordena y filtra sin perder filas y exporta todas las coincidencias", async (t) => {
  const { app, d, w, iu } = await abrir(t);
  const clientes = app.estado.modulos.clientes;
  for (let i = 0; i < 24; i++)
    clientes.guardarRegistro({
      nombre: `Contacto ${i}`,
      email: `c${i}@example.com`,
      empresa: "QA",
    });
  app.cambiarModulo("clientes");
  assert.equal(d.querySelectorAll("tbody tr").length, 10);
  d.querySelector("#siguientePagina").click();
  assert.equal(d.querySelectorAll("tbody tr").length, 10);
  d.querySelector("#siguientePagina").click();
  assert.equal(d.querySelectorAll("tbody tr").length, 6);
  const filtro = d.querySelector("#filtroTabla");
  filtro.value = "QA";
  filtro.dispatchEvent(new w.Event("change"));
  assert.equal(app.tablas.clientes.pagina, 1);
  let contenido;
  iu.Descargas.guardar = (_, csv) => {
    contenido = csv;
  };
  d.querySelector("#exportarCSV").click();
  assert.equal(contenido.split("\r\n").length, 25);
  d.querySelector('[data-sort="nombre"]').click();
  assert.equal(
    d.querySelector('[aria-sort="ascending"] button').dataset.sort,
    "nombre",
  );
  assert.ok(d.querySelector("tbody").textContent.includes("Contacto 0"));
});

test("confirma un pedido desde el formulario, actualiza reservas y los datos de las gráficas", async (t) => {
  const { app, d, w } = await abrir(t);
  app.cambiarModulo("pedidos");
  d.querySelector("#nuevo").click();
  const form = d.querySelector("#juPedidoForm");
  form.elements.cliente_id.value = "1";
  form.elements.estado.value = "confirmado";
  form.elements.fecha.value = "2026-10-28";
  d.querySelector(".ju-order-line select").value = "1";
  d.querySelector(".ju-order-line input").value = "2";
  form.dispatchEvent(new w.Event("change", { bubbles: true }));
  assert.ok(
    d
      .querySelector("#juPedidoTotal")
      .textContent.replaceAll(".", "")
      .includes("1499,98"),
  );
  form.dispatchEvent(
    new w.Event("submit", { bubbles: true, cancelable: true }),
  );
  assert.equal(app.estado.modulos.pedidos.reservado(1), 2);
  app.mesResumen = "2026-10";
  app.cambiarModulo("resumen");
  assert.ok(
    d
      .querySelector(".chart-data tbody")
      .textContent.replaceAll(".", "")
      .includes("1499,98"),
  );
  assert.ok(d.querySelector(".legend").textContent.includes("Confirmados1"));
});

test("prepara un pedido desde la tabla, recupera el progreso y mantiene la reserva", async (t) => {
  const inicial = await abrir(t);
  const modulo = inicial.app.estado.modulos.pedidos;
  const pedido = modulo.guardarRegistro({
    cliente_id: 1,
    fecha: "2026-11-30",
    estado: "pendiente",
    lineas: [{ producto_id: 1, cantidad: 2 }, { producto_id: 2, cantidad: 1 }],
  });
  inicial.app.cambiarModulo("pedidos");
  const selector = `[data-preparar-pedido="${pedido.id}"]`;
  assert.equal(inicial.d.querySelector(selector), null);
  modulo.guardarRegistro({ ...pedido, estado: "confirmado" }, pedido.id);
  inicial.app.mostrarListado();
  inicial.d.querySelector(selector).click();
  assert.equal(inicial.d.querySelector("#juPreparacionLista").disabled, true);
  inicial.d.activeElement.click();
  assert.equal(inicial.d.querySelector("#juPreparacionProgreso").value, 1);
  assert.match(inicial.d.querySelector("tbody").textContent, /1 de 2 preparadas/);
  inicial.d.querySelector("#juPreparacionCerrar").click();
  assert.equal(inicial.d.activeElement, inicial.d.querySelector(selector));

  const { app, d } = await abrir(t, {
    [modulo.clave]: inicial.w.localStorage.getItem(modulo.clave),
  });
  app.cambiarModulo("pedidos");
  d.querySelector(selector).click();
  const [primera, segunda] = d.querySelectorAll(".ju-preparacion-linea input");
  assert.equal(primera.checked, true);
  assert.equal(segunda.checked, false);
  segunda.click();
  d.querySelector("#juPreparacionLista").click();
  assert.match(d.querySelector("tbody").textContent, /Listo para recoger/);
  assert.equal(app.estado.modulos.pedidos.reservado(1), 2);
  assert.equal(app.estado.modulos.pedidos.reservado(2), 1);
  segunda.click();
  assert.doesNotMatch(d.querySelector("tbody").textContent, /Listo para recoger/);
  assert.equal(d.querySelector("#juPreparacionLista").disabled, true);
});

test("el tablero muestra los confirmados y mueve la tarjeta al guardar cada avance", async (t) => {
  const { app, d, w } = await abrir(t);
  const modulo = app.estado.modulos.pedidos;
  const entrada = {
    cliente_id: 1,
    fecha: "2026-12-01",
    lineas: [{ producto_id: 1, cantidad: 2 }, { producto_id: 2, cantidad: 1 }],
  };
  modulo.guardarRegistro({ ...entrada, estado: "pendiente" });
  modulo.guardarRegistro({ ...entrada, estado: "cancelado" });
  const pedido = modulo.guardarRegistro({ ...entrada, estado: "confirmado" });
  app.cambiarModulo("pedidos");
  assert.ok(d.querySelector('#escenario a[href="#preparacion"]'));
  const cambio = new Promise((resolve) => w.addEventListener("hashchange", resolve, { once: true }));
  d.querySelector('#navegacion a[href="#preparacion"]').click();
  await cambio;

  const tarjeta = () => d.querySelector(".preparacion-tarjeta");
  const columna = () => tarjeta().closest("section").getAttribute("aria-labelledby");
  assert.equal(d.querySelectorAll(".preparacion-columna").length, 3);
  assert.equal(d.querySelectorAll(".preparacion-tarjeta").length, 1);
  assert.equal(Number(tarjeta().dataset.prepararPedido), pedido.id);
  assert.equal(columna(), "preparacion-preparar");
  tarjeta().focus();
  tarjeta().click();
  assert.equal(d.querySelector("#juPreparacionLista").disabled, true);
  const [primera, segunda] = d.querySelectorAll(".ju-preparacion-linea input");
  primera.click();
  assert.equal(columna(), "preparacion-preparando");
  assert.match(tarjeta().textContent, /1 de 2 líneas preparadas/);
  segunda.click();
  assert.equal(columna(), "preparacion-preparando");
  d.querySelector("#juPreparacionLista").click();
  d.querySelector("#juPreparacionCerrar").click();
  assert.equal(columna(), "preparacion-listo");
  assert.match(tarjeta().textContent, /Ver preparación/);
  assert.equal(d.activeElement, tarjeta());
  assert.equal(modulo.reservado(1), 2);

  tarjeta().click();
  d.querySelector(".ju-preparacion-linea input").click();
  assert.equal(columna(), "preparacion-preparando");
  d.querySelector("#juPreparacionCerrar").click();
  assert.equal(d.activeElement, tarjeta());
});

test("guarda preferencias, exporta identidad y Escape cierra solo el diálogo superior", async (t) => {
  const { app, d, w, iu } = await abrir(t);
  app.cambiarModulo("configuracion");
  const compactas = d.querySelector("#tablasCompactas");
  compactas.click();
  assert.equal(d.body.classList.contains("compact-tables"), true);
  assert.equal(
    JSON.parse(w.localStorage.getItem("Alfredo.iu.preferencias.v1")).compacta,
    true,
  );
  app.cambiarModulo("identidad");
  let archivo;
  iu.Descargas.guardar = (_, contenido) => {
    archivo = JSON.parse(contenido);
  };
  d.querySelector("#descargarIdentidad").click();
  assert.equal(archivo.marca, "Alfredo");
  assert.equal(
    archivo.colores.find((c) => c.token === "--color").valor,
    "#6842a6",
  );
  assert.equal(d.querySelectorAll(".swatch").length, 6);
  app.cambiarModulo("clientes");
  d.querySelector("#nuevo").click();
  app.modal.abrir("Prueba", '<button type="button">Cerrar</button>');
  d.dispatchEvent(
    new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
  assert.equal(d.querySelector("#juModal").inert, true);
  assert.equal(d.querySelector("#juDrawer").inert, false);
  d.dispatchEvent(
    new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
  assert.equal(d.querySelector("#juDrawer").inert, true);
  assert.equal(d.querySelector(".workspace").inert, false);
});

test("informes: avisa sin datos, carga ejemplos, genera la vista previa, exporta y valida las fechas", async (t) => {
  const { app, d, w, iu } = await abrir(t);
  const hasta = async (condicion) => {
    for (let i = 0; i < 50 && !condicion(); i++) await new Promise((resolve) => setImmediate(resolve));
    assert.ok(condicion());
  };
  const campo = (nombre, valor) => {
    const control = d.querySelector(`#informeForm [name="${nombre}"]`);
    control.value = valor;
    control.dispatchEvent(new w.Event("change", { bubbles: true }));
  };
  app.cambiarModulo("informes");
  assert.equal(d.querySelector("h1").textContent, "Informes");
  assert.equal(d.querySelector('#navegacion [aria-current="page"]').dataset.id, "informes");

  // Sin pedidos no se crea un informe vacío: se explica el motivo.
  d.querySelector("#generarInforme").click();
  assert.match(d.querySelector("#informeVisor").textContent, /No hay datos para estos filtros/);
  assert.equal(d.querySelector('[data-accion="pdf"]').disabled, true);

  d.querySelector("#cargarEjemplo").click();
  await hasta(() => app.estado.modulos.pedidos.registros.length === 24);
  await hasta(() => !d.querySelector("#cargarEjemplo"));

  const documentos = [];
  w.pdfMake = { createPdf: (definicion) => (documentos.push(definicion), { getBlob: async () => new w.Blob(["%PDF-1.7"]) }) };
  w.Chart = function Chart() {};
  iu.GraficaInforme.imagen = async () => "data:image/png;base64,AAAA";
  w.URL.createObjectURL = () => "blob:informe";
  w.URL.revokeObjectURL = () => {};

  campo("agrupar", "mes");
  d.querySelector("#generarInforme").click();
  await hasta(() => d.querySelector("#informeIframe"));
  assert.equal(d.querySelector("#informeIframe").getAttribute("src"), "blob:informe");
  assert.equal(documentos.length, 1);
  assert.equal(documentos[0].content[0].text, "Informe de ventas");
  assert.equal(d.querySelectorAll("#informeResumen .stat-card").length, 4);
  assert.match(d.querySelector("#informeEstado").textContent, /Informe generado: Informe de ventas · 16 pedidos/);
  assert.equal(d.querySelector('[data-accion="pdf"]').disabled, false);

  const descargas = [];
  iu.Descargas.guardar = (nombre, contenido, tipo) => descargas.push({ nombre, contenido, tipo });
  d.querySelector('[data-accion="csv"]').click();
  d.querySelector('[data-accion="pdf"]').click();
  assert.match(descargas[0].nombre, /^alfredo-informe-ventas-es-\d{4}-\d{2}-\d{2}\.csv$/);
  assert.match(descargas[0].contenido, /"Mes";"Nº";"Pedido"/);
  assert.equal(descargas[1].tipo, "application/pdf");

  // El informe se conserva al volver a la vista.
  app.cambiarModulo("resumen");
  app.cambiarModulo("informes");
  assert.ok(d.querySelector("#informeIframe"));
  assert.equal(d.querySelector('#informeForm [name="agrupar"]').value, "mes");

  // Un filtro sin resultados muestra el aviso y desactiva las exportaciones.
  campo("desde", "2025-01-01");
  campo("hasta", "2025-01-31");
  d.querySelector("#generarInforme").click();
  assert.equal(d.querySelector("#informeIframe"), null);
  assert.match(d.querySelector("#informeVisor").textContent, /Ningún pedido coincide/);
  assert.equal(d.querySelector('[data-accion="csv"]').disabled, true);
  assert.equal(documentos.length, 1);

  campo("desde", "2026-12-31");
  campo("hasta", "2026-01-01");
  d.querySelector("#generarInforme").click();
  assert.equal(d.querySelector("#informeError").hidden, false);
  assert.match(d.querySelector("#informeError").textContent, /no puede ser posterior/);
  assert.equal(d.querySelector('#informeForm [name="desde"]').getAttribute("aria-invalid"), "true");

  // Inventario en inglés con el mismo flujo.
  d.querySelector("#restablecerInforme").click();
  campo("tipo", "inventario");
  assert.equal(d.querySelector('fieldset[data-para="inventario"]').hidden, false);
  assert.equal(d.querySelector('fieldset[data-para="ventas"]').hidden, true);
  campo("idioma", "en");
  d.querySelector("#generarInforme").click();
  await hasta(() => documentos.length === 2);
  assert.equal(documentos[1].content[0].text, "Inventory report");
  assert.equal(documentos[1].pageOrientation, "landscape");
});
