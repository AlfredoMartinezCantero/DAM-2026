// Convierte los diagramas Mermaid de docs/ (*.mmd) en SVG con la librería mermaid instalada en node_modules.
// El sitio de ayuda muestra el SVG ya generado: no carga mermaid ni depende de Internet.
// Uso: node scripts/diagramas.mjs
import fs from "node:fs";
import path from "node:path";
import { abrirNavegador, raiz } from "./chrome.mjs";

const diagramas = [["docs/datos/modelo-er.mmd", "docs/img/modelo-er.svg"]];
const libreria = fs.readFileSync(path.join(raiz, "node_modules/mermaid/dist/mermaid.min.js"), "utf8");

const navegador = await abrirNavegador();
try {
  await navegador.navegar("about:blank");
  await navegador.evaluar(`${libreria};
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: "base",
      fontFamily: "Segoe UI, Arial, sans-serif",
      themeVariables: {
        primaryColor: "#f2ecfb", primaryBorderColor: "#6842a6", primaryTextColor: "#211331",
        lineColor: "#6842a6", secondaryColor: "#ffffff", tertiaryColor: "#faf8fd",
        attributeBackgroundColorOdd: "#ffffff", attributeBackgroundColorEven: "#f6f2fc"
      },
      er: { useMaxWidth: false }
    }); true`);
  for (const [origen, destino] of diagramas) {
    const codigo = fs.readFileSync(path.join(raiz, origen), "utf8");
    const svg = await navegador.evaluar(`mermaid.render("diagrama", ${JSON.stringify(codigo)}).then((r) => r.svg)`);
    const titulo = "<title>Diagrama entidad-relación de Alfredo</title>";
    fs.writeFileSync(path.join(raiz, destino), svg.replace(/^<svg([^>]*)>/, `<svg$1>${titulo}`));
    console.log(destino);
  }
} finally {
  await navegador.cerrar();
}
