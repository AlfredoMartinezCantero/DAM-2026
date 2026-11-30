"""Servidor HTTP local con un hilo por petición."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import webbrowser
from urllib.parse import parse_qs, urlsplit

from sala import Rechazo, Sala

WEB = Path(__file__).with_name("web")
ARCHIVOS = {"/": ("index.html", "text/html"), "/estilo.css": ("estilo.css", "text/css"),
            "/app.js": ("app.js", "text/javascript")}


class Peticion(BaseHTTPRequestHandler):
    def responder(self, codigo, datos, tipo="application/json"):
        if tipo == "application/json":
            datos = json.dumps(datos, ensure_ascii=False).encode()
        self.send_response(codigo)
        self.send_header("Content-Type", tipo + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(datos)))
        self.end_headers()
        try:
            self.wfile.write(datos)
        except (ConnectionError, TimeoutError):
            pass

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path in ARCHIVOS:
            nombre, tipo = ARCHIVOS[url.path]
            self.responder(200, (WEB / nombre).read_bytes(), tipo)
            return
        if url.path != "/api/estado":
            self.responder(404, {"error": "Ruta desconocida."})
            return
        try:
            cliente = self.headers.get("X-Cliente")
            self.server.sala.identificar(cliente)
            desde = int(parse_qs(url.query).get("desde", ["-1"])[0])
            self.responder(200, self.server.sala.estado(cliente, desde))
        except Rechazo as exc:
            self.responder(exc.codigo, {"error": str(exc)})
        except ValueError:
            self.responder(400, {"error": "Versión inválida."})

    def do_POST(self):
        sala = self.server.sala
        try:
            if self.headers.get("X-Butacas") != "1":
                raise Rechazo("Petición inválida.", 400)
            if self.path == "/api/sesion":
                self.responder(201, {"cliente": sala.registrar()})
                return
            cliente = self.headers.get("X-Cliente")
            sala.identificar(cliente)
            tamano = int(self.headers.get("Content-Length", "0"))
            if not 0 < tamano <= 4096:
                raise ValueError
            self.connection.settimeout(8)
            datos = json.loads(self.rfile.read(tamano))
            if not isinstance(datos, dict):
                raise ValueError
            resultado = {}
            if self.path in ("/api/reservar", "/api/cancelar"):
                sala.cambiar(cliente, datos.get("butaca"), cancelar=self.path.endswith("/cancelar"))
            elif self.path == "/api/participar":
                resultado["ronda"] = sala.participar(cliente)
            elif self.path == "/api/retirar":
                sala.retirar(cliente, datos.get("ronda"))
            elif self.path == "/api/competir":
                if not sala.competir(cliente, datos.get("ronda")):
                    raise Rechazo("B4 ya está reservada por el otro cliente.")
            else:
                raise Rechazo("Ruta desconocida.", 404)
            self.responder(200, resultado)
        except Rechazo as exc:
            self.responder(exc.codigo, {"error": str(exc)})
        except (ValueError, TimeoutError):
            self.responder(400, {"error": "Petición JSON inválida."})


class Servidor(ThreadingHTTPServer):
    def __init__(self, direccion):
        self.sala = Sala()
        super().__init__(direccion, Peticion)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--puerto", type=int, default=5074)
    parser.add_argument("--abrir", action="store_true")
    args = parser.parse_args()
    try:
        with Servidor(("127.0.0.1", args.puerto)) as servidor:
            url = f"http://127.0.0.1:{servidor.server_port}"
            print(f"Reserva de butacas disponible en {url}", flush=True)
            if args.abrir:
                webbrowser.open(url)
            servidor.serve_forever()
    except KeyboardInterrupt:
        pass
    except OSError as exc:
        parser.exit(1, f"No se pudo iniciar el servidor. {exc}\n")
