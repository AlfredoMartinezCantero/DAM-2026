// Copia las librerías de terceros desde node_modules para servirlas en local, sin CDN:
// las de informes a lib/ y Swagger UI a docs/api/swagger/ (visor de la especificación OpenAPI).
const fs = require("node:fs");
const path = require("node:path");
const raiz = path.join(__dirname, "..");
const archivos = [
  ["pdfmake/build/pdfmake.min.js", "lib/pdfmake.min.js"],
  ["pdfmake/build/vfs_fonts.js", "lib/vfs_fonts.js"],
  ["chart.js/dist/chart.umd.min.js", "lib/chart.umd.min.js"],
  ["xlsx/dist/xlsx.full.min.js", "lib/xlsx.full.min.js"],
  ["swagger-ui-dist/swagger-ui-bundle.js", "docs/api/swagger/swagger-ui-bundle.js"],
  ["swagger-ui-dist/swagger-ui.css", "docs/api/swagger/swagger-ui.css"],
  ["swagger-ui-dist/LICENSE", "docs/api/swagger/LICENSE.txt"],
];
for (const [origen, destino] of archivos) {
  fs.mkdirSync(path.dirname(path.join(raiz, destino)), { recursive: true });
  const texto = fs
    .readFileSync(path.join(raiz, "node_modules", origen), "utf8")
    // Sin mapas de código: evita peticiones 404 al abrir las herramientas del navegador.
    .replace(/\n?\/[/*]# sourceMappingURL=\S+?(\s*\*\/)?\s*$/, "\n");
  fs.writeFileSync(path.join(raiz, destino), texto);
  console.log(destino);
}
