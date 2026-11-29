"""Mensajes JSON delimitados por salto de línea sobre un flujo TCP."""

import json
import socket

MAX_MENSAJE = 4096  # Bytes, incluido el salto de línea.


class ErrorProtocolo(ValueError):
    """El otro extremo ha enviado un mensaje que no cumple el protocolo."""


def enviar(conexion, mensaje):
    datos = (json.dumps(mensaje, ensure_ascii=False) + "\n").encode("utf-8")
    if len(datos) > MAX_MENSAJE:
        raise ErrorProtocolo("Mensaje demasiado largo.")
    conexion.sendall(datos)


def recibir(conexion):
    """Reconstruye mensajes aunque TCP los fragmente o agrupe en un recv()."""
    pendiente = b""
    while True:
        try:
            datos = conexion.recv(1024)
        except socket.timeout:
            continue  # Un jugador puede estar pensando sin enviar nada.
        if not datos:
            if pendiente:
                raise ErrorProtocolo("Conexión cerrada con un mensaje incompleto.")
            return
        pendiente += datos
        while b"\n" in pendiente:
            linea, pendiente = pendiente.split(b"\n", 1)
            if len(linea) + 1 > MAX_MENSAJE:
                raise ErrorProtocolo("Mensaje demasiado largo.")
            try:
                mensaje = json.loads(linea.decode("utf-8"))
            except (UnicodeDecodeError, ValueError, RecursionError) as error:
                raise ErrorProtocolo("Se esperaba un objeto JSON en UTF-8.") from error
            if not isinstance(mensaje, dict):
                raise ErrorProtocolo("El mensaje debe ser un objeto JSON.")
            yield mensaje
        if len(pendiente) >= MAX_MENSAJE:
            raise ErrorProtocolo("Mensaje demasiado largo o sin delimitador.")


def cerrar(conexion):
    """Despierta recv() en el otro hilo antes de liberar el socket."""
    try:
        conexion.shutdown(socket.SHUT_RDWR)
    except OSError:
        pass
    conexion.close()
