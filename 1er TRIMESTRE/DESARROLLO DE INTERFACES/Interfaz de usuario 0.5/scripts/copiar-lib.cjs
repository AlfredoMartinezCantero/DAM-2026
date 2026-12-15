// Copia las librerías de informes desde node_modules a lib/ para servirlas en local, sin CDN.
const fs = require("node:fs");
const path = require("node:path");
const raiz = path.join(__dirname, "..");
const archivos = [
  ["pdfmake/build/pdfmake.min.js", "pdfmake.min.js"],
  ["pdfmake/build/vfs_fonts.js", "vfs_fonts.js"],
  ["chart.js/dist/chart.umd.min.js", "chart.umd.min.js"],
  ["xlsx/dist/xlsx.full.min.js", "xlsx.full.min.js"],
];
fs.mkdirSync(path.join(raiz, "lib"), { recursive: true });
for (const [origen, destino] of archivos) {
  const texto = fs
    .readFileSync(path.join(raiz, "node_modules", origen), "utf8")
    // Sin mapas de código: evita peticiones 404 al abrir las herramientas del navegador.
    .replace(/\n?\/\/# sourceMappingURL=\S+\s*$/, "\n");
  fs.writeFileSync(path.join(raiz, "lib", destino), texto);
  console.log(`lib/${destino}`);
}
