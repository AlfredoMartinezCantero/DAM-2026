"""Arranque local del atlas con dos trabajadores y un proceso de cálculo por trabajador."""

import argparse
import asyncio
import os
import sqlite3
from types import SimpleNamespace
import webbrowser

import server
import slave


async def start(args):
    config = SimpleNamespace(db=args.db, host="127.0.0.1", port=args.port,
                             monitor_port=args.monitor_port, lease=30, max_attempts=3,
                             token=os.environ.get("LAB_TOKEN", ""))
    ready = asyncio.Event()

    async def workers():
        await ready.wait()
        if not args.sin_navegador:
            webbrowser.open(f"http://127.0.0.1:{config.monitor_port}")
        await asyncio.gather(*(slave.run(SimpleNamespace(
            server=f"ws://127.0.0.1:{config.port}", token=config.token,
            name=f"Equipo {i}", processes=1)) for i in (1, 2)))

    await asyncio.gather(server.main(config, ready), workers())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sin-navegador", action="store_true")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--monitor-port", type=int, default=8766)
    parser.add_argument("--db", type=server.Path, default=server.BASE / "datos" / "atlas.sqlite3")
    try:
        asyncio.run(start(parser.parse_args()))
    except KeyboardInterrupt:
        pass
    except (OSError, sqlite3.Error) as exc:
        raise SystemExit(f"No se pudo iniciar el atlas. Comprueba los puertos y la base de datos. {exc}")
