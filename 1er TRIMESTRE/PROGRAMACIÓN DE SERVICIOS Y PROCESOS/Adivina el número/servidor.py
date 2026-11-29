"""Árbitro multijugador. Ejecutar con: python servidor.py"""

import argparse
import logging
import random
import socket
import threading

from protocolo import ErrorProtocolo, cerrar, enviar, recibir

LOG = logging.getLogger(__name__)


class Servidor:
    def __init__(self, host="127.0.0.1", puerto=5555):
        self.host = host
        self.puerto = puerto
        self.ronda = 1
        self.secreto = random.randint(1, 100)
        self.clientes = {}
        self.hilos = set()
        self.siguiente_id = 1
        # Protege tanto el estado como el orden de los mensajes enviados.
        self.lock = threading.RLock()
        self.detenido = threading.Event()
        self.escucha = None

    def iniciar(self):
        self.escucha = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        try:
            self.escucha.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            self.escucha.bind((self.host, self.puerto))
            self.escucha.listen()
            self.escucha.settimeout(0.5)
            self.puerto = self.escucha.getsockname()[1]
        except OSError:
            self.escucha.close()
            raise
        LOG.info("Escuchando en %s:%s", self.host, self.puerto)

    def servir(self):
        if self.escucha is None:
            self.iniciar()
        try:
            while not self.detenido.is_set():
                try:
                    conexion, direccion = self.escucha.accept()
                except socket.timeout:
                    continue
                except OSError:
                    if self.detenido.is_set():
                        break
                    raise
                conexion.settimeout(2)  # Acota también los envíos a clientes lentos.
                with self.lock:
                    if self.detenido.is_set():
                        cerrar(conexion)
                        break
                    jugador = f"Jugador {self.siguiente_id}"
                    self.siguiente_id += 1
                    self.clientes[conexion] = jugador
                    hilo = threading.Thread(target=self.atender,
                                            args=(conexion, jugador), daemon=True)
                    self.hilos.add(hilo)
                    hilo.start()
                LOG.info("%s conectado desde %s", jugador, direccion)
        finally:
            self.detener()

    def responder(self, conexion, tipo, texto, **campos):
        """Se llama bajo el lock: ningún otro hilo intercalará sus bytes."""
        try:
            enviar(conexion, {"tipo": tipo, "texto": texto,
                              "ronda": self.ronda, **campos})
            return True
        except OSError:
            self.quitar(conexion)
            return False

    def quitar(self, conexion):
        with self.lock:
            jugador = self.clientes.pop(conexion, None)
            if jugador is not None:
                cerrar(conexion)
                LOG.info("%s desconectado", jugador)

    def atender(self, conexion, jugador):
        try:
            with self.lock:
                if not self.responder(
                    conexion, "bienvenida",
                    f"¡Hola, {jugador}! Adivina un número de 1 a 100. "
                    "Escribe salir para desconectarte.", jugador=jugador
                ):
                    return
            for mensaje in recibir(conexion):
                with self.lock:
                    if self.detenido.is_set():
                        break
                    if mensaje.get("tipo") == "salir":
                        self.responder(conexion, "despedida", "Hasta pronto.")
                        break
                    self.procesar(conexion, jugador, mensaje)
        except ErrorProtocolo as error:
            with self.lock:
                self.responder(conexion, "error", str(error))
            LOG.warning("Protocolo incorrecto de %s: %s", jugador, error)
        except OSError:
            pass  # Cierre abrupto, timeout de envío o parada del servidor.
        finally:
            self.quitar(conexion)
            with self.lock:
                self.hilos.discard(threading.current_thread())

    def procesar(self, conexion, jugador, mensaje):
        """Evaluación y cambio de ronda dentro de una única sección crítica."""
        numero = mensaje.get("numero")
        ronda = mensaje.get("ronda")
        if (mensaje.get("tipo") != "intento" or type(numero) is not int
                or not 1 <= numero <= 100 or type(ronda) is not int):
            self.responder(conexion, "error", "Envía un entero de 1 a 100 y su ronda.")
        elif ronda != self.ronda:
            self.responder(conexion, "error", "Ese intento pertenece a otra ronda. Repite.")
        elif numero != self.secreto:
            self.responder(conexion, "pista",
                           "Más alto" if numero < self.secreto else "Más bajo")
        else:
            anterior = self.ronda
            self.ronda += 1
            self.secreto = random.randint(1, 100)
            texto = (f"¡{jugador} ha ganado! El número era {numero}. "
                     f"Comienza la ronda {self.ronda} (1 a 100).")
            for cliente in list(self.clientes):
                self.responder(cliente, "victoria", texto, ganador=jugador,
                               numero=numero, ronda_ganada=anterior)
            LOG.info("%s gana la ronda %s", jugador, anterior)

    def detener(self):
        self.detenido.set()
        if self.escucha is not None:
            cerrar(self.escucha)
        with self.lock:
            for conexion in list(self.clientes):
                self.responder(conexion, "cierre", "El servidor se ha cerrado.")
                self.quitar(conexion)
            hilos = list(self.hilos)
        for hilo in hilos:
            if hilo is not threading.current_thread():
                hilo.join(timeout=3)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--puerto", type=int, default=5555)
    args = parser.parse_args()
    if not 1 <= args.puerto <= 65535:
        parser.error("El puerto debe estar entre 1 y 65535.")
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s: %(message)s")
    servidor = Servidor(args.host, args.puerto)
    try:
        servidor.servir()
    except KeyboardInterrupt:
        LOG.info("Cerrando servidor...")
    except OSError as error:
        LOG.error("No se pudo ejecutar el servidor: %s", error)
        return 1
    finally:
        servidor.detener()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
