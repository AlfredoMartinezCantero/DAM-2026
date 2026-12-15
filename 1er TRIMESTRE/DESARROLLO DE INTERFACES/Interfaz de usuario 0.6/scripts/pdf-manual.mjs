// Genera el manual en PDF a partir de la página imprimible del sitio (ayuda/print_page/),
// que el complemento print-site crea con todas las páginas, portada e índice.
// Uso: node scripts/pdf-manual.mjs   (después de generar el sitio)
import fs from "node:fs";
import path from "node:path";
import { abrirNavegador, arrancarServidor, esperar, raiz } from "./chrome.mjs";

if (!fs.existsSync(path.join(raiz, "ayuda/print_page/index.html"))) {
  console.error("Falta ayuda/print_page/. Genera antes el sitio: npm run docs:sitio");
  process.exit(1);
}
const servidor = await arrancarServidor(8791);
const navegador = await abrirNavegador();
try {
  await navegador.navegar(`${servidor.url}ayuda/print_page/`);
  // Espera a las imágenes y al índice que print-site construye con JavaScript.
  await navegador.evaluar(`(async () => {
    await Promise.all([...document.images].map((i) => i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })));
    await document.fonts.ready;
    return true;
  })()`);
  await esperar(1500);
  const pie = `<div style="font-size:8px;width:100%;padding:0 12mm;color:#6b6478;display:flex;justify-content:space-between;font-family:Segoe UI,Arial,sans-serif"><span>Manual de Alfredo · versión 0.6</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`;
  // ReturnAsStream: un PDF de varios MB en un solo mensaje de WebSocket se queda bloqueado.
  const { stream } = await navegador.cdp("Page.printToPDF", {
    transferMode: "ReturnAsStream",
    paperWidth: 8.27,
    paperHeight: 11.69,
    marginTop: 0.6,
    marginBottom: 0.7,
    marginLeft: 0.6,
    marginRight: 0.6,
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: pie,
    generateDocumentOutline: true,
    generateTaggedPDF: true,
  });
  const partes = [];
  for (let fin = false; !fin; ) {
    const parte = await navegador.cdp("IO.read", { handle: stream, size: 1 << 20 });
    partes.push(Buffer.from(parte.data, parte.base64Encoded ? "base64" : "binary"));
    fin = parte.eof;
  }
  await navegador.cdp("IO.close", { handle: stream });
  const pdf = Buffer.concat(partes);
  for (const destino of ["docs/descargas/manual-alfredo.pdf", "ayuda/descargas/manual-alfredo.pdf"]) {
    fs.mkdirSync(path.dirname(path.join(raiz, destino)), { recursive: true });
    fs.writeFileSync(path.join(raiz, destino), pdf);
    console.log(`${destino} (${Math.round(pdf.length / 1024)} KB)`);
  }
  if (navegador.errores.length) console.warn("Avisos del navegador:\n" + navegador.errores.join("\n"));
} finally {
  await navegador.cerrar();
  servidor.cerrar();
}
