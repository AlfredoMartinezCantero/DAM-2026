"""Cliente de consola. Ejecutar con: python cliente.py"""

import argparse
import socket
import threading

from protocolo import ErrorProtocolo, cerrar, enviar, recibir


def jugar(conexion):
    terminado = threading.Event()
    preparado = threading.Event()
    lock = threading.Lock()
    estado = {"ronda": 1}

    def escuchar():
        try:
            for mensaje in recibir(conexion):
                ronda = mensaje.get("ronda")
                if type(ronda) is not int or not isinstance(mensaje.get("texto"), str):
                    raise ErrorProtocolo("Respuesta del servidor incorrecta.")
                with lock:
                    estado["ronda"] = ronda
                print(f"\n{mensaje['texto']}", flush=True)
                preparado.set()
                if mensaje.get("tipo") in ("cierre", "despedida"):
                    break
        except (OSError, ErrorProtocolo) as error:
            print(f"\nLa comunicación ha terminado: {error}")
        finally:
            terminado.set()
            preparado.set()
            print("\nDesconectado. Si hay una entrada pendiente, pulsa Intro.", flush=True)

    hilo = threading.Thread(target=escuchar, daemon=True)
    hilo.start()
    try:
        preparado.wait()
        while not terminado.is_set():
            entrada = input("Tu intento (1-100 / salir): ").strip()
            if terminado.is_set():
                break
            if entrada.lower() == "salir":
                enviar(conexion, {"tipo": "salir"})
                terminado.wait(timeout=3)
                break
            try:
                numero = int(entrada)
            except ValueError:
                print("Escribe un número entero o salir.")
                continue
            if not 1 <= numero <= 100:
                print("El número debe estar entre 1 y 100.")
                continue
            with lock:
                ronda = estado["ronda"]
            enviar(conexion, {"tipo": "intento", "numero": numero, "ronda": ronda})
    except (EOFError, KeyboardInterrupt):
        print("\nCerrando cliente...")
    except OSError as error:
        print(f"\nNo se pudo enviar el intento: {error}")
    finally:
        cerrar(conexion)
        hilo.join(timeout=3)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--puerto", type=int, default=5555)
    args = parser.parse_args()
    if not 1 <= args.puerto <= 65535:
        parser.error("El puerto debe estar entre 1 y 65535.")
    try:
        conexion = socket.create_connection((args.host, args.puerto), timeout=5)
    except OSError as error:
        print(f"No se pudo conectar con {args.host}:{args.puerto}: {error}")
        return 1
    conexion.settimeout(2)
    jugar(conexion)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
