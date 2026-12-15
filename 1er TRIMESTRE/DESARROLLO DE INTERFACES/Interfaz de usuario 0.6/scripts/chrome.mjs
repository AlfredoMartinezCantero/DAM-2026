// Utilidades compartidas por los scripts de documentación: arrancar el servidor de Alfredo
// y controlar Chrome o Edge sin interfaz mediante el protocolo DevTools (CDP), sin dependencias.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Ruta del navegador: variable CHROME o rutas habituales de Chrome, Chromium y Edge. */
export function buscarNavegador() {
  const candidatos = [
    process.env.CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    path.join(process.env.LOCALAPPDATA ?? "", "Google/Chrome/Application/chrome.exe"),
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const ruta = candidatos.find((c) => fs.existsSync(c));
  if (!ruta) throw new Error("No se encuentra Chrome ni Edge. Indica la ruta en la variable de entorno CHROME.");
  return ruta;
}

/** Arranca servidor.cjs en el puerto indicado y espera a que responda. */
export async function arrancarServidor(puerto) {
  const proceso = spawn(process.execPath, ["servidor.cjs"], {
    cwd: raiz,
    env: { ...process.env, PORT: String(puerto) },
    stdio: "ignore",
  });
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${puerto}/`)).ok) return { url: `http://127.0.0.1:${puerto}/`, cerrar: () => proceso.kill() };
    } catch {}
    await esperar(100);
  }
  proceso.kill();
  throw new Error(`El servidor no ha arrancado en el puerto ${puerto}`);
}

/**
 * Abre el navegador sin interfaz con un perfil temporal y vacío.
 * @returns {Promise<{cdp: Function, evaluar: Function, navegar: Function, capturar: Function, errores: string[], cerrar: Function}>}
 */
export async function abrirNavegador({ ancho = 1440, alto = 900, escala = 1 } = {}) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "alfredo-docs-"));
  const puerto = 9400 + Math.floor(Math.random() * 400);
  const navegador = spawn(
    buscarNavegador(),
    [
      "--headless=new",
      `--remote-debugging-port=${puerto}`,
      `--user-data-dir=${perfil}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--hide-scrollbars",
      "--lang=es-ES",
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  let objetivo;
  for (let i = 0; i < 100 && !objetivo; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json();
      objetivo = lista.find((p) => p.type === "page");
    } catch {}
    if (!objetivo) await esperar(150);
  }
  if (!objetivo) {
    navegador.kill();
    throw new Error("No se ha podido conectar con el navegador sin interfaz.");
  }

  const ws = new WebSocket(objetivo.webSocketDebuggerUrl);
  await new Promise((r, f) => {
    ws.addEventListener("open", r, { once: true });
    ws.addEventListener("error", f, { once: true });
  });
  let id = 0;
  const pendientes = new Map();
  const errores = [];
  const eventos = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pendientes.has(m.id)) {
      const { resolver, rechazar } = pendientes.get(m.id);
      pendientes.delete(m.id);
      m.error ? rechazar(new Error(`${m.error.message}`)) : resolver(m.result);
    } else if (m.method === "Runtime.exceptionThrown") {
      errores.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    } else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
      errores.push(`${m.params.entry.text} ${m.params.entry.url ?? ""}`.trim());
    } else if (eventos.has(m.method)) {
      eventos.get(m.method)(m.params);
      eventos.delete(m.method);
    }
  });
  const cdp = (method, params = {}) =>
    new Promise((resolver, rechazar) => {
      const n = ++id;
      pendientes.set(n, { resolver, rechazar });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  const evento = (method) => new Promise((r) => eventos.set(method, r));

  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Log.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: ancho, height: alto, deviceScaleFactor: escala, mobile: false });
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

  const evaluar = async (expresion) => {
    const r = await cdp("Runtime.evaluate", { expression: expresion, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const navegar = async (url) => {
    const cargada = evento("Page.loadEventFired");
    await cdp("Page.navigate", { url });
    await cargada;
  };
  const capturar = async (archivo, recorte) => {
    const r = await cdp("Page.captureScreenshot", { format: "png", ...(recorte ? { clip: { ...recorte, scale: 1 } } : {}) });
    fs.mkdirSync(path.dirname(archivo), { recursive: true });
    fs.writeFileSync(archivo, Buffer.from(r.data, "base64"));
  };
  const cerrar = async () => {
    try {
      await cdp("Browser.close");
    } catch {}
    ws.close();
    await esperar(300);
    navegador.kill();
    try {
      fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {}
  };
  return { cdp, evaluar, navegar, capturar, errores, cerrar };
}
