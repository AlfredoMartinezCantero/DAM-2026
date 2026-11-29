"""Pruebas de integración con sockets TCP reales, sin dependencias externas."""

import json
import os
import socket
import struct
import subprocess
import sys
import threading
import unittest
from pathlib import Path
from unittest.mock import patch

from protocolo import MAX_MENSAJE, enviar
from servidor import Servidor


class JuegoTest(unittest.TestCase):
    def setUp(self):
        # Número conocido solo en las pruebas; el programa normal usa azar.
        azar = patch("servidor.random.randint", return_value=42)
        azar.start()
        self.addCleanup(azar.stop)
        self.servidor = Servidor(puerto=0)  # El SO elige un puerto libre.
        self.servidor.iniciar()
        self.hilo = threading.Thread(target=self.servidor.servir)
        self.hilo.start()
        self.addCleanup(self.parar)
        self.conexiones = []

    def parar(self):
        self.servidor.detener()
        self.hilo.join(timeout=5)
        for conexion, lector in self.conexiones:
            lector.close()
            conexion.close()
        self.assertFalse(self.hilo.is_alive(), "El servidor no ha terminado")
        self.assertFalse(self.servidor.hilos, "Quedan hilos de clientes activos")

    def conectar(self):
        conexion = socket.create_connection(("127.0.0.1", self.servidor.puerto), timeout=3)
        lector = conexion.makefile("rb")
        self.conexiones.append((conexion, lector))
        bienvenida = self.leer(lector)
        self.assertEqual(bienvenida["tipo"], "bienvenida")
        self.assertIn("1 a 100", bienvenida["texto"])
        return conexion, lector

    def leer(self, lector):
        linea = lector.readline()
        self.assertTrue(linea, "El servidor cerró sin responder")
        return json.loads(linea.decode("utf-8"))

    def intento(self, conexion, numero, ronda=1):
        enviar(conexion, {"tipo": "intento", "numero": numero, "ronda": ronda})

    def test_pistas_privadas_y_victoria_global(self):
        a, la = self.conectar()
        b, lb = self.conectar()
        self.intento(a, 10)
        self.assertEqual(self.leer(la)["texto"], "Más alto")
        self.intento(a, 90)
        self.assertEqual(self.leer(la)["texto"], "Más bajo")
        self.intento(a, 42)
        victoria = self.leer(la)
        # El primer mensaje del segundo jugador debe ser la victoria, sin pistas.
        self.assertEqual(self.leer(lb), victoria)
        self.assertEqual(victoria["tipo"], "victoria")
        self.assertEqual(victoria["numero"], 42)
        self.assertEqual(victoria["ronda"], 2)
        self.intento(b, 30, ronda=2)
        self.assertEqual(self.leer(lb)["texto"], "Más alto")

    def test_validacion_y_ronda_obsoleta(self):
        a, lector = self.conectar()
        for numero in (0, 101, "42", True, 2.5, None):
            self.intento(a, numero)
            self.assertEqual(self.leer(lector)["tipo"], "error")
        enviar(a, {"tipo": "desconocido"})
        self.assertEqual(self.leer(lector)["tipo"], "error")
        self.intento(a, 42)
        self.assertEqual(self.leer(lector)["tipo"], "victoria")
        self.intento(a, 42, ronda=1)
        error = self.leer(lector)
        self.assertEqual(error["tipo"], "error")
        self.assertEqual(error["ronda"], 2)

    def test_tcp_fragmentado_y_agrupado(self):
        a, lector = self.conectar()
        primero = json.dumps({"tipo": "intento", "numero": 10, "ronda": 1,
                              "extra": "á"}, ensure_ascii=False).encode("utf-8") + b"\n"
        segundo = b'{"tipo":"intento","numero":90,"ronda":1}\n'
        corte = primero.index("á".encode("utf-8")) + 1
        a.sendall(primero[:corte])
        a.sendall(primero[corte:] + segundo)
        self.assertEqual(self.leer(lector)["texto"], "Más alto")
        self.assertEqual(self.leer(lector)["texto"], "Más bajo")

    def test_aciertos_simultaneos_solo_una_victoria(self):
        a, la = self.conectar()
        b, lb = self.conectar()
        barrera = threading.Barrier(3)
        errores = []

        def acertar(conexion):
            try:
                barrera.wait(timeout=3)
                self.intento(conexion, 42)
            except Exception as error:
                errores.append(error)

        hilos = [threading.Thread(target=acertar, args=(c,)) for c in (a, b)]
        for hilo in hilos:
            hilo.start()
        barrera.wait(timeout=3)
        for hilo in hilos:
            hilo.join(timeout=3)
            self.assertFalse(hilo.is_alive())
        self.assertFalse(errores)
        va, vb = self.leer(la), self.leer(lb)
        self.assertEqual(va, vb)
        self.assertEqual(va["tipo"], "victoria")
        # El perdedor recibe además el rechazo de su intento de la ronda anterior.
        lector_perdedor = lb if va["ganador"] == "Jugador 1" else la
        self.assertEqual(self.leer(lector_perdedor)["tipo"], "error")
        self.assertEqual(self.servidor.ronda, 2)

    def test_salida_voluntaria_y_cierre_servidor(self):
        a, la = self.conectar()
        _, lb = self.conectar()
        enviar(a, {"tipo": "salir"})
        self.assertEqual(self.leer(la)["tipo"], "despedida")
        self.assertEqual(la.readline(), b"")
        self.servidor.detener()
        self.assertEqual(self.leer(lb)["tipo"], "cierre")
        self.assertEqual(lb.readline(), b"")

    def test_desconexion_abrupta_no_detiene_partida(self):
        a, la = self.conectar()
        # Cierre sin comando salir, forzando un reset TCP.
        a.setsockopt(socket.SOL_SOCKET, socket.SO_LINGER, struct.pack("hh", 1, 0))
        la.close()
        a.close()
        b, lb = self.conectar()
        self.intento(b, 42)
        self.assertEqual(self.leer(lb)["tipo"], "victoria")
        self.intento(b, 10, ronda=2)
        self.assertEqual(self.leer(lb)["tipo"], "pista")

    def test_mensajes_malformados_y_limite(self):
        for datos in (b"no es json\n", b"[]\n", b"\xff\n",
                      b"x" * MAX_MENSAJE):
            a, lector = self.conectar()
            a.sendall(datos)
            self.assertEqual(self.leer(lector)["tipo"], "error")
            self.assertEqual(lector.readline(), b"")
        b, lb = self.conectar()
        self.intento(b, 20)
        self.assertEqual(self.leer(lb)["tipo"], "pista")

    def test_cliente_consola_con_servidor_real(self):
        resultado = subprocess.run(
            [sys.executable, "-B", str(Path(__file__).with_name("cliente.py")),
             "--puerto", str(self.servidor.puerto)],
            input="hola\n0\n50\nsalir\n", capture_output=True,
            text=True, encoding="utf-8", timeout=10,
            env={**os.environ, "PYTHONIOENCODING": "utf-8"},
        )
        self.assertEqual(resultado.returncode, 0, resultado.stderr)
        for texto in ("¡Hola, Jugador 1!", "Escribe un número entero",
                      "El número debe estar entre 1 y 100", "Más bajo",
                      "Hasta pronto", "Desconectado"):
            self.assertIn(texto, resultado.stdout)


if __name__ == "__main__":
    unittest.main(verbosity=2)
