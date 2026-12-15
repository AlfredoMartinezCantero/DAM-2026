// Genera, desde la fuente única de la documentación (docs/*.md y data/*.json):
//  - data/ayuda.json: ayuda contextual de cada pantalla (bloques <!-- ayuda:inicio -->) y temas del buscador.
//  - docs/_generado/*.md: tablas de campos, diccionario de datos y recorridos que incluyen las páginas.
// Uso: node scripts/generar-ayuda.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const docs = path.join(raiz, "docs");
const generado = path.join(docs, "_generado");
const leerJSON = (ruta) => JSON.parse(fs.readFileSync(path.join(raiz, ruta), "utf8"));

const ayudaCampos = leerJSON("data/ayuda-campos.json");
const recorridos = leerJSON("data/recorridos.json").recorridos;
const menu = leerJSON("data/menu.json");
const definiciones = {
  clientes: leerJSON("data/clientes.json").campos,
  productos: leerJSON("data/productos.json").campos,
};
const nombrePantalla = Object.fromEntries(menu.map((m) => [m.id, m.texto]));

/* ---------- Utilidades de texto ---------- */

const celda = (texto) => String(texto ?? "").replace(/\|/g, "\\|").replace(/\n+/g, " ");
const tabla = (cabecera, filas) =>
  [`| ${cabecera.join(" | ")} |`, `|${cabecera.map(() => "---").join("|")}|`, ...filas.map((f) => `| ${f.map(celda).join(" | ")} |`)].join("\n") + "\n";

const entidades = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };
// Las etiquetas en línea desaparecen sin dejar hueco; las de bloque separan con un espacio.
const sinEtiquetas = (html) =>
  html
    .replace(/<\/?(strong|em|code|a|kbd|span|b|i)\b[^>]*>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (e) => entidades[e]).replace(/\s+/g, " ").trim();

/** Mismo algoritmo que la extensión toc de Python-Markdown (slugify por defecto). */
const slug = (texto) =>
  texto.normalize("NFKD").replace(/[^\x00-\x7F]/g, "").replace(/[^\w\s-]/g, "").trim().toLowerCase().replace(/[-\s]+/g, "-");

const unico = (base, usados) => {
  let id = base;
  for (let n = 1; usados.has(id); n++) id = `${base}_${n}`;
  usados.add(id);
  return id;
};

const TECLAS = { ctrl: "Ctrl", shift: "Mayús", esc: "Esc", enter: "Intro", tab: "Tab", cmd: "Cmd", home: "Inicio", alt: "Alt" };
/** Convierte la sintaxis de teclas de pymdownx.keys (++ctrl+k++) en <kbd>. */
const teclas = (md) =>
  md.replace(/\+\+([^\s+][^\s]*?)\+\+/g, (_, combinacion) =>
    combinacion
      .split("+")
      .map((t) => t.replace(/^"(.*)"$/, "$1"))
      .map((t) => `<kbd>${TECLAS[t] ?? (/^f\d+$/.test(t) ? t.toUpperCase() : t.length === 1 ? t.toUpperCase() : t)}</kbd>`)
      .join(" + "),
  );

/** Ruta del documento .md → URL del sitio (use_directory_urls). */
const urlDe = (archivo) => {
  const rel = archivo.replace(/\\/g, "/").replace(/\.md$/, "");
  if (rel === "index") return "";
  return rel.endsWith("/index") ? rel.slice(0, -5) : `${rel}/`;
};

