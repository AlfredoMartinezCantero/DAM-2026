const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const XLSX = require("xlsx");
const raiz = path.join(__dirname, "..");
const leer = (nombre) => JSON.parse(fs.readFileSync(path.join(raiz, "data", `${nombre}.json`), "utf8"));
const plano = (dato) => JSON.parse(JSON.stringify(dato));

function entorno() {
  const almacen = new Map();
  const localStorage = {
    getItem: (clave) => almacen.get(clave) ?? null,
    setItem: (clave, valor) => almacen.set(clave, valor),
  };
  const contexto = { window: { localStorage }, URL, document: { addEventListener() {} } };
  for (const archivo of ["componentes.js", "pedidos.js", "informes.js"])
    vm.runInNewContext(fs.readFileSync(path.join(raiz, "js", archivo), "utf8"), contexto);
  const iu = contexto.window.Alfredo.iu;
  const clientes = new iu.ModuloDatos("clientes", leer("clientes"));
  const productos = new iu.ModuloDatos("productos", leer("productos"));
  const pedidos = new iu.ModuloPedidos(leer("pedidos"), clientes, productos);
  const modulos = { clientes, productos, pedidos };
  const origen = () => ({
    pedidos: pedidos.registros,
    clientes: clientes.registros,
    productos: productos.registros,
    reservado: (id) => pedidos.reservado(id),
    umbral: 5,
  });
  return { iu, modulos, origen };
}

function conEjemplo() {
  const e = entorno();
  e.iu.InformesIU.importarEjemplo(e.modulos, leer("ejemplo"));
  return e;
}

const filtros = (iu, cambios = {}) => ({ ...iu.DatosInforme.filtrosPorDefecto(), ...cambios });
const centimos = (valor) => Math.round(valor * 100);

test("los pedidos de ejemplo pasan por las validaciones de stock y no se cargan dos veces", () => {
  const { iu, modulos } = conEjemplo();
  assert.equal(modulos.pedidos.registros.length, 24);
  assert.equal(modulos.clientes.registros.length, 6);
  for (const producto of modulos.productos.registros)
    assert.ok(modulos.pedidos.disponible(producto.id) >= 0, producto.nombre);
  assert.throws(() => iu.InformesIU.importarEjemplo(modulos, leer("ejemplo")), /Ya hay pedidos/);
});

test("el informe de ventas numera las líneas, agrupa por cliente y cuadra subtotales y total", () => {
  const { iu, origen } = conEjemplo();
  const informe = iu.DatosInforme.construir(filtros(iu), origen());
  const confirmados = origen().pedidos.filter((p) => p.estado === "confirmado");
  assert.equal(informe.registros, confirmados.length);
  assert.equal(informe.grupos.length, 6);
  const numeros = informe.grupos.flatMap((g) => g.filas.map((f) => f.n));
  assert.deepEqual(plano(numeros), Array.from({ length: confirmados.length }, (_, i) => i + 1));
  const sumaSubtotales = informe.grupos.reduce((s, g) => s + centimos(g.subtotal.importe), 0);
  assert.equal(sumaSubtotales, centimos(informe.total.importe));
  assert.equal(centimos(informe.total.importe), confirmados.reduce((s, p) => s + centimos(p.total), 0));
  for (const grupo of informe.grupos) {
    assert.ok(grupo.filas.every((f) => f.cliente === grupo.etiqueta));
    assert.equal(grupo.subtotal.unidades, grupo.filas.reduce((s, f) => s + f.unidades, 0));
  }
  // El gráfico usa los mismos subtotales del informe.
  assert.deepEqual(plano(informe.grafica.valores), plano(informe.grupos.map((g) => g.subtotal.importe)));
  // El subinforme por producto suma el mismo importe total.
  assert.equal(informe.anexo.filas.reduce((s, f) => s + centimos(f.importe), 0), centimos(informe.total.importe));
  assert.equal(informe.recuentoTotal, `${confirmados.length} pedidos`);
});

