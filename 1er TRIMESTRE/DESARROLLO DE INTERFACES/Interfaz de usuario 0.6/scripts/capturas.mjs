// Hace todas las capturas de pantalla de la documentación con la aplicación real:
// arranca el servidor en otro puerto, abre Chrome sin interfaz con un perfil vacío,
// carga los datos de ejemplo y recorre las pantallas y los pasos del tutorial.
// Uso: node scripts/capturas.mjs   (repetir solo cuando cambie la interfaz)
import path from "node:path";
import { abrirNavegador, arrancarServidor, esperar, raiz } from "./chrome.mjs";

const destino = path.join(raiz, "docs/img/capturas");
const servidor = await arrancarServidor(8790);
const navegador = await abrirNavegador({ ancho: 1440, alto: 900 });
const { evaluar } = navegador;
const hechas = [];

const ayudas = `
  window.__esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  window.__hasta = async (f, intentos = 100) => { for (let i = 0; i < intentos && !f(); i++) await __esperar(100); if (!f()) throw new Error("Tiempo agotado: " + f); };
  window.__ir = async (id) => { location.hash = id; await __hasta(() => document.querySelector("#nombreModulo")?.textContent && Alfredo.iu.aplicacion.estado.moduloActivo === id); await __esperar(500); };
  window.__elegir = (select, texto) => { const o = [...select.options].find((o) => o.textContent.trim().startsWith(texto)); if (!o) throw new Error("Sin opción " + texto); select.value = o.value; select.dispatchEvent(new Event("change", { bubbles: true })); };
  window.__escribir = (campo, valor) => { campo.value = valor; campo.dispatchEvent(new Event("input", { bubbles: true })); campo.dispatchEvent(new Event("change", { bubbles: true })); };
  window.__sinAvisos = () => document.querySelectorAll(".ju-toast-stack > *").forEach((t) => t.remove());
  window.__tecla = (key) => document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  window.__boton = (texto, raiz = document) => [...raiz.querySelectorAll("button")].find((b) => b.textContent.trim() === texto);
  true`;

async function captura(nombre, { avisos = false } = {}) {
  if (!avisos) await evaluar("__sinAvisos()");
  await esperar(350);
  await navegador.capturar(path.join(destino, `${nombre}.png`));
  hechas.push(nombre);
  console.log(`docs/img/capturas/${nombre}.png`);
}