/** Resuelve un enlace relativo de una página a una URL del sitio. */
const resolverEnlace = (archivo, destino) => {
  if (/^([a-z]+:|#|\/)/i.test(destino)) return null;
  const [ruta, ancla] = destino.split("#");
  const absoluta = path.posix.normalize(path.posix.join(path.posix.dirname(archivo.replace(/\\/g, "/")), ruta));
  const url = ruta.endsWith(".md") ? urlDe(absoluta) : absoluta;
  return url + (ancla ? `#${ancla}` : "");
};

/* ---------- Tablas generadas ---------- */

const restricciones = (c) => {
  const partes = [];
  if (c.min !== undefined) partes.push(`mín. ${c.min}`);
  if (c.paso !== undefined) partes.push(c.paso === 1 ? "entero" : `paso ${String(c.paso).replace(".", ",")}`);
  if (c.opciones) partes.push(c.opciones.join(" / "));
  if (c.tipo === "email") partes.push("formato email");
  if (c.tipo === "url") partes.push("http:// o https://");
  if (c.defecto !== undefined) partes.push(`por defecto: ${c.defecto === true ? "sí" : c.defecto === false ? "no" : c.defecto}`);
  return partes.join("; ") || "—";
};
const CONTROLES = { text: "Texto", email: "Email", tel: "Teléfono", url: "URL", date: "Fecha", number: "Número", select: "Desplegable", checkbox: "Casilla", textarea: "Texto largo" };
const tipoJSON = (c) =>
  c.tipo === "checkbox" ? "booleano" : c.tipo === "number" ? (c.paso === 1 ? "entero" : "número") : c.tipo === "date" ? "texto `AAAA-MM-DD`" : "texto";

const archivos = {};
for (const [pantalla, { campos }] of Object.entries(ayudaCampos.pantallas)) {
  const def = definiciones[pantalla];
  if (def) {
    archivos[`campos-${pantalla}.md`] = tabla(
      ["Campo", "Control", "Obligatorio", "Restricciones", "Ayuda en pantalla"],
      def.map((c) => [
        c.nombre === "id" ? `**${c.etiqueta}**` : c.etiqueta,
        c.nombre === "id" ? "Automático" : CONTROLES[c.tipo] ?? c.tipo,
        c.nombre === "id" ? "—" : c.requerido ? "Sí" : "No",
        restricciones(c),
        c.nombre === "id" ? "Lo asigna la aplicación" : campos[c.nombre]?.ayuda ?? "",
      ]),
    );
    archivos[`diccionario-${pantalla}.md`] = tabla(
      ["Campo", "Tipo JSON", "Obligatorio", "Restricciones", "Descripción"],
      def.map((c) => [
        `\`${c.nombre}\``,
        tipoJSON(c),
        c.requerido || c.nombre === "id" ? "Sí" : "No",
        c.nombre === "id" ? "Clave primaria, única, mayor que 0" : restricciones(c),
        c.nombre === "id" ? "Identificador" : c.etiqueta + (campos[c.nombre] ? `. ${campos[c.nombre].ayuda}` : ""),
      ]),
    );
  } else {
    archivos[`campos-${pantalla}.md`] = tabla(
      ["Campo", "Ayuda en pantalla"],
      Object.values(campos).map((c) => [`**${c.etiqueta}**`, c.ayuda]),
    );
  }
}

archivos["recorridos.md"] = Object.values(recorridos)
  .map((r) => {
    const pantallas = r.pantallas.map((p) => nombrePantalla[p] ?? p).join(", ");
    return (
      `### ${r.titulo}\n\nSe propone desde: ${pantallas}. **${r.pasos.length} pasos.**\n\n` +
      tabla(
        ["Paso", "Pantalla", "Qué se resalta", "Explicación"],
        r.pasos.map((p, i) => [i + 1, nombrePantalla[p.ruta] ?? p.ruta, `**${p.titulo}**`, p.texto]),
      )
    );
  })
  .join("\n");

fs.rmSync(generado, { recursive: true, force: true });
fs.mkdirSync(generado, { recursive: true });
for (const [nombre, contenido] of Object.entries(archivos)) {
  fs.writeFileSync(path.join(generado, nombre), `<!-- Generado por scripts/generar-ayuda.mjs: no editar. -->\n${contenido}`);
}

/* ---------- Páginas: ayuda contextual y temas ---------- */

const paginas = [];
(function recorrer(carpeta) {
  for (const entrada of fs.readdirSync(carpeta, { withFileTypes: true })) {
    const ruta = path.join(carpeta, entrada.name);
    if (entrada.isDirectory()) {
      if (!entrada.name.startsWith("_") && entrada.name !== "codigo") recorrer(ruta);
    } else if (entrada.name.endsWith(".md")) paginas.push(path.relative(docs, ruta).replace(/\\/g, "/"));
  }
})(docs);
paginas.sort();

const incluirSnippets = (md) =>
  md.replace(/^(\s*)--8<-- "([^"]+)"\s*$/gm, (_, sangria, archivo) => {
    for (const base of [generado, docs]) {
      const ruta = path.join(base, archivo);
      if (fs.existsSync(ruta)) return fs.readFileSync(ruta, "utf8").replace(/^/gm, sangria);
    }
    throw new Error(`No existe el fragmento incluido ${archivo}`);
  });

