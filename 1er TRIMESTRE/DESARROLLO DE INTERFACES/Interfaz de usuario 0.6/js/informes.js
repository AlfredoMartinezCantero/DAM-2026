/*
 * Alfredo · Informes (UD5)
 * Genera informes a partir de los registros de la aplicación:
 *   - DatosInforme: consulta, filtra, agrupa y calcula (sin DOM, se prueba con Node).
 *   - PlantillaPDF: definición del documento para pdfmake (cabecera, columnas, detalle y pie).
 *   - GraficaInforme: gráfico de Chart.js generado con los mismos datos e insertado como imagen.
 *   - Exportar: CSV, Excel (SheetJS) y HTML a partir del mismo informe.
 *   - InformesIU: vista que lanza, muestra, imprime y exporta el informe.
 * Las librerías (pdfmake, Chart.js y SheetJS) se sirven en local desde lib/.
 */
(() => {
  "use strict";
  const iu = window.Alfredo.iu;
  const esc = (valor) =>
    String(valor ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");

  /* ---------- Textos del informe (es / en) ---------- */
  const TEXTOS = {
    es: {
      locale: "es-ES",
      marca: "Alfredo · Espacio de gestión",
      titulo: { ventas: "Informe de ventas", inventario: "Informe de inventario" },
      descripcion: {
        ventas: "Pedidos agrupados por {grupo}",
        inventario: "Existencias y valor disponible por categoría",
      },
      grupos: { cliente: "cliente", estado: "estado", mes: "mes", categoria: "categoría" },
      estados: { pendiente: "Pendiente", confirmado: "Confirmado", cancelado: "Cancelado" },
      col: {
        n: "Nº", pedido: "Pedido", fecha: "Fecha", cliente: "Cliente", estado: "Estado",
        unidades: "Unidades", importe: "Importe", producto: "Producto", fabricante: "Fabricante",
        precio: "Precio", stock: "Stock", reservado: "Reservado", disponible: "Disponible",
        valor: "Valor disponible", pedidos: "Pedidos", porcentaje: "% del total", categoria: "Categoría",
      },
      filtros: {
        titulo: "Filtros aplicados", periodo: "Periodo", estado: "Estado", cliente: "Cliente",
        agrupar: "Agrupado por", categoria: "Categoría", disponibles: "Solo disponibles para la venta",
        todos: "Todos", todas: "Todas", si: "Sí", no: "No",
        desdeInicio: "el primer registro", hastaFin: "el último registro", rango: "Desde {a} hasta {b}",
        todoPeriodo: "Todo el periodo",
      },
      resumen: {
        pedidos: "Pedidos", unidades: "Unidades", importe: "Importe total", ticket: "Ticket medio",
        productos: "Productos", stock: "Unidades en stock", disponible: "Unidades disponibles",
        valor: "Valor disponible",
      },
      grafica: { ventas: "Importe por {grupo}", inventario: "Valor disponible por categoría" },
      detalle: "Detalle de registros",
      subtotal: "Subtotal · {grupo}",
      recuento: { pedidos: ["{n} pedido", "{n} pedidos"], productos: ["{n} producto", "{n} productos"] },
      total: "Total general",
      anexo: {
        ventas: "Subinforme · Resumen por producto",
        inventario: "Subinforme · Productos con stock bajo (≤ {umbral} uds.)",
        vacio: "No hay productos con stock bajo con estos filtros.",
      },
      pie: { generado: "Generado el {fecha}", pagina: "Página {x} de {y}" },
      nota: {
        ventas: "Importes en euros calculados a partir de los pedidos guardados. No incluyen impuestos ni descuentos.",
        inventario: "El valor disponible multiplica las unidades disponibles (stock total menos las reservas de pedidos confirmados) por el precio actual.",
      },
      sinGrupo: "Sin empresa",
    },
    en: {
      locale: "en-GB",
      marca: "Alfredo · Management workspace",
      titulo: { ventas: "Sales report", inventario: "Inventory report" },
      descripcion: {
        ventas: "Orders grouped by {grupo}",
        inventario: "Stock and available value by category",
      },
      grupos: { cliente: "customer", estado: "status", mes: "month", categoria: "category" },
      estados: { pendiente: "Pending", confirmado: "Confirmed", cancelado: "Cancelled" },
      col: {
        n: "No.", pedido: "Order", fecha: "Date", cliente: "Customer", estado: "Status",
        unidades: "Units", importe: "Amount", producto: "Product", fabricante: "Manufacturer",
        precio: "Price", stock: "Stock", reservado: "Reserved", disponible: "Available",
        valor: "Available value", pedidos: "Orders", porcentaje: "% of total", categoria: "Category",
      },
      filtros: {
        titulo: "Applied filters", periodo: "Period", estado: "Status", cliente: "Customer",
        agrupar: "Grouped by", categoria: "Category", disponibles: "Only products for sale",
        todos: "All", todas: "All", si: "Yes", no: "No",
        desdeInicio: "the first record", hastaFin: "the last record", rango: "From {a} to {b}",
        todoPeriodo: "Whole period",
      },
      resumen: {
        pedidos: "Orders", unidades: "Units", importe: "Total amount", ticket: "Average order",
        productos: "Products", stock: "Units in stock", disponible: "Available units",
        valor: "Available value",
      },
      grafica: { ventas: "Amount by {grupo}", inventario: "Available value by category" },
      detalle: "Record detail",
      subtotal: "Subtotal · {grupo}",
      recuento: { pedidos: ["{n} order", "{n} orders"], productos: ["{n} product", "{n} products"] },
      total: "Grand total",
      anexo: {
        ventas: "Subreport · Summary by product",
        inventario: "Subreport · Low-stock products (≤ {umbral} units)",
        vacio: "There are no low-stock products for these filters.",
      },
      pie: { generado: "Generated on {fecha}", pagina: "Page {x} of {y}" },
      nota: {
        ventas: "Amounts in euros calculated from the saved orders. Taxes and discounts are not included.",
        inventario: "Available value multiplies the available units (total stock minus reservations from confirmed orders) by the current price.",
      },
      sinGrupo: "No company",
    },
  };

  const plantilla = (texto, datos = {}) =>
    texto.replace(/\{(\w+)\}/g, (_, clave) => String(datos[clave] ?? ""));

  /**
   * Formato de números, fechas y textos según el idioma del informe.
   * Disponible como `Alfredo.iu.FormatoInforme`.
   * @memberof Alfredo.iu
   */
  class Formato {
    constructor(idioma = "es") {
      this.idioma = TEXTOS[idioma] ? idioma : "es";
      this.t = TEXTOS[this.idioma];
      this.locale = this.t.locale;
    }

    moneda(valor) {
      return new Intl.NumberFormat(this.locale, { style: "currency", currency: "EUR" }).format(valor);
    }

    entero(valor) {
      return new Intl.NumberFormat(this.locale).format(valor);
    }

    porcentaje(valor) {
      return new Intl.NumberFormat(this.locale, { style: "percent", maximumFractionDigits: 1 }).format(valor);
    }

    fecha(iso) {
      return new Date(`${iso}T12:00:00`).toLocaleDateString(this.locale, {
        day: "2-digit", month: "2-digit", year: "numeric",
      });
    }

    fechaHora(fecha) {
      return fecha.toLocaleString(this.locale, { dateStyle: "long", timeStyle: "short" });
    }

    mes(clave) {
      const [anio, mes] = clave.split("-").map(Number);
      const texto = new Date(anio, mes - 1, 1).toLocaleDateString(this.locale, { month: "long", year: "numeric" });
      return texto.charAt(0).toUpperCase() + texto.slice(1);
    }

    recuento(tipo, n) {
      return plantilla(this.t.recuento[tipo][n === 1 ? 0 : 1], { n: this.entero(n) });
    }

    /** Valor de celda ya formateado para mostrar o imprimir. */
    valor(tipo, valor) {
      if (valor === undefined || valor === null || valor === "") return "";
      if (tipo === "moneda") return this.moneda(valor);
      if (tipo === "entero" || tipo === "n") return this.entero(valor);
      if (tipo === "porcentaje") return this.porcentaje(valor);
      if (tipo === "fecha") return this.fecha(valor);
      return String(valor);
    }
  }

  // Suma exacta: las cantidades en euros se acumulan en céntimos.
  const sumar = (filas, clave, tipo) =>
    tipo === "moneda"
      ? filas.reduce((s, f) => s + Math.round((f[clave] ?? 0) * 100), 0) / 100
      : filas.reduce((s, f) => s + (f[clave] ?? 0), 0);

  /* ---------- Datos del informe ---------- */
  /**
   * Construye los informes a partir de los registros: filtros, grupos, numeración, subtotales y totales.
   * No usa el DOM.
   * @memberof Alfredo.iu
   */
  class DatosInforme {
    static filtrosPorDefecto() {
      return {
        tipo: "ventas",
        desde: "",
        hasta: "",
        estado: "confirmado",
        cliente: "",
        agrupar: "cliente",
        categoria: "",
        soloDisponibles: false,
        idioma: "es",
      };
    }

    /** Comprueba los parámetros antes de consultar. Devuelve { campo, mensaje } o null. */
    static validar(filtros) {
      const fecha = /^\d{4}-\d{2}-\d{2}$/;
      if (filtros.desde && !fecha.test(filtros.desde)) return { campo: "desde", mensaje: "Revisa la fecha inicial." };
      if (filtros.hasta && !fecha.test(filtros.hasta)) return { campo: "hasta", mensaje: "Revisa la fecha final." };
      if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta)
        return { campo: "desde", mensaje: "La fecha inicial no puede ser posterior a la fecha final." };
      return null;
    }

    static construir(filtros, origen) {
      return filtros.tipo === "inventario"
        ? DatosInforme.inventario(filtros, origen)
        : DatosInforme.ventas(filtros, origen);
    }

    /** Informe de ventas: pedidos filtrados por fechas, estado y cliente; agrupados con subtotales. */
    static ventas(filtros, { pedidos, clientes = [] }) {
      const f = new Formato(filtros.idioma);
      const t = f.t;
      const agrupar = ["cliente", "estado", "mes"].includes(filtros.agrupar) ? filtros.agrupar : "cliente";
      const seleccion = pedidos.filter(
        (p) =>
          (!filtros.desde || p.fecha >= filtros.desde) &&
          (!filtros.hasta || p.fecha <= filtros.hasta) &&
          (!filtros.estado || p.estado === filtros.estado) &&
          (!filtros.cliente || String(p.cliente_id) === String(filtros.cliente)),
      );

      const ordenEstados = ["confirmado", "pendiente", "cancelado"];
      const claveGrupo = (p) =>
        agrupar === "estado" ? p.estado : agrupar === "mes" ? p.fecha.slice(0, 7) : p.cliente;
      const etiquetaGrupo = (clave) =>
        agrupar === "estado" ? t.estados[clave] ?? clave : agrupar === "mes" ? f.mes(clave) : clave;
      const compararGrupos = (a, b) =>
        agrupar === "estado"
          ? ordenEstados.indexOf(a) - ordenEstados.indexOf(b)
          : agrupar === "mes"
            ? a.localeCompare(b)
            : a.localeCompare(b, "es", { sensitivity: "base" });

      const columnas = [
        { clave: "n", etiqueta: t.col.n, tipo: "n", ancho: 24 },
        { clave: "pedido", etiqueta: t.col.pedido, tipo: "texto", ancho: 46 },
        { clave: "fecha", etiqueta: t.col.fecha, tipo: "fecha", ancho: 58 },
        { clave: "cliente", etiqueta: t.col.cliente, tipo: "texto", ancho: "*" },
        { clave: "estado", etiqueta: t.col.estado, tipo: "texto", ancho: 64 },
        { clave: "unidades", etiqueta: t.col.unidades, tipo: "entero", ancho: 48, suma: true },
        { clave: "importe", etiqueta: t.col.importe, tipo: "moneda", ancho: 72, suma: true },
      ];

      const mapa = new Map();
      for (const p of seleccion) {
        const clave = claveGrupo(p);
        if (!mapa.has(clave)) mapa.set(clave, []);
        mapa.get(clave).push(p);
      }
      let n = 0;
      const grupos = [...mapa.keys()].sort(compararGrupos).map((clave) => {
        const filas = mapa
          .get(clave)
          .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id)
          .map((p) => ({
            n: ++n,
            pedido: `#${String(p.id).padStart(3, "0")}`,
            fecha: p.fecha,
            cliente: p.cliente,
            estado: t.estados[p.estado] ?? p.estado,
            unidades: p.lineas.reduce((s, l) => s + l.cantidad, 0),
            importe: p.total,
          }));
        return {
          clave,
          etiqueta: etiquetaGrupo(clave),
          filas,
          recuento: f.recuento("pedidos", filas.length),
          subtotal: { unidades: sumar(filas, "unidades"), importe: sumar(filas, "importe", "moneda") },
        };
      });

      const filas = grupos.flatMap((g) => g.filas);
      const total = { unidades: sumar(filas, "unidades"), importe: sumar(filas, "importe", "moneda") };

      // Subinforme: las líneas de los mismos pedidos resumidas por producto.
      const productos = new Map();
      for (const p of seleccion) {
        for (const l of p.lineas) {
          const actual = productos.get(l.producto_id) ?? { producto: l.nombre, pedidos: 0, unidades: 0, centimos: 0 };
          actual.pedidos += 1;
          actual.unidades += l.cantidad;
          actual.centimos += l.cantidad * l.precio_centimos;
          productos.set(l.producto_id, actual);
        }
      }
      const totalCentimos = Math.round(total.importe * 100);
      const anexoFilas = [...productos.values()]
        .sort((a, b) => b.centimos - a.centimos || a.producto.localeCompare(b.producto))
        .map((p, i) => ({
          n: i + 1,
          producto: p.producto,
          pedidos: p.pedidos,
          unidades: p.unidades,
          importe: p.centimos / 100,
          porcentaje: totalCentimos ? p.centimos / totalCentimos : 0,
        }));

      const cliente = clientes.find((c) => String(c.id) === String(filtros.cliente));
      return {
        tipo: "ventas",
        idioma: f.idioma,
        titulo: t.titulo.ventas,
        descripcion: plantilla(t.descripcion.ventas, { grupo: t.grupos[agrupar] }),
        grupoNombre: t.grupos[agrupar],
        filtros: [
          [t.filtros.periodo, DatosInforme.periodo(filtros, f)],
          [t.filtros.estado, filtros.estado ? t.estados[filtros.estado] : t.filtros.todos],
          [t.filtros.cliente, cliente ? `${cliente.nombre} ${cliente.apellidos ?? ""}`.trim() : t.filtros.todos],
          [t.filtros.agrupar, t.grupos[agrupar].charAt(0).toUpperCase() + t.grupos[agrupar].slice(1)],
        ],
        columnas,
        grupos,
        total,
        recuentoTotal: f.recuento("pedidos", filas.length),
        registros: filas.length,
        resumen: [
          [t.resumen.pedidos, f.entero(filas.length)],
          [t.resumen.unidades, f.entero(total.unidades)],
          [t.resumen.importe, f.moneda(total.importe)],
          [t.resumen.ticket, f.moneda(filas.length ? Math.round((total.importe * 100) / filas.length) / 100 : 0)],
        ],
        grafica: {
          tipo: "bar",
          titulo: plantilla(t.grafica.ventas, { grupo: t.grupos[agrupar] }),
          etiquetas: grupos.map((g) => g.etiqueta),
          valores: grupos.map((g) => g.subtotal.importe),
          formato: "moneda",
        },
        anexo: {
          titulo: t.anexo.ventas,
          columnas: [
            { clave: "n", etiqueta: t.col.n, tipo: "n", ancho: 24 },
            { clave: "producto", etiqueta: t.col.producto, tipo: "texto", ancho: "*" },
            { clave: "pedidos", etiqueta: t.col.pedidos, tipo: "entero", ancho: 50 },
            { clave: "unidades", etiqueta: t.col.unidades, tipo: "entero", ancho: 50 },
            { clave: "importe", etiqueta: t.col.importe, tipo: "moneda", ancho: 78 },
            { clave: "porcentaje", etiqueta: t.col.porcentaje, tipo: "porcentaje", ancho: 60 },
          ],
          filas: anexoFilas,
          vacio: "",
        },
        nota: t.nota.ventas,
      };
    }

    /** Informe de inventario: productos por categoría con stock, reservas y valor disponible. */
    static inventario(filtros, { productos, reservado = () => 0, umbral = 5 }) {
      const f = new Formato(filtros.idioma);
      const t = f.t;
      const seleccion = productos.filter(
        (p) =>
          (!filtros.categoria || p.categoria === filtros.categoria) &&
          (!filtros.soloDisponibles || p.disponible),
      );
      const columnas = [
        { clave: "n", etiqueta: t.col.n, tipo: "n", ancho: 24 },
        { clave: "producto", etiqueta: t.col.producto, tipo: "texto", ancho: "*" },
        { clave: "fabricante", etiqueta: t.col.fabricante, tipo: "texto", ancho: 80 },
        { clave: "precio", etiqueta: t.col.precio, tipo: "moneda", ancho: 62 },
        { clave: "stock", etiqueta: t.col.stock, tipo: "entero", ancho: 46, suma: true },
        { clave: "reservado", etiqueta: t.col.reservado, tipo: "entero", ancho: 54, suma: true },
        { clave: "disponible", etiqueta: t.col.disponible, tipo: "entero", ancho: 56, suma: true },
        { clave: "valor", etiqueta: t.col.valor, tipo: "moneda", ancho: 82, suma: true },
      ];
      const mapa = new Map();
      for (const p of seleccion) {
        if (!mapa.has(p.categoria)) mapa.set(p.categoria, []);
        mapa.get(p.categoria).push(p);
      }
      let n = 0;
      const grupos = [...mapa.keys()]
        .sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }))
        .map((clave) => {
          const filas = mapa
            .get(clave)
            .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
            .map((p) => {
              const reservas = reservado(p.id);
              const disponible = p.stock - reservas;
              return {
                n: ++n,
                id: p.id,
                producto: p.nombre,
                categoria: p.categoria,
                fabricante: p.fabricante ?? "",
                precio: p.precio,
                stock: p.stock,
                reservado: reservas,
                disponible,
                valor: Math.round(disponible * Math.round(p.precio * 100)) / 100,
              };
            });
          const subtotal = {};
          for (const c of columnas.filter((c) => c.suma)) subtotal[c.clave] = sumar(filas, c.clave, c.tipo);
          return { clave, etiqueta: clave, filas, recuento: f.recuento("productos", filas.length), subtotal };
        });
      const filas = grupos.flatMap((g) => g.filas);
      const total = {};
      for (const c of columnas.filter((c) => c.suma)) total[c.clave] = sumar(filas, c.clave, c.tipo);
      const bajo = filas
        .filter((p) => p.disponible <= umbral)
        .sort((a, b) => a.disponible - b.disponible || a.producto.localeCompare(b.producto, "es"))
        .map((p, i) => ({ n: i + 1, producto: p.producto, categoria: p.categoria, stock: p.stock, reservado: p.reservado, disponible: p.disponible }));

      return {
        tipo: "inventario",
        idioma: f.idioma,
        titulo: t.titulo.inventario,
        descripcion: t.descripcion.inventario,
        grupoNombre: t.grupos.categoria,
        filtros: [
          [t.filtros.categoria, filtros.categoria || t.filtros.todas],
          [t.filtros.disponibles, filtros.soloDisponibles ? t.filtros.si : t.filtros.no],
        ],
        columnas,
        grupos,
        total,
        recuentoTotal: f.recuento("productos", filas.length),
        registros: filas.length,
        resumen: [
          [t.resumen.productos, f.entero(filas.length)],
          [t.resumen.stock, f.entero(total.stock ?? 0)],
          [t.resumen.disponible, f.entero(total.disponible ?? 0)],
          [t.resumen.valor, f.moneda(total.valor ?? 0)],
        ],
        grafica: {
          tipo: "doughnut",
          titulo: t.grafica.inventario,
          etiquetas: grupos.map((g) => g.etiqueta),
          valores: grupos.map((g) => g.subtotal.valor),
          formato: "moneda",
        },
        anexo: {
          titulo: plantilla(t.anexo.inventario, { umbral: f.entero(umbral) }),
          columnas: [
            { clave: "n", etiqueta: t.col.n, tipo: "n", ancho: 24 },
            { clave: "producto", etiqueta: t.col.producto, tipo: "texto", ancho: "*" },
            { clave: "categoria", etiqueta: t.col.categoria, tipo: "texto", ancho: 100 },
            { clave: "stock", etiqueta: t.col.stock, tipo: "entero", ancho: 50 },
            { clave: "reservado", etiqueta: t.col.reservado, tipo: "entero", ancho: 56 },
            { clave: "disponible", etiqueta: t.col.disponible, tipo: "entero", ancho: 60 },
          ],
          filas: bajo,
          vacio: t.anexo.vacio,
        },
        nota: t.nota.inventario,
      };
    }

    static periodo(filtros, f) {
      if (!filtros.desde && !filtros.hasta) return f.t.filtros.todoPeriodo;
      return plantilla(f.t.filtros.rango, {
        a: filtros.desde ? f.fecha(filtros.desde) : f.t.filtros.desdeInicio,
        b: filtros.hasta ? f.fecha(filtros.hasta) : f.t.filtros.hastaFin,
      });
    }

    /** Filas planas para tablas, CSV y Excel: cabecera, grupos, detalle, subtotales y total. */
    static filasPlanas(informe) {
      const f = new Formato(informe.idioma);
      const inicioSuma = informe.columnas.findIndex((c) => c.suma);
      const filas = [];
      for (const grupo of informe.grupos) {
        filas.push({ tipo: "grupo", texto: `${grupo.etiqueta} · ${grupo.recuento}` });
        for (const fila of grupo.filas)
          filas.push({ tipo: "detalle", grupo: grupo.etiqueta, valores: informe.columnas.map((c) => fila[c.clave]) });
        filas.push({
          tipo: "subtotal",
          grupo: grupo.etiqueta,
          texto: `${plantilla(f.t.subtotal, { grupo: grupo.etiqueta })} (${grupo.recuento})`,
          valores: informe.columnas.map((c, i) => (i >= inicioSuma && c.suma ? grupo.subtotal[c.clave] : null)),
        });
      }
      filas.push({
        tipo: "total",
        texto: `${f.t.total} (${informe.recuentoTotal})`,
        valores: informe.columnas.map((c, i) => (i >= inicioSuma && c.suma ? informe.total[c.clave] : null)),
      });
      return { filas, inicioSuma };
    }
  }

  /* ---------- Gráfico (Chart.js) ---------- */
  const PALETA = ["#6842a6", "#bc8a3e", "#211331", "#9b7fd1", "#2f7d6d", "#b7bec9", "#aa3545"];

  /**
   * Gráfico del informe con Chart.js, convertido en imagen PNG.
   * @memberof Alfredo.iu
   */
  class GraficaInforme {
    /** Dibuja el gráfico en un lienzo fuera de pantalla y devuelve una imagen PNG (data URL). */
    static async imagen(grafica, idioma) {
      if (typeof window.Chart !== "function") throw new Error("No se ha cargado Chart.js (lib/chart.umd.min.js).");
      const f = new Formato(idioma);
      const lienzo = document.createElement("canvas");
      lienzo.width = 900;
      lienzo.height = 380;
      lienzo.style.cssText = "position:fixed;left:-10000px;top:0;width:900px;height:380px";
      lienzo.setAttribute("aria-hidden", "true");
      document.body.appendChild(lienzo);
      const fondoBlanco = {
        id: "fondoBlanco",
        beforeDraw(chart) {
          const ctx = chart.ctx;
          ctx.save();
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, chart.width, chart.height);
          ctx.restore();
        },
      };
      const barras = grafica.tipo === "bar";
      // Las barras muestran su importe encima; los sectores lo llevan en la leyenda.
      const valoresBarras = {
        id: "valoresBarras",
        afterDatasetsDraw(chart) {
          if (!barras) return;
          const ctx = chart.ctx;
          ctx.save();
          ctx.font = "600 12px Segoe UI, Arial, sans-serif";
          ctx.fillStyle = "#211331";
          ctx.textAlign = "center";
          chart.getDatasetMeta(0).data.forEach((barra, i) => ctx.fillText(f.moneda(grafica.valores[i]), barra.x, barra.y - 6));
          ctx.restore();
        },
      };
      window.Chart.defaults.font.family = "Segoe UI, Arial, sans-serif";
      const grafico = new window.Chart(lienzo.getContext("2d"), {
        type: grafica.tipo,
        data: {
          labels: barras ? grafica.etiquetas : grafica.etiquetas.map((e, i) => `${e} · ${f.moneda(grafica.valores[i])}`),
          datasets: [
            {
              label: grafica.titulo,
              data: grafica.valores,
              backgroundColor: barras ? "#6842a6" : grafica.valores.map((_, i) => PALETA[i % PALETA.length]),
              borderColor: barras ? "#492778" : "#ffffff",
              borderWidth: barras ? 0 : 2,
              borderRadius: barras ? 4 : 0,
              maxBarThickness: 56,
            },
          ],
        },
        options: {
          responsive: false,
          animation: false,
          devicePixelRatio: 2,
          layout: { padding: { top: 24, right: 12, bottom: 8, left: 8 } },
          plugins: {
            legend: { display: !barras, position: "right", labels: { color: "#252932", font: { size: 13 } } },
            title: { display: false },
            tooltip: { enabled: false },
          },
          scales: barras
            ? {
                x: { ticks: { color: "#626975", font: { size: 12 } }, grid: { display: false } },
                y: {
                  beginAtZero: true,
                  ticks: { color: "#626975", font: { size: 12 }, callback: (v) => f.moneda(v) },
                  grid: { color: "#e4e6eb" },
                },
              }
            : {},
        },
        plugins: [fondoBlanco, valoresBarras],
      });
      try {
        return lienzo.toDataURL("image/png");
      } finally {
        grafico.destroy();
        lienzo.remove();
      }
    }

    /** Texto alternativo con los valores del gráfico. */
    static descripcion(grafica, idioma) {
      const f = new Formato(idioma);
      return `${grafica.titulo}: ${grafica.etiquetas.map((e, i) => `${e} ${f.moneda(grafica.valores[i])}`).join("; ")}.`;
    }
  }

  /* ---------- Documento PDF (pdfmake) ---------- */
  /**
   * Definición del documento pdfmake: cabecera, encabezado de columnas, detalle, subinforme y pie.
   * @memberof Alfredo.iu
   */
  class PlantillaPDF {
    static definicion(informe, { imagen = null, logo = null, fecha = new Date() } = {}) {
      const f = new Formato(informe.idioma);
      const t = f.t;
      const horizontal = informe.columnas.length > 7;
      const anchoUtil = horizontal ? 762 : 515;
      const alinear = (c) => (["entero", "moneda", "n", "porcentaje"].includes(c.tipo) ? "right" : "left");
      const { filas, inicioSuma } = DatosInforme.filasPlanas(informe);
      const vacias = (n) => Array.from({ length: n }, () => ({}));

      const cuerpo = [
        informe.columnas.map((c) => ({ text: c.etiqueta, style: "cabeceraTabla", alignment: alinear(c) })),
      ];
      for (const fila of filas) {
        if (fila.tipo === "grupo") {
          cuerpo.push([{ text: fila.texto, colSpan: informe.columnas.length, style: "grupo" }, ...vacias(informe.columnas.length - 1)]);
        } else if (fila.tipo === "detalle") {
          cuerpo.push(
            informe.columnas.map((c, i) => ({
              text: f.valor(c.tipo, fila.valores[i]),
              alignment: alinear(c),
              color: c.tipo === "n" ? "#626975" : undefined,
            })),
          );
        } else {
          const estilo = fila.tipo === "total" ? "total" : "subtotal";
          cuerpo.push([
            { text: fila.texto, colSpan: inicioSuma, style: estilo },
            ...vacias(inicioSuma - 1),
            ...informe.columnas.slice(inicioSuma).map((c, i) => ({
              text: f.valor(c.tipo, fila.valores[inicioSuma + i]),
              alignment: alinear(c),
              style: estilo,
            })),
          ]);
        }
      }

      const filasEstilo = filas.map((fila) => fila.tipo);
      const disenoTabla = {
        hLineWidth: (i, nodo) => (i === 0 || i === nodo.table.body.length ? 0 : i === 1 ? 1 : 0.4),
        vLineWidth: () => 0,
        hLineColor: () => "#e4e6eb",
        fillColor: (fila) => {
          if (fila === 0) return "#211331";
          const tipo = filasEstilo[fila - 1];
          if (tipo === "grupo") return "#f0eaf8";
          if (tipo === "subtotal") return "#f6f7f9";
          if (tipo === "total") return "#e4dbf2";
          return null;
        },
        paddingTop: () => 4,
        paddingBottom: () => 4,
        paddingLeft: () => 5,
        paddingRight: () => 5,
      };

      const tablaAnexo = informe.anexo.filas.length
        ? {
            table: {
              headerRows: 1,
              dontBreakRows: true,
              widths: informe.anexo.columnas.map((c) => c.ancho),
              body: [
                informe.anexo.columnas.map((c) => ({ text: c.etiqueta, style: "cabeceraTabla", alignment: alinear(c) })),
                ...informe.anexo.filas.map((fila) =>
                  informe.anexo.columnas.map((c) => ({ text: f.valor(c.tipo, fila[c.clave]), alignment: alinear(c) })),
                ),
              ],
            },
            layout: {
              ...disenoTabla,
              fillColor: (fila) => (fila === 0 ? "#211331" : fila % 2 === 0 ? "#f6f7f9" : null),
            },
          }
        : { text: informe.anexo.vacio, style: "nota" };

      const resumen = {
        columns: informe.resumen.map(([etiqueta, valor]) => ({
          stack: [
            { text: etiqueta.toUpperCase(), style: "kpiEtiqueta" },
            { text: valor, style: "kpiValor" },
          ],
        })),
        columnGap: 12,
        margin: [0, 4, 0, 14],
      };

      return {
        pageSize: "A4",
        pageOrientation: horizontal ? "landscape" : "portrait",
        pageMargins: [40, 64, 40, 50],
        info: {
          title: informe.titulo,
          author: "Alfredo",
          subject: informe.descripcion,
          creator: "Alfredo · pdfmake",
        },
        header: () => ({
          margin: [40, 22, 40, 0],
          columns: [
            logo ? { svg: logo, width: 20, height: 20 } : { text: "", width: 20 },
            { text: t.marca, style: "marca", margin: [8, 4, 0, 0] },
            { text: informe.titulo, style: "marcaDerecha", margin: [0, 4, 0, 0] },
          ],
        }),
        footer: (pagina, paginas) => ({
          margin: [40, 16, 40, 0],
          columns: [
            { text: plantilla(t.pie.generado, { fecha: f.fechaHora(fecha) }), style: "pie" },
            { text: plantilla(t.pie.pagina, { x: pagina, y: paginas }), style: "pie", alignment: "right" },
          ],
        }),
        content: [
          { text: informe.titulo, style: "titulo" },
          { text: informe.descripcion, style: "subtitulo" },
          {
            table: {
              widths: [110, "*"],
              body: informe.filtros.map(([clave, valor]) => [
                { text: clave, style: "filtroClave" },
                { text: valor, style: "filtroValor" },
              ]),
            },
            layout: "noBorders",
            margin: [0, 0, 0, 12],
          },
          resumen,
          { text: informe.grafica.titulo, style: "seccion" },
          imagen
            ? { image: imagen, fit: [anchoUtil, horizontal ? 190 : 215], alignment: "center", margin: [0, 0, 0, 14] }
            : { text: GraficaInforme.descripcion(informe.grafica, informe.idioma), style: "nota" },
          { text: t.detalle, style: "seccion" },
          {
            table: {
              headerRows: 1,
              dontBreakRows: true,
              widths: informe.columnas.map((c) => c.ancho),
              body: cuerpo,
            },
            layout: disenoTabla,
          },
          { text: informe.anexo.titulo, style: "seccion", margin: [0, 18, 0, 6] },
          tablaAnexo,
          { text: informe.nota, style: "nota", margin: [0, 14, 0, 0] },
        ],
        defaultStyle: { font: "Roboto", fontSize: 8.5, color: "#252932", lineHeight: 1.15 },
        styles: {
          marca: { fontSize: 8, bold: true, color: "#211331" },
          marcaDerecha: { fontSize: 8, color: "#626975", alignment: "right" },
          titulo: { fontSize: 20, bold: true, color: "#211331", margin: [0, 0, 0, 2] },
          subtitulo: { fontSize: 10, color: "#626975", margin: [0, 0, 0, 12] },
          filtroClave: { fontSize: 8, bold: true, color: "#626975" },
          filtroValor: { fontSize: 8 },
          kpiEtiqueta: { fontSize: 7, color: "#626975", bold: true },
          kpiValor: { fontSize: 14, bold: true, color: "#6842a6", margin: [0, 2, 0, 0] },
          seccion: { fontSize: 11, bold: true, color: "#211331", margin: [0, 6, 0, 6] },
          cabeceraTabla: { bold: true, color: "#ffffff", fontSize: 8 },
          grupo: { bold: true, color: "#211331" },
          subtotal: { bold: true, color: "#4b3b63" },
          total: { bold: true, color: "#211331", fontSize: 9 },
          nota: { fontSize: 8, italics: true, color: "#626975" },
          pie: { fontSize: 7.5, color: "#626975" },
        },
      };
    }
  }

  /* ---------- Exportaciones ---------- */
  /**
   * Exportación del informe a CSV, Excel (SheetJS) y HTML.
   * Disponible como `Alfredo.iu.ExportarInforme`.
   * @memberof Alfredo.iu
   */
  class Exportar {
    static nombre(informe, extension, fecha = new Date()) {
      const dia = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;
      return `alfredo-informe-${informe.tipo}-${informe.idioma}-${dia}.${extension}`;
    }

    /** CSV con grupo, detalle, subtotales y total. Números sin separador de miles. */
    static csv(informe) {
      const f = new Formato(informe.idioma);
      const separador = informe.idioma === "es" ? ";" : ",";
      const numero = new Intl.NumberFormat(f.locale, { useGrouping: false, maximumFractionDigits: 4 });
      const celda = (valor) => {
        let texto = typeof valor === "number" ? numero.format(valor) : String(valor ?? "");
        if (/^[\s]*[=+@-]/.test(texto) && typeof valor !== "number") texto = `'${texto}`;
        return `"${texto.replaceAll('"', '""')}"`;
      };
      const { filas } = DatosInforme.filasPlanas(informe);
      const grupo = informe.grupoNombre.charAt(0).toUpperCase() + informe.grupoNombre.slice(1);
      const lineas = [[grupo, ...informe.columnas.map((c) => c.etiqueta)]];
      for (const fila of filas) {
        if (fila.tipo === "detalle") lineas.push([fila.grupo, ...fila.valores]);
        else if (fila.tipo !== "grupo")
          lineas.push([fila.grupo ?? "", ...fila.valores.map((v, i) => (i === 0 ? fila.texto : v))]);
      }
      return "﻿" + lineas.map((l) => l.map(celda).join(separador)).join("\r\n");
    }

    /** Libro de Excel con el informe, los datos del gráfico y el subinforme. */
    static libro(informe, XLSX = window.XLSX) {
      if (!XLSX) throw new Error("No se ha cargado SheetJS (lib/xlsx.full.min.js).");
      const f = new Formato(informe.idioma);
      const formatos = { moneda: '#,##0.00 "€"', entero: "#,##0", n: "0", porcentaje: "0.0%" };
      const { filas } = DatosInforme.filasPlanas(informe);
      const aoa = [
        [informe.titulo],
        [informe.descripcion],
        ...informe.filtros,
        [],
        informe.columnas.map((c) => c.etiqueta),
      ];
      const inicioTabla = aoa.length;
      for (const fila of filas) {
        if (fila.tipo === "grupo") aoa.push([fila.texto]);
        else if (fila.tipo === "detalle")
          aoa.push(fila.valores.map((v, i) => (informe.columnas[i].tipo === "fecha" ? f.fecha(v) : v)));
        else aoa.push(fila.valores.map((v, i) => (i === 0 ? fila.texto : v)));
      }
      aoa.push([], [informe.nota]);
      const hoja = XLSX.utils.aoa_to_sheet(aoa);
      const aplicarFormato = (hoja, columnas, desde, hasta) => {
        for (let r = desde; r < hasta; r++) {
          columnas.forEach((c, i) => {
            const celda = hoja[XLSX.utils.encode_cell({ r, c: i })];
            if (celda && celda.t === "n" && formatos[c.tipo]) celda.z = formatos[c.tipo];
          });
        }
      };
      aplicarFormato(hoja, informe.columnas, inicioTabla, inicioTabla + filas.length);
      hoja["!cols"] = informe.columnas.map((c) => ({ wch: c.ancho === "*" ? 32 : Math.max(10, Math.round(c.ancho / 5)) }));
      hoja["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: informe.columnas.length - 1 } }];

      const hojaGrafica = XLSX.utils.aoa_to_sheet([
        [informe.grafica.titulo],
        [
          informe.grupoNombre.charAt(0).toUpperCase() + informe.grupoNombre.slice(1),
          informe.tipo === "inventario" ? f.t.col.valor : f.t.col.importe,
        ],
        ...informe.grafica.etiquetas.map((e, i) => [e, informe.grafica.valores[i]]),
      ]);
      aplicarFormato(hojaGrafica, [{ tipo: "texto" }, { tipo: "moneda" }], 2, 2 + informe.grafica.etiquetas.length);
      hojaGrafica["!cols"] = [{ wch: 32 }, { wch: 16 }];

      const anexo = informe.anexo;
      const hojaAnexo = XLSX.utils.aoa_to_sheet([
        [anexo.titulo],
        anexo.columnas.map((c) => c.etiqueta),
        ...(anexo.filas.length ? anexo.filas.map((fila) => anexo.columnas.map((c) => fila[c.clave])) : [[anexo.vacio]]),
      ]);
      aplicarFormato(hojaAnexo, anexo.columnas, 2, 2 + anexo.filas.length);
      hojaAnexo["!cols"] = anexo.columnas.map((c) => ({ wch: c.ancho === "*" ? 32 : 14 }));

      const libro = XLSX.utils.book_new();
      const nombres = informe.idioma === "en" ? ["Report", "Chart", "Subreport"] : ["Informe", "Gráfico", "Subinforme"];
      XLSX.utils.book_append_sheet(libro, hoja, nombres[0]);
      XLSX.utils.book_append_sheet(libro, hojaGrafica, nombres[1]);
      XLSX.utils.book_append_sheet(libro, hojaAnexo, nombres[2]);
      libro.Props = { Title: informe.titulo, Author: "Alfredo" };
      return libro;
    }

    /** Documento HTML autónomo con el gráfico incrustado. */
    static html(informe, { imagen = null, fecha = new Date() } = {}) {
      const f = new Formato(informe.idioma);
      const t = f.t;
      const derecha = (c) => ["entero", "moneda", "n", "porcentaje"].includes(c.tipo);
      const { filas, inicioSuma } = DatosInforme.filasPlanas(informe);
      const n = informe.columnas.length;
      // Texto seguro dentro de una cadena CSS y número de página mediante contadores de @page.
      const css = (texto) => String(texto).replace(/["\\<>]/g, "");
      const [antes, resto = ""] = t.pie.pagina.split("{x}");
      const [medio, despues = ""] = resto.split("{y}");
      const cuerpo = filas
        .map((fila) => {
          if (fila.tipo === "grupo") return `<tr class="grupo"><th colspan="${n}" scope="colgroup">${esc(fila.texto)}</th></tr>`;
          if (fila.tipo === "detalle")
            return `<tr>${informe.columnas.map((c, i) => `<td${derecha(c) ? ' class="num"' : ""}>${esc(f.valor(c.tipo, fila.valores[i]))}</td>`).join("")}</tr>`;
          return `<tr class="${fila.tipo}"><th scope="row" colspan="${inicioSuma}">${esc(fila.texto)}</th>${informe.columnas
            .slice(inicioSuma)
            .map((c, i) => `<td class="num">${esc(f.valor(c.tipo, fila.valores[inicioSuma + i]))}</td>`)
            .join("")}</tr>`;
        })
        .join("");
      const anexo = informe.anexo.filas.length
        ? `<table><thead><tr>${informe.anexo.columnas.map((c) => `<th scope="col"${derecha(c) ? ' class="num"' : ""}>${esc(c.etiqueta)}</th>`).join("")}</tr></thead><tbody>${informe.anexo.filas
            .map((fila) => `<tr>${informe.anexo.columnas.map((c) => `<td${derecha(c) ? ' class="num"' : ""}>${esc(f.valor(c.tipo, fila[c.clave]))}</td>`).join("")}</tr>`)
            .join("")}</tbody></table>`
        : `<p class="nota">${esc(informe.anexo.vacio)}</p>`;
      return `<!doctype html>
<html lang="${informe.idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(informe.titulo)}</title>
<style>
  @page { size: A4; margin: 18mm 14mm; @bottom-left { content: "${css(plantilla(t.pie.generado, { fecha: f.fechaHora(fecha) }))}"; font: 8pt "Segoe UI", Arial, sans-serif; color: #626975; } @bottom-right { content: "${css(antes)}" counter(page) "${css(medio)}" counter(pages) "${css(despues)}"; font: 8pt "Segoe UI", Arial, sans-serif; color: #626975; } }
  body { font: 13px/1.45 "Segoe UI", Arial, sans-serif; color: #252932; max-width: 960px; margin: 32px auto; padding: 0 24px; }
  header.marca { display: flex; justify-content: space-between; border-bottom: 2px solid #211331; padding-bottom: 8px; color: #211331; font-weight: 600; font-size: 12px; }
  h1 { color: #211331; margin: 20px 0 2px; font-size: 26px; }
  h2 { color: #211331; font-size: 15px; margin: 24px 0 8px; }
  .sub, .nota { color: #626975; }
  .nota { font-style: italic; font-size: 12px; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 2px 16px; font-size: 12px; }
  dt { font-weight: 600; color: #626975; }
  dd { margin: 0; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 18px 0; }
  .kpis div { border: 1px solid #e4e6eb; border-radius: 8px; padding: 10px 12px; }
  .kpis span { display: block; font-size: 11px; color: #626975; text-transform: uppercase; }
  .kpis strong { font-size: 18px; color: #6842a6; }
  img { max-width: 100%; height: auto; display: block; margin: 0 auto; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  thead th { background: #211331; color: #fff; text-align: left; }
  th, td { padding: 5px 7px; border-bottom: 1px solid #e4e6eb; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  tr.grupo th { background: #f0eaf8; color: #211331; text-align: left; }
  tr.subtotal th, tr.subtotal td { background: #f6f7f9; font-weight: 600; text-align: right; }
  tr.subtotal th, tr.total th { text-align: left; }
  tr.total th, tr.total td { background: #e4dbf2; font-weight: 700; }
  footer { margin-top: 28px; border-top: 1px solid #e4e6eb; padding-top: 8px; font-size: 11px; color: #626975; }
  @media print { body { margin: 0; max-width: none; } footer { display: none; } }
</style>
</head>
<body>
<header class="marca"><span>${esc(t.marca)}</span><span>${esc(informe.titulo)}</span></header>
<h1>${esc(informe.titulo)}</h1>
<p class="sub">${esc(informe.descripcion)}</p>
<h2>${esc(t.filtros.titulo)}</h2>
<dl>${informe.filtros.map(([clave, valor]) => `<dt>${esc(clave)}</dt><dd>${esc(valor)}</dd>`).join("")}</dl>
<div class="kpis">${informe.resumen.map(([clave, valor]) => `<div><span>${esc(clave)}</span><strong>${esc(valor)}</strong></div>`).join("")}</div>
<h2>${esc(informe.grafica.titulo)}</h2>
${imagen ? `<img src="${imagen}" alt="${esc(GraficaInforme.descripcion(informe.grafica, informe.idioma))}">` : `<p class="nota">${esc(GraficaInforme.descripcion(informe.grafica, informe.idioma))}</p>`}
<h2>${esc(t.detalle)}</h2>
<table><thead><tr>${informe.columnas.map((c) => `<th scope="col"${derecha(c) ? ' class="num"' : ""}>${esc(c.etiqueta)}</th>`).join("")}</tr></thead><tbody>${cuerpo}</tbody></table>
<h2>${esc(informe.anexo.titulo)}</h2>
${anexo}
<p class="nota">${esc(informe.nota)}</p>
<footer>${esc(plantilla(t.pie.generado, { fecha: f.fechaHora(fecha) }))}</footer>
</body>
</html>`;
    }
  }

  /* ---------- Vista ---------- */
  /**
   * Pantalla Informes: filtros, generación, vista previa, impresión y exportación.
   * @memberof Alfredo.iu
   */
  class InformesIU {
    constructor(app) {
      this.app = app;
      this.app.informe ??= { filtros: DatosInforme.filtrosPorDefecto(), resultado: null };
      this.estado = this.app.informe;
    }

    get pedidos() {
      return this.app.estado.modulos.pedidos;
    }

    origen() {
      const { clientes, productos, pedidos } = this.app.estado.modulos;
      return {
        pedidos: pedidos.registros,
        clientes: clientes.registros,
        productos: productos.registros,
        reservado: (id) => pedidos.reservado(id),
        umbral: this.app.preferencias.umbral,
      };
    }

    static librerias() {
      const faltan = [];
      if (!window.pdfMake?.createPdf) faltan.push("pdfmake");
      if (typeof window.Chart !== "function") faltan.push("Chart.js");
      return faltan;
    }

    render() {
      const icono = iu.icono;
      const { clientes, productos } = this.app.estado.modulos;
      const filtros = this.estado.filtros;
      const categorias = productos.campos.find((c) => c.nombre === "categoria")?.opciones ?? [];
      const opcion = (valor, texto, actual) =>
        `<option value="${esc(valor)}"${String(valor) === String(actual) ? " selected" : ""}>${esc(texto)}</option>`;
      const sinPedidos = !this.pedidos.registros.length;
      // Ayuda de cada filtro (data/ayuda-campos.json): atributos del control y texto bajo él.
      const A = (campo) => iu.AyudaCampos?.atributos("informes", campo) ?? "";
      const N = (campo) => iu.AyudaCampos?.nota("informes", campo) ?? "";
      const escenario = iu.DOM.uno("#escenario");
      escenario.innerHTML =
        `<div class="page-heading"><div><span class="eyebrow">Espacio de gestión</span><h1>Informes</h1><p>Elige un informe y sus filtros. Se genera con tus registros actuales y puedes verlo, imprimirlo y exportarlo.</p></div></div>` +
        (sinPedidos
          ? `<div class="informe-aviso" role="note">${icono("aviso")}<div><strong>Todavía no hay pedidos.</strong><p>El informe de ventas necesita pedidos. Puedes crearlos en Pedidos o cargar un conjunto de ejemplo, que se guarda con las mismas validaciones de stock.</p></div><button type="button" class="ju-btn secondary" id="cargarEjemplo">Cargar pedidos de ejemplo</button></div>`
          : "") +
        `<div class="informes-layout">
          <form class="panel informe-form" id="informeForm" novalidate aria-describedby="informeError">
            <h2>Configura el informe</h2>
            <p class="informe-ayuda">Los filtros deciden qué registros aparecen en el informe.</p>
            <div class="ju-campo"><label class="campo">Informe
              <select name="tipo" id="informeTipo"${A("tipo")}>
                ${opcion("ventas", "Ventas · pedidos agrupados", filtros.tipo)}
                ${opcion("inventario", "Inventario · productos por categoría", filtros.tipo)}
              </select>
            </label>${N("tipo")}</div>
            <fieldset class="informe-grupo" data-para="ventas"${filtros.tipo === "ventas" ? "" : " hidden"}>
              <legend>Filtros de ventas</legend>
              <div class="informe-fechas">
                <div class="ju-campo"><label class="campo">Desde<input type="date" name="desde" value="${esc(filtros.desde)}" min="2000-01-01" max="2099-12-31"${A("desde")}></label>${N("desde")}</div>
                <div class="ju-campo"><label class="campo">Hasta<input type="date" name="hasta" value="${esc(filtros.hasta)}" min="2000-01-01" max="2099-12-31"${A("hasta")}></label>${N("hasta")}</div>
              </div>
              <div class="ju-campo"><label class="campo">Estado
                <select name="estado"${A("estado")}>${opcion("", "Todos los estados", filtros.estado)}${opcion("confirmado", "Confirmados", filtros.estado)}${opcion("pendiente", "Pendientes", filtros.estado)}${opcion("cancelado", "Cancelados", filtros.estado)}</select>
              </label>${N("estado")}</div>
              <label class="campo">Cliente
                <select name="cliente">${opcion("", "Todos los clientes", filtros.cliente)}${clientes.registros
                  .map((c) => opcion(c.id, `${c.nombre} ${c.apellidos ?? ""}`.trim(), filtros.cliente))
                  .join("")}</select>
              </label>
              <div class="ju-campo"><label class="campo">Agrupar por
                <select name="agrupar"${A("agrupar")}>${opcion("cliente", "Cliente", filtros.agrupar)}${opcion("estado", "Estado", filtros.agrupar)}${opcion("mes", "Mes", filtros.agrupar)}</select>
              </label>${N("agrupar")}</div>
            </fieldset>
            <fieldset class="informe-grupo" data-para="inventario"${filtros.tipo === "inventario" ? "" : " hidden"}>
              <legend>Filtros de inventario</legend>
              <div class="ju-campo"><label class="campo">Categoría
                <select name="categoria"${A("categoria")}>${opcion("", "Todas las categorías", filtros.categoria)}${categorias.map((c) => opcion(c, c, filtros.categoria)).join("")}</select>
              </label>${N("categoria")}</div>
              <label class="ju-check"><input type="checkbox" name="soloDisponibles"${filtros.soloDisponibles ? " checked" : ""}><span>Solo productos disponibles para la venta</span></label>
            </fieldset>
            <div class="ju-campo"><label class="campo">Idioma del informe
              <select name="idioma"${A("idioma")}>${opcion("es", "Español", filtros.idioma)}${opcion("en", "English", filtros.idioma)}</select>
            </label>${N("idioma")}</div>
            <p class="ju-form-error" id="informeError" role="alert" hidden></p>
            <div class="ju-button-row">
              <button type="submit" class="ju-btn" id="generarInforme">${icono("informes")}Generar informe</button>
              <button type="button" class="ju-btn secondary" id="restablecerInforme">Restablecer filtros</button>
            </div>
          </form>
          <section class="panel informe-resultado" aria-labelledby="informeResultadoTitulo">
            <div class="panel-head">
              <div><h2 id="informeResultadoTitulo">Vista previa</h2><p id="informeEstado" role="status" aria-live="polite">Pulsa «Generar informe» para crear el documento.</p></div>
            </div>
            <div class="informe-acciones" role="group" aria-label="Acciones del informe">
              <button type="button" class="ju-btn" data-accion="imprimir" disabled>Imprimir</button>
              <button type="button" class="ju-btn secondary" data-accion="pdf" disabled>${icono("exportar")}PDF</button>
              <button type="button" class="ju-btn secondary" data-accion="xlsx" disabled>${icono("exportar")}Excel</button>
              <button type="button" class="ju-btn secondary" data-accion="csv" disabled>${icono("exportar")}CSV</button>
              <button type="button" class="ju-btn secondary" data-accion="html" disabled>${icono("exportar")}HTML</button>
            </div>
            <div id="informeResumen"></div>
            <div id="informeVisor" class="informe-visor"><div class="empty-state">${icono("informes")}<h3>Aún no hay ningún informe</h3><p>Configura los filtros y genera el informe para verlo aquí.</p></div></div>
          </section>
        </div>`;
      this.form = iu.DOM.uno("#informeForm");
      this.activarEventos();
      if (this.estado.resultado) this.mostrar(this.estado.resultado, true);
    }

    leerFiltros() {
      const datos = new FormData(this.form);
      return {
        tipo: datos.get("tipo") === "inventario" ? "inventario" : "ventas",
        desde: datos.get("desde") ?? "",
        hasta: datos.get("hasta") ?? "",
        estado: datos.get("estado") ?? "",
        cliente: datos.get("cliente") ?? "",
        agrupar: datos.get("agrupar") ?? "cliente",
        categoria: datos.get("categoria") ?? "",
        soloDisponibles: datos.get("soloDisponibles") === "on",
        idioma: datos.get("idioma") === "en" ? "en" : "es",
      };
    }

    activarEventos() {
      const tipo = iu.DOM.uno("#informeTipo");
      tipo.addEventListener("change", () => {
        iu.DOM.todos(".informe-grupo", this.form).forEach((grupo) => {
          grupo.hidden = grupo.dataset.para !== tipo.value;
        });
      });
      this.form.addEventListener("change", () => {
        this.estado.filtros = this.leerFiltros();
        if (this.estado.resultado)
          iu.DOM.uno("#informeEstado").textContent = "Has cambiado los filtros. Pulsa «Generar informe» para actualizar la vista previa.";
      });
      this.form.addEventListener("submit", (evento) => {
        evento.preventDefault();
        this.generar();
      });
      iu.DOM.uno("#restablecerInforme").addEventListener("click", () => this.restablecer());
      iu.DOM.uno("#cargarEjemplo")?.addEventListener("click", () => this.cargarEjemplo());
      iu.DOM.todos("[data-accion]").forEach((boton) =>
        boton.addEventListener("click", () => this.accion(boton.dataset.accion)),
      );
    }

    restablecer() {
      this.estado.filtros = { ...DatosInforme.filtrosPorDefecto(), tipo: this.leerFiltros().tipo };
      this.estado.resultado = null;
      this.render();
      iu.DOM.uno("#informeTipo").focus();
    }

    error(mensaje) {
      const nodo = iu.DOM.uno("#informeError");
      nodo.textContent = mensaje ?? "";
      nodo.hidden = !mensaje;
    }

    async generar() {
      const filtros = this.leerFiltros();
      this.estado.filtros = filtros;
      this.error(null);
      iu.DOM.todos("[aria-invalid]", this.form).forEach((campo) => campo.removeAttribute("aria-invalid"));
      const invalido = DatosInforme.validar(filtros);
      if (invalido) {
        this.error(invalido.mensaje);
        const campo = iu.DOM.uno(`[name="${invalido.campo}"]`, this.form);
        campo?.setAttribute("aria-invalid", "true");
        campo?.focus();
        return;
      }
      const informe = DatosInforme.construir(filtros, this.origen());
      if (!informe.registros) {
        this.estado.resultado = null;
        this.mostrarVacio(filtros);
        return;
      }
      const faltan = InformesIU.librerias();
      if (faltan.length) {
        this.error(`No se ha podido cargar ${faltan.join(" y ")}. Comprueba que la carpeta lib/ está junto a index.html y abre la aplicación con npm start.`);
        return;
      }
      const boton = iu.DOM.uno("#generarInforme");
      const estado = iu.DOM.uno("#informeEstado");
      const turno = (this.turno = (this.turno ?? 0) + 1);
      boton.disabled = true;
      this.form.setAttribute("aria-busy", "true");
      estado.textContent = "Generando el informe…";
      try {
        const fecha = new Date();
        const imagen = await GraficaInforme.imagen(informe.grafica, informe.idioma);
        const logo = await InformesIU.logo();
        const definicion = PlantillaPDF.definicion(informe, { imagen, logo, fecha });
        const blob = await window.pdfMake.createPdf(definicion).getBlob();
        if (turno !== this.turno || !iu.DOM.uno("#informeVisor")) return;
        if (this.estado.resultado?.url) URL.revokeObjectURL(this.estado.resultado.url);
        this.estado.resultado = { informe, imagen, definicion, blob, fecha, url: URL.createObjectURL(blob) };
        this.mostrar(this.estado.resultado);
      } catch (error) {
        this.error(`No se pudo generar el informe: ${error.message}`);
        estado.textContent = "El informe no se ha generado.";
      } finally {
        if (iu.DOM.uno("#generarInforme") === boton) {
          boton.disabled = false;
          this.form.removeAttribute("aria-busy");
        }
      }
    }

    static async logo() {
      try {
        const respuesta = await fetch("img/alfredo.svg");
        if (!respuesta.ok) return null;
        return (await respuesta.text()).replace(/<title>[\s\S]*?<\/title>/, "");
      } catch {
        return null;
      }
    }

    mostrarVacio(filtros) {
      this.activarAcciones(false);
      iu.DOM.uno("#informeResumen").innerHTML = "";
      const ventas = filtros.tipo === "ventas";
      const mensaje = ventas
        ? !this.pedidos.registros.length
          ? "Todavía no hay pedidos guardados. Crea uno en Pedidos o carga los pedidos de ejemplo."
          : "Ningún pedido coincide con el periodo, el estado o el cliente elegidos. Amplía el rango de fechas o selecciona «Todos los estados»."
        : "Ningún producto coincide con la categoría elegida. Prueba con «Todas las categorías» o desmarca «Solo productos disponibles».";
      iu.DOM.uno("#informeVisor").innerHTML = `<div class="empty-state informe-vacio">${iu.icono("aviso")}<h3>No hay datos para estos filtros</h3><p>${esc(mensaje)}</p><button type="button" class="ju-btn secondary" id="vacioRestablecer">Restablecer filtros</button></div>`;
      iu.DOM.uno("#vacioRestablecer").addEventListener("click", () => this.restablecer());
      iu.DOM.uno("#informeEstado").textContent = "No se ha generado el informe: los filtros no devuelven datos.";
      this.app.toast.mostrar("warning", "Sin datos", "Los filtros elegidos no devuelven registros. No se ha creado un informe vacío.");
    }

    activarAcciones(activas) {
      iu.DOM.todos("[data-accion]").forEach((boton) => {
        boton.disabled = !activas || (boton.dataset.accion === "xlsx" && !window.XLSX);
      });
    }

    mostrar(resultado, restaurado = false) {
      const { informe } = resultado;
      iu.DOM.uno("#informeResumen").innerHTML = `<div class="stats-grid informe-kpis">${informe.resumen
        .map(([etiqueta, valor]) => `<article class="stat-card"><div class="stat-label">${esc(etiqueta)}</div><strong class="stat-value">${esc(valor)}</strong></article>`)
        .join("")}</div>`;
      const visor = iu.DOM.uno("#informeVisor");
      visor.innerHTML = `<iframe id="informeIframe" title="Vista previa del ${esc(informe.titulo.toLowerCase())} en PDF" src="${esc(resultado.url)}"></iframe>
        <details class="chart-data"><summary>Consultar el resumen del gráfico como texto</summary><p>${esc(GraficaInforme.descripcion(informe.grafica, informe.idioma))}</p></details>`;
      this.activarAcciones(true);
      iu.DOM.uno("#informeEstado").textContent = restaurado
        ? `Último informe generado: ${informe.titulo} · ${informe.recuentoTotal}.`
        : `Informe generado: ${informe.titulo} · ${informe.recuentoTotal}. Ya puedes imprimirlo o exportarlo.`;
      if (!restaurado)
        this.app.toast.mostrar("success", "Informe generado", `${informe.recuentoTotal} con los filtros elegidos.`);
    }

    accion(tipo) {
      const resultado = this.estado.resultado;
      if (!resultado) return;
      const { informe } = resultado;
      try {
        if (tipo === "imprimir") return this.imprimir();
        if (tipo === "pdf") iu.Descargas.guardar(Exportar.nombre(informe, "pdf"), resultado.blob, "application/pdf");
        else if (tipo === "csv") iu.Descargas.guardar(Exportar.nombre(informe, "csv"), Exportar.csv(informe), "text/csv");
        else if (tipo === "html")
          iu.Descargas.guardar(Exportar.nombre(informe, "html"), Exportar.html(informe, resultado), "text/html");
        else if (tipo === "xlsx") window.XLSX.writeFile(Exportar.libro(informe), Exportar.nombre(informe, "xlsx"));
        this.app.toast.mostrar("success", "Exportación preparada", `${informe.titulo} en formato ${tipo === "xlsx" ? "Excel" : tipo.toUpperCase()}.`);
      } catch (error) {
        this.app.toast.mostrar("danger", "No se pudo exportar", error.message);
      }
    }

    imprimir() {
      const marco = iu.DOM.uno("#informeIframe");
      try {
        marco.contentWindow.focus();
        marco.contentWindow.print();
      } catch {
        // Si el visor del navegador no permite imprimir desde el marco, pdfmake abre el diálogo en otra pestaña.
        window.pdfMake.createPdf(this.estado.resultado.definicion).print();
      }
    }

    async cargarEjemplo() {
      const boton = iu.DOM.uno("#cargarEjemplo");
      boton.disabled = true;
      try {
        const ejemplo = await iu.OrigenDatos.cargarJSON("data/ejemplo.json");
        const resultado = InformesIU.importarEjemplo(this.app.estado.modulos, ejemplo);
        this.estado.resultado = null;
        this.render();
        this.app.toast.mostrar("success", "Pedidos de ejemplo cargados", `${resultado.pedidos} pedidos y ${resultado.clientes} clientes nuevos guardados en este navegador.`);
        iu.DOM.uno("#generarInforme").focus();
      } catch (error) {
        boton.disabled = false;
        this.app.toast.mostrar("danger", "No se pudieron cargar", error.message);
      }
    }

    /** Guarda los datos de ejemplo mediante los módulos, con sus validaciones habituales. */
    static importarEjemplo(modulos, ejemplo) {
      const { clientes, pedidos } = modulos;
      if (pedidos.registros.length) throw new Error("Ya hay pedidos guardados: los ejemplos solo se cargan en un espacio sin pedidos.");
      let nuevos = 0;
      for (const cliente of ejemplo.clientes) {
        if (!clientes.registros.some((c) => c.email === cliente.email)) {
          clientes.guardarRegistro(cliente);
          nuevos++;
        }
      }
      for (const pedido of ejemplo.pedidos) {
        const cliente = clientes.registros.find((c) => c.email === pedido.cliente);
        if (!cliente) throw new Error(`Falta el cliente ${pedido.cliente}.`);
        pedidos.guardarRegistro({
          cliente_id: cliente.id,
          fecha: pedido.fecha,
          estado: pedido.estado,
          notas: pedido.notas ?? "",
          lineas: pedido.lineas.map(([producto_id, cantidad]) => ({ producto_id, cantidad })),
        });
      }
      return { pedidos: ejemplo.pedidos.length, clientes: nuevos };
    }
  }

  Object.assign(iu, { TextosInforme: TEXTOS, FormatoInforme: Formato, DatosInforme, GraficaInforme, PlantillaPDF, ExportarInforme: Exportar, InformesIU });
})();
