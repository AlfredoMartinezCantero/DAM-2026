"""Trabajador GPX. El proceso de red delega cada archivo en un proceso de cálculo."""

import argparse
import asyncio
import base64
from concurrent.futures import ProcessPoolExecutor
import json
import os
import socket

from websockets.asyncio.client import connect
from websockets.exceptions import ConnectionClosed

from gpx import analyze, InvalidGPX, MAX_MESSAGE


async def session(ws, pool, args):
    await ws.send(json.dumps({"name": args.name, "capacity": args.processes, "token": args.token}))
    hello = json.loads(await ws.recv())
    print(f"{args.name} conectado con {args.processes} proceso(s).", flush=True)

    async def process(job):
        response = {"assignment": job["assignment"]}
        try:
            raw = base64.b64decode(job["gpx"], validate=True)
            result = await asyncio.get_running_loop().run_in_executor(pool, analyze, raw)
            response.update(type="done", result=result)
        except InvalidGPX as exc:
            response.update(type="invalid", error=str(exc))
        except Exception as exc:
            response.update(type="error", error=str(exc))
        await ws.send(json.dumps(response, separators=(",", ":"), allow_nan=False))

    async def heartbeat():
        while True:
            await asyncio.sleep(hello["heartbeat_s"])
            await ws.send('{"type":"heartbeat"}')

    active = set()
    receive = asyncio.create_task(ws.recv())
    beat = asyncio.create_task(heartbeat())
    try:
        while True:
            finished, _ = await asyncio.wait({receive, beat, *active},
                                              return_when=asyncio.FIRST_COMPLETED)
            for task in finished & active:
                active.remove(task)
                task.result()
            if beat in finished:
                beat.result()
            if receive in finished:
                job = json.loads(receive.result())
                active.add(asyncio.create_task(process(job)))
                receive = asyncio.create_task(ws.recv())
    finally:
        for task in (receive, beat, *active):
            task.cancel()
        await asyncio.gather(receive, beat, *active, return_exceptions=True)


async def run(args):
    with ProcessPoolExecutor(max_workers=args.processes) as pool:
        while True:
            try:
                async with connect(args.server, proxy=None, max_size=MAX_MESSAGE) as ws:
                    await session(ws, pool, args)
            except ConnectionClosed as exc:
                if exc.rcvd and exc.rcvd.code == 1008:
                    raise SystemExit(exc.rcvd.reason)
            except (OSError, TimeoutError):
                pass
            await asyncio.sleep(2)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--server", default="ws://127.0.0.1:8765")
    parser.add_argument("--name", default=f"{socket.gethostname()}-{os.getpid()}")
    parser.add_argument("--processes", type=int, default=1)
    parser.add_argument("--token", default=os.environ.get("LAB_TOKEN", ""))
    args = parser.parse_args()
    if not 1 <= args.processes <= 32:
        parser.error("Selecciona entre 1 y 32 procesos.")
    try:
        asyncio.run(run(args))
    except KeyboardInterrupt:
        pass
