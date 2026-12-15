// Coherencia de la documentación (UD6): navegación, imágenes, ayuda generada y especificación OpenAPI.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const raiz = path.join(__dirname, "..");
const docs = path.join(raiz, "docs");
const leer = (ruta) => fs.readFileSync(path.join(raiz, ruta), "utf8");

function paginas(carpeta = docs) {
  return fs.readdirSync(carpeta, { withFileTypes: true }).flatMap((e) => {
    const ruta = path.join(carpeta, e.name);
    if (e.isDirectory()) return e.name.startsWith("_") || e.name === "codigo" ? [] : paginas(ruta);
    return e.name.endsWith(".md") ? [path.relative(docs, ruta).replace(/\\/g, "/")] : [];
  });
}
const navegacion = () => [...leer("mkdocs.yml").split(/^nav:/m)[1].matchAll(/:\s*([\w/.-]+\.md)\s*$/gm)].map((m) => m[1]);

test("todas las páginas existen y están en el menú de la ayuda", () => {
  const nav = navegacion();
  const existentes = paginas();
  assert.ok(nav.length >= 30, `hay ${nav.length} páginas en el menú`);
  for (const pagina of nav) assert.ok(existentes.includes(pagina), `falta docs/${pagina}`);
  for (const pagina of existentes) assert.ok(nav.includes(pagina), `docs/${pagina} no está en el menú`);
});

test("las imágenes enlazadas existen y tienen texto alternativo", () => {
  for (const pagina of paginas()) {
    const md = fs.readFileSync(path.join(docs, pagina), "utf8");
    for (const [, alt, destino] of md.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)) {
      assert.ok(alt.trim().length >= 10, `${pagina}: imagen ${destino} sin texto alternativo descriptivo`);
      assert.ok(fs.existsSync(path.join(docs, path.dirname(pagina), destino)), `${pagina}: no existe ${destino}`);
    }
  }
});

test("los manuales exigidos tienen sus apartados", () => {
  const contiene = (pagina, ...textos) => {
    const md = fs.readFileSync(path.join(docs, pagina), "utf8");
    for (const texto of textos) assert.match(md, new RegExp(texto, "i"), `${pagina}: falta «${texto}»`);
  };
  contiene("admin/instalacion.md", "## Requisitos", "## Instalar y arrancar", "## Comprobar la instalación");
  contiene("admin/administracion.md", "## Hacer una copia de seguridad", "## Restaurar una copia", "## Usuarios y acceso");
  contiene("admin/problemas.md", "## No se guardan los cambios", "## Los informes no se generan");
  contiene("datos/modelo.md", "## Diagrama entidad-relación", "## Diccionario de datos");
  contiene("datos/almacenamiento.md", "## Claves de localStorage", "## Formato de la copia de seguridad");
  contiene("tutoriales/pedido-a-informe.md", "Resultado esperado", "capturas/tutorial-1");
  contiene("desarrollo/documentacion.md", "MkDocs", "Alternativas consideradas", "Fuente única");
});

test("la ayuda contextual generada cubre todas las pantallas y enlaza páginas reales", () => {
  const ayuda = JSON.parse(leer("data/ayuda.json"));
  const menu = JSON.parse(leer("data/menu.json"));
  const urls = new Set(paginas().map((p) => (p === "index.md" ? "" : p.replace(/\.md$/, "/"))));
  for (const { id } of menu) {
    const pantalla = ayuda.pantallas[id];
    assert.ok(pantalla?.html.length > 50, `sin ayuda para ${id}`);
    assert.ok(urls.has(pantalla.enlace.split("#")[0]), `${id}: enlace ${pantalla.enlace}`);
  }
  assert.ok(ayuda.temas.length > 100, "el buscador indexa los apartados");
  for (const tema of ayuda.temas) assert.ok(urls.has(tema.enlace.split("#")[0]), `tema ${tema.enlace}`);
});

test("las ayudas de campo corresponden a campos reales de los formularios", () => {
  const campos = JSON.parse(leer("data/ayuda-campos.json")).pantallas;
  for (const modulo of ["clientes", "productos"]) {
    const nombres = JSON.parse(leer(`data/${modulo}.json`)).campos.map((c) => c.nombre);
    for (const campo of Object.keys(campos[modulo].campos)) assert.ok(nombres.includes(campo), `${modulo}.${campo}`);
  }
});

test("la especificación OpenAPI describe la ruta y todos los códigos de estado del asistente", () => {
  const especificacion = leer("docs/api/openapi.yaml");
  assert.match(especificacion, /^openapi: 3\.\d+\.\d+/m);
  assert.match(especificacion, /^ {2}\/api\/chat\.php:\n {4}post:/m);
  const codigos = new Set([...leer("api/chat.cjs").matchAll(/(?:fallo|responder)\((\d{3})/g)].map((m) => m[1]));
  codigos.add("200");
  for (const codigo of codigos) assert.match(especificacion, new RegExp(`^ {8}"${codigo}":`, "m"), `falta el código ${codigo}`);
  for (const archivo of ["index.html", "iniciar.js"]) assert.ok(fs.existsSync(path.join(docs, "api/swagger", archivo)));
});

test("las herramientas de documentación tienen versiones fijas", () => {
  const requisitos = leer("requirements-docs.txt").split("\n").filter((l) => l && !l.startsWith("#"));
  assert.ok(requisitos.length >= 3);
  for (const linea of requisitos) assert.match(linea, /^[\w-]+==\d+(\.\d+)+$/, linea);
  const paquete = JSON.parse(leer("package.json"));
  for (const script of ["docs", "docs:ayuda", "docs:codigo", "docs:sitio", "docs:pdf", "docs:capturas"])
    assert.ok(paquete.scripts[script], script);
});