test("los filtros de fechas, estado y cliente deciden qué pedidos aparecen", () => {
  const { iu, origen } = conEjemplo();
  const informe = iu.DatosInforme.construir(
    filtros(iu, { desde: "2026-09-01", hasta: "2026-10-31", estado: "", agrupar: "estado" }),
    origen(),
  );
  const filas = informe.grupos.flatMap((g) => g.filas);
  assert.equal(filas.length, 8);
  assert.ok(filas.every((f) => f.fecha >= "2026-09-01" && f.fecha <= "2026-10-31"));
  assert.deepEqual(plano(informe.grupos.map((g) => g.etiqueta)), ["Confirmado", "Pendiente", "Cancelado"]);

  const laura = iu.DatosInforme.construir(filtros(iu, { cliente: "1", estado: "", agrupar: "mes" }), origen());
  assert.ok(laura.grupos.every((g) => g.filas.every((f) => f.cliente === "Laura Martínez García")));
  assert.deepEqual(plano(laura.grupos.map((g) => g.clave)), ["2026-07", "2026-08", "2026-10", "2026-11", "2026-12"]);
  assert.equal(laura.grupos[0].etiqueta, "Julio de 2026");
  assert.equal(laura.filtros[2][1], "Laura Martínez García");

  const vacio = iu.DatosInforme.construir(filtros(iu, { desde: "2025-01-01", hasta: "2025-12-31" }), origen());
  assert.equal(vacio.registros, 0);
  assert.equal(vacio.grupos.length, 0);
});

test("valida el rango de fechas antes de consultar", () => {
  const { iu } = entorno();
  assert.equal(iu.DatosInforme.validar(filtros(iu, { desde: "2026-01-01", hasta: "2026-12-31" })), null);
  assert.deepEqual(plano(iu.DatosInforme.validar(filtros(iu, { desde: "2026-12-31", hasta: "2026-01-01" }))), {
    campo: "desde",
    mensaje: "La fecha inicial no puede ser posterior a la fecha final.",
  });
  assert.equal(iu.DatosInforme.validar(filtros(iu, { hasta: "31/12/2026" })).campo, "hasta");
});

test("el informe de inventario agrupa por categoría, descuenta reservas y lista el stock bajo", () => {
  const { iu, origen, modulos } = conEjemplo();
  const informe = iu.DatosInforme.construir(filtros(iu, { tipo: "inventario" }), origen());
  assert.equal(informe.registros, 5);
  assert.deepEqual(plano(informe.grupos.map((g) => g.etiqueta)), ["Almacenamiento", "Informática", "Periféricos", "Telefonía"]);
  const portatil = informe.grupos[1].filas.find((f) => f.id === 1);
  assert.equal(portatil.reservado, modulos.pedidos.reservado(1));
  assert.equal(portatil.disponible, 12 - portatil.reservado);
  assert.equal(portatil.valor, Math.round(portatil.disponible * 74999) / 100);
  assert.equal(
    informe.grupos.reduce((s, g) => s + centimos(g.subtotal.valor), 0),
    centimos(informe.total.valor),
  );
  assert.ok(informe.anexo.filas.every((f) => f.disponible <= 5));
  assert.ok(informe.anexo.filas.some((f) => f.producto === "Smartphone Nova X"));

  const disponibles = iu.DatosInforme.construir(filtros(iu, { tipo: "inventario", soloDisponibles: true }), origen());
  assert.equal(disponibles.registros, 4);
  const categoria = iu.DatosInforme.construir(filtros(iu, { tipo: "inventario", categoria: "Oficina" }), origen());
  assert.equal(categoria.registros, 0);
});

test("el informe se traduce al inglés sin cambiar los datos", () => {
  const { iu, origen } = conEjemplo();
  const es = iu.DatosInforme.construir(filtros(iu, { estado: "", agrupar: "estado" }), origen());
  const en = iu.DatosInforme.construir(filtros(iu, { estado: "", agrupar: "estado", idioma: "en" }), origen());
  assert.equal(en.titulo, "Sales report");
  assert.deepEqual(plano(en.columnas.map((c) => c.etiqueta)), ["No.", "Order", "Date", "Customer", "Status", "Units", "Amount"]);
  assert.deepEqual(plano(en.grupos.map((g) => g.etiqueta)), ["Confirmed", "Pending", "Cancelled"]);
  assert.equal(en.total.importe, es.total.importe);
  assert.match(en.resumen[2][1], /^€/);
  assert.match(es.resumen[2][1], /€$/);
});

