"""Importa archivos o carpetas GPX desde la terminal, como alternativa al panel web."""

import argparse
import json
import os
from pathlib import Path
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from gpx import MAX_FILE


def submit(args):
    files = []
    for path in args.paths:
        if path.is_dir():
            files.extend(sorted(f for f in path.rglob("*") if f.is_file() and f.suffix.lower() == ".gpx"))
        else:
            files.append(path)
    if not files:
        raise ValueError("La carpeta no contiene archivos GPX.")
    base = args.server.rstrip("/")
    headers = {"X-Atlas": "1"}
    if args.token:
        headers["Authorization"] = "Bearer " + args.token
    pending = {}
    failed = False
    for path in files:
        try:
            if path.stat().st_size > MAX_FILE:
                raise ValueError("Supera el máximo de 8 MiB.")
            req = Request(base + "/api/import", data=path.read_bytes(),
                          headers={**headers, "X-Filename": quote(path.name, safe="")})
            with urlopen(req, timeout=35) as response:
                item = json.load(response)["items"][0]
            pending[item["id"]] = path.name
            print(path.name, "· Enviado" if item["new"] else "· Ya importado", flush=True)
        except HTTPError as exc:
            if exc.code != 400:
                raise
            print(path.name, json.load(exc)["error"])
            failed = True
        except (OSError, ValueError) as exc:
            if isinstance(exc, URLError):
                raise
            print(path.name, str(exc))
            failed = True
    deadline = time.monotonic() + args.timeout
    while pending:
        with urlopen(Request(base + "/api/routes", headers=headers), timeout=10) as response:
            for route in json.load(response)["routes"]:
                if route["id"] in pending and route["state"] in ("done", "failed"):
                    name = pending.pop(route["id"])
                    if route["state"] == "failed":
                        print(name, "·", route["error"])
                        failed = True
                    else:
                        km = route["summary"]["distance_m"] / 1000
                        print(f"{name} · {km:.2f} km · {route['worker']}", flush=True)
        if pending:
            if time.monotonic() >= deadline:
                raise ValueError("Las rutas siguen en cola. Comprueba los trabajadores en el panel.")
            time.sleep(.5)
    return int(failed)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", type=Path, nargs="+", help="Archivos GPX o carpetas")
    parser.add_argument("--server", default="http://127.0.0.1:8766")
    parser.add_argument("--token", default=os.environ.get("LAB_TOKEN", ""))
    parser.add_argument("--timeout", type=int, default=120)
    try:
        raise SystemExit(submit(parser.parse_args()))
    except (ValueError, OSError) as exc:
        raise SystemExit(str(exc))
