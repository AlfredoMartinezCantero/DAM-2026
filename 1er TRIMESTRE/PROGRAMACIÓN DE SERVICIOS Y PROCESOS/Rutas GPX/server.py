"""Servidor del atlas. Conserva las rutas y reparte su análisis por WebSocket."""

import argparse
import asyncio
import base64
from dataclasses import dataclass, field
import hashlib
import hmac
import json
import os
from pathlib import Path
import sqlite3
import time
from urllib.parse import unquote, urlsplit
import uuid

from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed

from gpx import MAX_FILE, MAX_MESSAGE

BASE = Path(__file__).resolve().parent
WEB = BASE / "web"
ASSETS = {"/": ("index.html", "text/html; charset=utf-8"),
          "/atlas.css": ("atlas.css", "text/css; charset=utf-8"),
          "/atlas.js": ("atlas.js", "text/javascript; charset=utf-8"),
          "/mapa.js": ("mapa.js", "text/javascript; charset=utf-8")}


@dataclass
class Worker:
    name: str
    capacity: int
    assigned: dict = field(default_factory=dict)
    last_job: float = 0


class Broker:
    def __init__(self, path, token, lease, attempts):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(path)
        self.db.row_factory = sqlite3.Row
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute("""CREATE TABLE IF NOT EXISTS routes (
            id TEXT PRIMARY KEY, name TEXT NOT NULL, gpx BLOB NOT NULL,
            state TEXT NOT NULL DEFAULT 'queued', worker TEXT, assignment TEXT,
            attempts INTEGER NOT NULL DEFAULT 0, lease REAL, error TEXT,
            summary TEXT, geometry TEXT, created REAL NOT NULL)""")
        self.db.execute("CREATE INDEX IF NOT EXISTS queue ON routes(state, created)")
        with self.db:
            self.db.execute("""UPDATE routes SET state='queued', assignment=NULL,
                            worker=NULL, lease=NULL WHERE state='running'""")
        self.token = token
        self.lease = lease
        self.max_attempts = attempts
        self.workers = {}
        self.lock = asyncio.Lock()

    def import_file(self, name, raw):
        if not name.lower().endswith(".gpx") or not 1 <= len(name) <= 240:
            raise ValueError("Selecciona un archivo con extensión .gpx.")
        if not 0 < len(raw) <= MAX_FILE:
            raise ValueError("Cada GPX debe ocupar entre 1 byte y 8 MiB.")
        identifier = hashlib.sha256(raw).hexdigest()
        with self.db:
            cursor = self.db.execute("""INSERT OR IGNORE INTO routes(id,name,gpx,created)
                                     VALUES (?,?,?,?)""", (identifier, name, raw, time.time()))
        return {"id": identifier, "new": bool(cursor.rowcount)}

    def overview(self):
        rows = self.db.execute("""SELECT id,name,state,worker,error,summary,attempts
                               FROM routes ORDER BY created DESC""")
        routes = []
        for row in rows:
            item = dict(row)
            item["summary"] = json.loads(item["summary"]) if item["summary"] else None
            routes.append(item)
        return {"routes": routes, "workers": [{"name": w.name, "capacity": w.capacity,
                "busy": len(w.assigned)} for w in self.workers.values()]}

    async def dispatch(self):
        async with self.lock:
            while True:
                available = [(ws, w) for ws, w in self.workers.items()
                             if len(w.assigned) < w.capacity]
                if not available:
                    break
                with self.db:
                    self.db.execute("""UPDATE routes SET state='failed', error='Intentos agotados.'
                                    WHERE state='queued' AND attempts>=?""", (self.max_attempts,))
                    job = self.db.execute("""SELECT id,gpx FROM routes WHERE state='queued'
                                          ORDER BY created LIMIT 1""").fetchone()
                    if job is None:
                        break
                    ws, worker = min(available, key=lambda pair: pair[1].last_job)
                    assignment = uuid.uuid4().hex
                    self.db.execute("""UPDATE routes SET state='running', worker=?, assignment=?,
                        attempts=attempts+1, lease=?, error=NULL WHERE id=?""",
                                    (worker.name, assignment, time.time() + self.lease, job["id"]))
                worker.assigned[assignment] = job["id"]
                worker.last_job = time.monotonic()
                try:
                    await ws.send(json.dumps({"type": "job", "assignment": assignment,
                                              "gpx": base64.b64encode(job["gpx"]).decode("ascii")}))
                except ConnectionClosed:
                    break  # El cierre del cliente devuelve sus asignaciones a la cola.

    def receive(self, worker, message):
        kind = message.get("type")
        if kind == "heartbeat":
            with self.db:
                self.db.executemany("UPDATE routes SET lease=? WHERE assignment=?",
                                    [(time.time() + self.lease, key) for key in worker.assigned])
            return
        if kind not in ("done", "invalid", "error"):
            raise ValueError("Respuesta de trabajador desconocida.")
        assignment = message.get("assignment")
        if assignment not in worker.assigned:
            return
        summary = geometry = error = None
        if kind == "done":
            result = message["result"]
            summary = json.dumps({k: result[k] for k in
                ("distance_m", "duration_s", "ascent_m", "points", "segments")}, allow_nan=False)
            geometry = json.dumps(result["geometry"], separators=(",", ":"), allow_nan=False)
            state = "done"
        else:
            state = "failed" if kind == "invalid" else "queued"
            error = str(message.get("error", "Error del trabajador."))[:300]
        with self.db:
            self.db.execute("""UPDATE routes SET state=?, summary=?, geometry=?, error=?,
                            assignment=NULL, lease=NULL WHERE assignment=? AND state='running'""",
                            (state, summary, geometry, error, assignment))
        del worker.assigned[assignment]

    async def handle_worker(self, ws):
        try:
            hello = json.loads(await asyncio.wait_for(ws.recv(), 10))
            name, capacity = hello.get("name"), hello.get("capacity")
            if not hmac.compare_digest(str(hello.get("token", "")).encode(), self.token.encode()):
                await ws.close(1008, "Token incorrecto")
                return
            if not isinstance(name, str) or not 1 <= len(name) <= 80 or any(
                    w.name == name for w in self.workers.values()):
                raise ValueError("Nombre de trabajador inválido o repetido.")
            if type(capacity) != int or not 1 <= capacity <= 32:
                raise ValueError("Capacidad inválida.")
            self.workers[ws] = worker = Worker(name, capacity)
            await ws.send(json.dumps({"type": "ready", "heartbeat_s": self.lease / 3}))
            await self.dispatch()
            async for raw in ws:
                self.receive(worker, json.loads(raw))
                await self.dispatch()
        except (ConnectionClosed, TimeoutError):
            pass
        except (ValueError, AttributeError, TypeError, KeyError) as exc:
            await ws.close(1008, str(exc)[:60])
        finally:
            worker = self.workers.pop(ws, None)
            if worker:
                with self.db:
                    self.db.executemany("""UPDATE routes SET state='queued', worker=NULL,
                                        assignment=NULL, lease=NULL WHERE assignment=?""",
                                        [(key,) for key in worker.assigned])
                await self.dispatch()

    async def maintenance(self):
        while True:
            expired = {r[0] for r in self.db.execute(
                "SELECT assignment FROM routes WHERE state='running' AND lease<?", (time.time(),))}
            for ws, worker in list(self.workers.items()):
                if expired.intersection(worker.assigned):
                    await ws.close(1012, "Asignación caducada")
            await self.dispatch()
            await asyncio.sleep(1)

    async def request(self, reader):
        raw = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 5)
        lines = raw.decode("latin1").split("\r\n")
        method, target, _ = lines[0].split(" ", 2)
        headers = {key.lower().strip(): value.strip() for line in lines[1:] if ":" in line
                   for key, value in [line.split(":", 1)]}
        path = urlsplit(target).path
        if method == "GET" and path in ASSETS:
            filename, mime = ASSETS[path]
            return "200 OK", mime, (WEB / filename).read_bytes()
        if self.token and not hmac.compare_digest(headers.get("authorization", "").encode(),
                                                  ("Bearer " + self.token).encode()):
            return self.json_response("401 Unauthorized", {"error": "Introduce el token del servidor."})
        if method == "GET" and path == "/api/routes":
            return self.json_response("200 OK", self.overview())
        if method == "GET" and path.startswith("/api/routes/"):
            row = self.db.execute("SELECT geometry FROM routes WHERE id=? AND state='done'",
                                  (path.rsplit("/", 1)[-1],)).fetchone()
            if row:
                return "200 OK", "application/json", row[0].encode()
        if method == "POST" and path in ("/api/import", "/api/examples"):
            # Una página de otro origen no puede enviar esta cabecera sin permiso CORS.
            if headers.get("x-atlas") != "1":
                raise ValueError("Petición de importación inválida.")
            if path == "/api/examples":
                items = [self.import_file(f.name, f.read_bytes())
                         for f in sorted((BASE / "ejemplos").glob("*.gpx"))]
            else:
                size = int(headers.get("content-length", "0"))
                if not 0 < size <= MAX_FILE:
                    raise ValueError("El archivo está vacío o supera 8 MiB.")
                name = unquote(headers.get("x-filename", "")).replace("\\", "/").split("/")[-1]
                items = [self.import_file(name, await asyncio.wait_for(reader.readexactly(size), 30))]
            await self.dispatch()
            return self.json_response("200 OK", {"items": items})
        return self.json_response("404 Not Found", {"error": "Recurso no disponible."})

    @staticmethod
    def json_response(status, data):
        return status, "application/json; charset=utf-8", json.dumps(data, ensure_ascii=False).encode()

    async def http(self, reader, writer):
        try:
            try:
                status, mime, body = await self.request(reader)
            except (ValueError, TimeoutError, asyncio.LimitOverrunError, asyncio.IncompleteReadError) as exc:
                status, mime, body = self.json_response("400 Bad Request", {"error": str(exc)[:200]})
            writer.write((f"HTTP/1.1 {status}\r\nContent-Type: {mime}\r\nContent-Length: {len(body)}\r\n"
                          "Cache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n"
                          "Connection: close\r\n\r\n").encode() + body)
            await writer.drain()
        except OSError:
            pass
        finally:
            writer.close()


