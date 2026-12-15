/**
 * @file Servidor de desarrollo sin dependencias. Solo escucha en el equipo local (127.0.0.1).
 * Sirve la aplicación, el sitio de ayuda generado en `ayuda/` y la ruta `POST /api/chat.php`.
 * Puerto: variable de entorno PORT (8766 por defecto).
 */
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { crearChat } = require("./api/chat.cjs");
const chat = crearChat();

const raiz = __dirname;
const tipos = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".md": "text/plain",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".yaml": "text/yaml",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".eot": "application/vnd.ms-fontobject",
};
// Tipos binarios: no llevan charset.
const binarios = new Set([".png", ".jpg", ".ico", ".pdf", ".woff", ".woff2", ".ttf", ".eot"]);
const puerto = Number(process.env.PORT || 8766);

http
  .createServer(async (peticion, respuesta) => {
    if (new URL(peticion.url, "http://localhost").pathname === "/api/chat.php") {
      return chat(peticion, respuesta);
    }
    if (!["GET", "HEAD"].includes(peticion.method)) {
      respuesta.writeHead(405, { Allow: "GET, HEAD" });
      return respuesta.end();
    }
    try {
      const ruta = decodeURIComponent(
        new URL(peticion.url, "http://localhost").pathname,
      );
      // Las carpetas sin barra final (por ejemplo /ayuda) se redirigen para que funcionen las rutas relativas.
      if (!path.extname(ruta) && !ruta.endsWith("/")) {
        const carpeta = path.resolve(raiz, `.${ruta}`);
        const esCarpeta = await fs
          .stat(carpeta)
          .then((info) => info.isDirectory())
          .catch(() => false);
        if (esCarpeta && carpeta.startsWith(raiz + path.sep)) {
          respuesta.writeHead(301, { Location: `${encodeURI(ruta)}/` });
          return respuesta.end();
        }
      }
      const archivo = path.resolve(
        raiz,
        `.${ruta.endsWith("/") ? `${ruta}index.html` : ruta}`,
      );
      const tipo = tipos[path.extname(archivo)];
      if (
        !archivo.startsWith(raiz + path.sep) ||
        !tipo ||
        path
          .relative(raiz, archivo)
          .split(path.sep)
          .some((p) => p.startsWith("."))
      ) {
        respuesta.writeHead(404);
        return respuesta.end("Archivo no encontrado");
      }
      const contenido = await fs.readFile(archivo);
      respuesta.writeHead(200, {
        "Content-Type": binarios.has(path.extname(archivo))
          ? tipo
          : `${tipo};charset=utf-8`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      respuesta.end(peticion.method === "HEAD" ? undefined : contenido);
    } catch (error) {
      respuesta.writeHead(error instanceof URIError ? 400 : 404);
      respuesta.end("Archivo no encontrado");
    }
  })
  .listen(puerto, "127.0.0.1", () =>
    console.log(`Alfredo: http://127.0.0.1:${puerto}`),
  );