const textoPlano = (md) =>
  sinEtiquetas(
    marked.parse(
      md
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/^[!?]{3}\+?\s*\w+(?:\s+"([^"]*)")?.*$/gm, "$1")
        .replace(/^ {4}/gm, "")
        .replace(/\{[^}\n]*\.md-button[^}\n]*\}/g, "")
        .replace(/\+\+([^\s]+?)\+\+/g, (_, t) => t.replace(/"/g, "")),
    ),
  );

const pantallas = {};
const temas = [];

for (const archivo of paginas) {
  let md = fs.readFileSync(path.join(docs, archivo), "utf8").replace(/\r\n/g, "\n");
  let frontal = {};
  md = md.replace(/^---\n([\s\S]*?)\n---\n/, (_, cuerpo) => {
    frontal = Object.fromEntries(cuerpo.split("\n").map((l) => l.split(/:\s*/)).filter((p) => p.length >= 2).map(([k, ...v]) => [k.trim(), v.join(":").trim()]));
    return "";
  });
  const url = urlDe(archivo);
  const lineas = md.split("\n");
  const usados = new Set();
  let tituloPagina = archivo;
  let enCodigo = false;
  let actual = null;
  let bloque = null;
  const secciones = [];

  for (const linea of lineas) {
    if (/^\s*(```|~~~)/.test(linea)) enCodigo = !enCodigo;
    const titulo = !enCodigo && /^(#{1,3})\s+(.+?)\s*#*$/.exec(linea);
    if (titulo) {
      const texto = sinEtiquetas(marked.parseInline(titulo[2].replace(/\{[^}]*\}\s*$/, "")));
      const id = unico(slug(texto), usados);
      if (titulo[1].length === 1) tituloPagina = texto;
      actual = { titulo: texto, enlace: titulo[1].length === 1 ? url : `${url}#${id}`, md: [] };
      secciones.push(actual);
      continue;
    }
    if (!enCodigo) {
      const inicio = /^<!--\s*ayuda:inicio(?::([\w-]+))?\s*-->$/.exec(linea.trim());
      if (inicio) {
        const id = inicio[1] ?? frontal.pantalla;
        if (!id) throw new Error(`${archivo}: bloque de ayuda sin pantalla (añade «pantalla:» en la cabecera)`);
        bloque = { id, titulo: inicio[1] ? actual?.titulo : tituloPagina, enlace: inicio[1] ? actual?.enlace : url, md: [] };
        continue;
      }
      if (/^<!--\s*ayuda:fin\s*-->$/.test(linea.trim())) {
        if (!bloque) throw new Error(`${archivo}: «ayuda:fin» sin «ayuda:inicio»`);
        if (pantallas[bloque.id]) throw new Error(`${archivo}: la pantalla ${bloque.id} ya tiene ayuda`);
        const html = marked
          .parse(teclas(bloque.md.join("\n")))
          .replace(/<a href="([^"]+)"/g, (todo, destino) => {
            const resuelto = resolverEnlace(archivo, destino);
            return resuelto === null
              ? `<a href="${destino}" target="_blank" rel="noopener"`
              : `<a href="ayuda/${resuelto}" target="_blank" rel="noopener"`;
          })
          .trim();
        pantallas[bloque.id] = { titulo: bloque.titulo, enlace: bloque.enlace, html };
        bloque = null;
        continue;
      }
    }
    if (bloque) bloque.md.push(linea);
    if (actual) actual.md.push(linea);
  }
  if (bloque) throw new Error(`${archivo}: falta «ayuda:fin»`);

  for (const s of secciones) {
    const texto = textoPlano(incluirSnippets(s.md.join("\n")));
    if (texto || s.titulo !== tituloPagina)
      temas.push({ pagina: tituloPagina, titulo: s.titulo, enlace: s.enlace, texto: texto.slice(0, 1500) });
  }
}

const faltan = menu.map((m) => m.id).filter((id) => !pantallas[id]);
if (faltan.length) throw new Error(`Pantallas sin ayuda contextual: ${faltan.join(", ")}`);

const salida = {
  descripcion: "Generado por scripts/generar-ayuda.mjs a partir de docs/. No editar: cambia la documentación y vuelve a generarlo.",
  pantallas,
  temas,
};
fs.writeFileSync(path.join(raiz, "data/ayuda.json"), JSON.stringify(salida, null, 1) + "\n");
console.log(`data/ayuda.json: ${Object.keys(pantallas).length} pantallas, ${temas.length} temas`);
console.log(`docs/_generado: ${Object.keys(archivos).length} archivos`);