async def main(args, ready=None):
    broker = Broker(args.db, args.token, args.lease, args.max_attempts)
    try:
        async with serve(broker.handle_worker, args.host, args.port, max_size=MAX_MESSAGE,
                         close_timeout=3), await asyncio.start_server(
                             broker.http, args.host, args.monitor_port, limit=8192):
            print(f"Atlas GPX disponible en http://{args.host}:{args.monitor_port}", flush=True)
            if ready is not None:
                ready.set()
            await broker.maintenance()
    finally:
        broker.db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765, help="Puerto WebSocket")
    parser.add_argument("--monitor-port", type=int, default=8766, help="Puerto HTTP")
    parser.add_argument("--token", default=os.environ.get("LAB_TOKEN", ""))
    parser.add_argument("--db", type=Path, default=BASE / "datos" / "atlas.sqlite3")
    parser.add_argument("--lease", type=int, default=30)
    parser.add_argument("--max-attempts", type=int, default=3)
    args = parser.parse_args()
    if args.host not in ("127.0.0.1", "localhost", "::1") and not args.token:
        parser.error("Configura LAB_TOKEN para escuchar en la red local.")
    if args.lease < 3 or args.max_attempts < 1:
        parser.error("Se requieren al menos 3 segundos de asignación y 1 intento.")
    try:
        asyncio.run(main(args))
    except KeyboardInterrupt:
        pass
    except (OSError, sqlite3.Error) as exc:
        raise SystemExit(str(exc))