test("la plantilla PDF tiene cabecera, columnas repetidas, detalle, subtotales y pie con fecha y página", () => {
  const { iu, origen } = conEjemplo();
  const informe = iu.DatosInforme.construir(filtros(iu), origen());
  const fecha = new Date(2026, 11, 15, 10, 30);
  const def = iu.PlantillaPDF.definicion(informe, { imagen: "data:image/png;base64,AAAA", logo: "<svg/>", fecha });
  assert.equal(def.pageOrientation, "portrait");
  assert.equal(def.info.title, "Informe de ventas");
  const cabecera = def.header(1, 3);
  assert.equal(cabecera.columns[2].text, "Informe de ventas");
  const pie = def.footer(2, 3);
  assert.equal(pie.columns[1].text, "Página 2 de 3");
  assert.match(pie.columns[0].text, /^Generado el 15 de diciembre de 2026/);
  const tabla = def.content.find((bloque) => bloque.table?.headerRows === 1 && bloque.table.widths.length === 7);
  assert.ok(tabla, "falta la tabla de detalle");
  assert.deepEqual(plano(tabla.table.body[0].map((c) => c.text)), ["Nº", "Pedido", "Fecha", "Cliente", "Estado", "Unidades", "Importe"]);
  // Cada fila ocupa todas las columnas (contando las celdas combinadas).
  for (const fila of tabla.table.body) assert.equal(fila.length, 7);
  const { filas } = iu.DatosInforme.filasPlanas(informe);
  assert.equal(tabla.table.body.length, filas.length + 1);
  assert.equal(filas.filter((f) => f.tipo === "subtotal").length, informe.grupos.length);
  assert.match(tabla.table.body.at(-1)[0].text, /^Total general \(\d+ pedidos\)$/);
  assert.ok(def.content.some((bloque) => bloque.image === "data:image/png;base64,AAAA"));

  const inventario = iu.DatosInforme.construir(filtros(iu, { tipo: "inventario", idioma: "en" }), origen());
  const defInventario = iu.PlantillaPDF.definicion(inventario, { fecha });
  assert.equal(defInventario.pageOrientation, "landscape");
  assert.equal(defInventario.footer(1, 1).columns[1].text, "Page 1 of 1");
});

test("exporta CSV con grupos, subtotales y total, protegiendo fórmulas", () => {
  const { iu, origen, modulos } = conEjemplo();
  modulos.clientes.guardarRegistro({ ...modulos.clientes.registros[0], nombre: "=HYPERLINK(1)" }, 1);
  modulos.pedidos.guardarRegistro({ cliente_id: 1, fecha: "2026-12-14", estado: "confirmado", notas: "", lineas: [{ producto_id: 3, cantidad: 1 }] });
  const informe = iu.DatosInforme.construir(filtros(iu), origen());
  const csv = iu.ExportarInforme.csv(informe);
  const lineas = csv.split("\r\n");
  assert.ok(csv.startsWith('﻿"Cliente";"Nº";"Pedido"'));
  assert.ok(lineas.some((l) => l.includes('"Subtotal · ')));
  assert.match(lineas.at(-1), /^"";"Total general \(\d+ pedidos\)"/);
  assert.ok(csv.includes(`"'=HYPERLINK(1) Martínez García"`));
  assert.ok(!/;"=/.test(csv));
  assert.match(lineas[1], /"\d+,\d{1,2}"$|"\d+"$/);
});

test("exporta a Excel con hojas de informe, gráfico y subinforme", () => {
  const { iu, origen } = conEjemplo();
  const informe = iu.DatosInforme.construir(filtros(iu), origen());
  const libro = iu.ExportarInforme.libro(informe, XLSX);
  assert.deepEqual(plano(libro.SheetNames), ["Informe", "Gráfico", "Subinforme"]);
  const leido = XLSX.read(XLSX.write(libro, { type: "buffer", bookType: "xlsx" }));
  const filas = XLSX.utils.sheet_to_json(leido.Sheets.Informe, { header: 1 });
  assert.equal(filas[0][0], "Informe de ventas");
  const total = filas.find((f) => String(f[0]).startsWith("Total general"));
  assert.equal(total[6], informe.total.importe);
  const grafica = XLSX.utils.sheet_to_json(leido.Sheets["Gráfico"], { header: 1 });
  assert.equal(grafica.length, informe.grupos.length + 2);
});

test("exporta HTML autónomo con el gráfico y numeración de páginas al imprimir", () => {
  const { iu, origen } = conEjemplo();
  const informe = iu.DatosInforme.construir(filtros(iu, { idioma: "en" }), origen());
  const html = iu.ExportarInforme.html(informe, { imagen: "data:image/png;base64,AAAA" });
  assert.ok(html.startsWith("<!doctype html>"));
  assert.ok(html.includes('<html lang="en">'));
  assert.ok(html.includes('counter(page) " of " counter(pages)'));
  assert.ok(html.includes('<img src="data:image/png;base64,AAAA" alt="Amount by customer:'));
  assert.ok(html.includes("Grand total"));
  assert.equal((html.match(/class="subtotal"/g) ?? []).length, informe.grupos.length);
});
