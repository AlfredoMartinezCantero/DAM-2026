// Ejecuta MkDocs con el Python del entorno virtual (.venv) si existe, o con el del sistema.
// Uso: node scripts/mkdocs.mjs build --strict   |   node scripts/mkdocs.mjs serve
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { raiz } from "./chrome.mjs";

const candidatos = [
  path.join(raiz, ".venv/Scripts/python.exe"),
  path.join(raiz, ".venv/bin/python"),
  process.platform === "win32" ? "python" : "python3",
];
const python = candidatos.find((c) => !path.isAbsolute(c) || fs.existsSync(c));
const argumentos = process.argv.slice(2);
const r = spawnSync(python, ["-m", "mkdocs", ...(argumentos.length ? argumentos : ["build", "--strict"])], {
  cwd: raiz,
  stdio: "inherit",
});
if (r.error) {
  console.error(`No se ha podido ejecutar ${python}. Instala las dependencias: python -m venv .venv y pip install -r requirements-docs.txt`);
  process.exit(1);
}
process.exit(r.status ?? 1);