try {
  // Perfil vacío: recorrido ya visto para que la invitación no tape las pantallas.
  await navegador.navegar(servidor.url + "login.html");
  await evaluar(`localStorage.clear(); localStorage.setItem("Alfredo.iu.recorrido.v1", "visto"); true`);
  await navegador.navegar(servidor.url + "#informes");
  await evaluar(ayudas);
  await evaluar(`(async () => { await __hasta(() => document.querySelector("#cargarEjemplo")); document.querySelector("#cargarEjemplo").click(); await __hasta(() => !document.querySelector("#cargarEjemplo")); return true; })()`);

  // Pantallas
  await evaluar(`__ir("resumen")`);
  await captura("resumen");

  await evaluar(`__ir("clientes")`);
  await captura("clientes");
  await evaluar(`(async () => { document.querySelector("#nuevo").click(); await __hasta(() => document.querySelector("#juDrawer.abierto")); })()`);
  await captura("cliente-formulario");
  await evaluar(`(async () => { __tecla("Escape"); await __hasta(() => !document.querySelector("#juDrawer.abierto")); })()`);

  await evaluar(`__ir("productos")`);
  await captura("productos");
  await evaluar(`(async () => { __boton("Editar", document.querySelector("#escenario")).click(); await __hasta(() => document.querySelector("#juDrawer.abierto")); await __esperar(300); document.querySelector('#juDrawer [name="precio"]').focus(); })()`);
  await captura("producto-formulario");
  await evaluar(`(async () => { __tecla("Escape"); await __hasta(() => !document.querySelector("#juDrawer.abierto")); })()`);

  // Ayuda contextual de Productos
  await evaluar(`(async () => { document.querySelector("#ayudaAbrir").click(); await __hasta(() => !document.querySelector("#ayudaCapa").hidden); })()`);
  await captura("ayuda-panel");
  await evaluar(`(async () => { __escribir(document.querySelector("#ayudaConsulta"), "copia"); document.querySelector("#ayudaBuscador").requestSubmit(); await __hasta(() => document.querySelector("#ayudaResultados li")); document.querySelector("#ayudaResultados").scrollIntoView({ block: "center" }); })()`);
  await captura("ayuda-busqueda");
  await evaluar(`(async () => { __tecla("Escape"); await __hasta(() => document.querySelector("#ayudaCapa").hidden); })()`);

  // Ayuda de un campo concreto: F1 con el foco en «Stock total»
  await evaluar(`(async () => { document.querySelector("#nuevo").click(); await __hasta(() => document.querySelector("#juDrawer.abierto")); await __esperar(300); const campo = document.querySelector('#juDrawer [name="stock"]'); campo.focus(); campo.dispatchEvent(new KeyboardEvent("keydown", { key: "F1", bubbles: true })); await __hasta(() => !document.querySelector("#ayudaCapa").hidden); })()`);
  await captura("ayuda-campo");
  await evaluar(`(async () => { __tecla("Escape"); await __hasta(() => document.querySelector("#ayudaCapa").hidden); __tecla("Escape"); await __hasta(() => !document.querySelector("#juDrawer.abierto")); })()`);

  await evaluar(`__ir("pedidos")`);
  await captura("pedidos");

  await evaluar(`__ir("preparacion")`);
  await captura("preparacion");
  await evaluar(`(async () => { document.querySelector(".preparacion-tarjeta").click(); await __hasta(() => document.querySelector("#juDrawer.abierto #juPreparacionCerrar")); })()`);
  await captura("preparacion-panel");
  await evaluar(`(async () => { document.querySelector("#juPreparacionCerrar").click(); await __hasta(() => !document.querySelector("#juDrawer.abierto")); })()`);

  await evaluar(`__ir("informes")`);
  await evaluar(`(async () => { document.querySelector("#generarInforme").click(); await __hasta(() => document.querySelector("#informeIframe"), 200); await __esperar(2500); })()`);
  await captura("informes");
  await evaluar(`(async () => { const f = document.querySelector("#informeForm"); __escribir(f.desde, "2000-01-01"); __escribir(f.hasta, "2000-01-31"); document.querySelector("#generarInforme").click(); await __hasta(() => document.querySelector(".informe-vacio")); })()`);
  await captura("informes-vacio");
  await evaluar(`document.querySelector("#vacioRestablecer").click(); true`);

  await evaluar(`__ir("configuracion")`);
  await captura("configuracion");

  await evaluar(`(async () => { await __ir("resumen"); document.querySelector("#chatAbrir").click(); await __hasta(() => !document.querySelector("#chatPanel").hidden); await __esperar(400); })()`);
  await captura("asistente");
  await evaluar(`(async () => { document.querySelector("#chatPanel").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __hasta(() => document.querySelector("#chatPanel").hidden); })()`);

  // Recorrido guiado: paso 3 de 8 (buscador de Clientes)
  await evaluar(`(async () => { Alfredo.iu.aplicacion.panelAyuda.recorrido.iniciar("primeros-pasos"); await __hasta(() => document.querySelector("#recorrido")); for (const _ of [1, 2]) { document.querySelector("#recorridoSiguiente").click(); await __esperar(700); } await __hasta(() => document.querySelector("#recorridoPaso")?.textContent.includes("3")); })()`);
  await captura("recorrido");
  await evaluar(`(async () => { document.querySelector("#recorridoSalir").click(); await __hasta(() => !document.querySelector("#recorrido")); })()`);

  // Tutorial: del pedido al informe
  await evaluar(`(async () => { await __ir("pedidos"); document.querySelector("#nuevo").click(); await __hasta(() => document.querySelector("#juPedidoForm")); await __esperar(300); })()`);
  await captura("tutorial-1-nuevo-pedido");
  await evaluar(`(async () => {
    const f = document.querySelector("#juPedidoForm");
    __elegir(f.cliente_id, "Marta Ruiz Soler");
    __elegir(f.estado, "confirmado");
    let filas = f.querySelectorAll(".ju-order-line");
    __elegir(filas[0].querySelector("select"), "Monitor UltraView 27");
    __escribir(filas[0].querySelector('input[type="number"]'), "2");
    document.querySelector("#juPedidoAdd").click();
    const actual = () => document.querySelector("#juPedidoForm");
    await __hasta(() => actual().querySelectorAll(".ju-order-line").length === 2);
    filas = actual().querySelectorAll(".ju-order-line");
    __elegir(filas[1].querySelector("select"), "Teclado Mecánico K500");
    __escribir(filas[1].querySelector('input[type="number"]'), "3");
    await __esperar(300);
    document.querySelector("#juPedidoTotal").scrollIntoView({ block: "center" });
    if (!document.querySelector("#juPedidoTotal").textContent.includes("699,65")) throw new Error("Total inesperado: " + document.querySelector("#juPedidoTotal").textContent);
  })()`);
  await captura("tutorial-2-pedido-relleno");
  await evaluar(`(async () => {
    document.querySelector('#juPedidoForm [type="submit"]').click();
    await __hasta(() => !document.querySelector("#juDrawer.abierto"));
    __escribir(document.querySelector("#buscador"), "Marta");
    await __esperar(400);
  })()`);
  await captura("tutorial-3-pedido-guardado", { avisos: true });

  await evaluar(`(async () => {
    const id = Math.max(...Alfredo.iu.aplicacion.estado.modulos.pedidos.registros.map((p) => p.id));
    __escribir(document.querySelector("#buscador"), "");
    await __ir("preparacion");
    document.querySelector('.preparacion-tarjeta[data-preparar-pedido="' + id + '"]').click();
    await __hasta(() => document.querySelector("#juDrawer.abierto #juPreparacionCerrar"));
    for (const casilla of document.querySelectorAll('.ju-preparacion-lista input[type="checkbox"]')) { casilla.click(); await __esperar(150); }
  })()`);
  await captura("tutorial-4-preparacion");
  await evaluar(`(async () => { document.querySelector("#juPreparacionLista").click(); await __esperar(200); document.querySelector("#juPreparacionCerrar").click(); await __hasta(() => !document.querySelector("#juDrawer.abierto")); })()`);

  await evaluar(`(async () => {
    await __ir("informes");
    const f = document.querySelector("#informeForm");
    __elegir(f.tipo, "Ventas");
    __elegir(f.cliente, "Marta Ruiz Soler");
    __elegir(f.agrupar, "Mes");
    __elegir(f.estado, "Confirmados");
    await __esperar(300);
  })()`);
  await captura("tutorial-5-filtros-informe");
  await evaluar(`(async () => { document.querySelector("#generarInforme").click(); await __hasta(() => document.querySelector("#informeIframe"), 200); await __esperar(2500); })()`);
  await captura("tutorial-6-informe-generado");

  if (navegador.errores.length) console.warn("Errores en la consola del navegador:\n" + navegador.errores.join("\n"));
  console.log(`${hechas.length} capturas`);
} finally {
  await navegador.cerrar();
  servidor.cerrar();
}
