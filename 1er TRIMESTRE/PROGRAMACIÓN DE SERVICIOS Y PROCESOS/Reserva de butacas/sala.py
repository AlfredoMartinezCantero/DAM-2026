"""Estado compartido de una sala. Las peticiones HTTP se ejecutan en hilos distintos."""

import threading
import time
from uuid import uuid4

BUTACAS = tuple(f"{fila}{numero}" for fila in "ABCDE" for numero in range(1, 9))


class Rechazo(Exception):
    def __init__(self, mensaje, codigo=409):
        super().__init__(mensaje)
        self.codigo = codigo


class Prueba:
    def __init__(self, cliente):
        self.id = uuid4().hex
        self.clientes = [cliente]
        self.plazo = time.monotonic() + 90
        self.fase = "esperando"
        self.barrera = threading.Barrier(2, timeout=8)
        self.entradas = set()
        self.resultados = {}


class Sala:
    def __init__(self):
        self.cambios = threading.Condition(threading.Lock())
        self.version = 0
        self.reservas = {}
        self.clientes = {}
        self.prueba = None

    def registrar(self):
        with self.cambios:
            clave = uuid4().hex
            self.clientes[clave] = f"Cliente {len(self.clientes) + 1}"
            return clave

    def identificar(self, clave):
        with self.cambios:
            if clave not in self.clientes:
                raise Rechazo("La sesión ha caducado. Recarga la página.", 401)

    def _avisar(self):
        self.version += 1
        self.cambios.notify_all()

    def _caducar(self):
        p = self.prueba
        if p and p.fase in ("esperando", "lista") and time.monotonic() >= p.plazo:
            p.barrera.abort()
            p.fase = "caducada"
            self._avisar()

    def estado(self, cliente, desde=-1):
        with self.cambios:
            self._caducar()
            if desde == self.version:
                self.cambios.wait_for(lambda: desde != self.version, timeout=12)
                self._caducar()
            p = self.prueba
            prueba = None
            if p:
                prueba = {"id": p.id, "fase": p.fase, "participas": cliente in p.clientes,
                          "ganador": next((self.clientes[c] for c, ok in p.resultados.items() if ok), None)}
            return {"version": self.version, "cliente": self.clientes[cliente],
                    "butacas": {s: {"titular": self.clientes[c], "mia": c == cliente}
                                for s, c in self.reservas.items()}, "prueba": prueba}

    def _reservar(self, cliente, butaca):
        # Quien llama mantiene el mismo bloqueo al consultar y escribir.
        if butaca in self.reservas:
            raise Rechazo(f"{butaca} ya está reservada.")
        self.reservas[butaca] = cliente

    def cambiar(self, cliente, butaca, cancelar=False):
        if butaca not in BUTACAS:
            raise Rechazo("Butaca desconocida.", 400)
        with self.cambios:
            self._caducar()
            if butaca == "B4" and self.prueba and self.prueba.fase in ("esperando", "lista"):
                raise Rechazo("B4 participa en la prueba simultánea.")
            if cancelar:
                if self.reservas.get(butaca) != cliente:
                    raise Rechazo("Solo el titular puede cancelar su reserva.", 403)
                del self.reservas[butaca]
            else:
                self._reservar(cliente, butaca)
            self._avisar()

    def participar(self, cliente):
        with self.cambios:
            self._caducar()
            if "B4" in self.reservas:
                raise Rechazo("Libera B4 desde la ventana de su titular para iniciar la prueba.")
            p = self.prueba
            if p and p.fase in ("lista", "esperando") and cliente in p.clientes:
                return p.id
            if p and p.fase == "lista":
                raise Rechazo("Ya hay dos clientes participando.")
            if p and p.fase == "esperando":
                p.clientes.append(cliente)
                p.fase = "lista"
                p.plazo = time.monotonic() + 15
            else:
                self.prueba = p = Prueba(cliente)
            self._avisar()
            return p.id

    def retirar(self, cliente, ronda):
        with self.cambios:
            p = self.prueba
            if not p or p.id != ronda or p.fase != "esperando" or cliente not in p.clientes:
                raise Rechazo("La espera ya ha terminado.")
            self.prueba = None
            self._avisar()

    def competir(self, cliente, ronda):
        with self.cambios:
            self._caducar()
            p = self.prueba
            if not p or p.id != ronda or cliente not in p.clientes:
                raise Rechazo("Este cliente no participa en esa prueba.")
            if cliente in p.resultados:
                return p.resultados[cliente]
            if p.fase != "lista" or cliente in p.entradas:
                raise Rechazo("La prueba no admite otro intento de este cliente.")
            p.entradas.add(cliente)
        # Dos peticiones de clientes distintos llegan a la barrera en dos hilos reales.
        # Esperar fuera del bloqueo de la sala permite la entrada del segundo hilo.
        try:
            p.barrera.wait()
        except threading.BrokenBarrierError:
            with self.cambios:
                if p.fase == "lista":
                    p.fase = "caducada"
                    self._avisar()
            raise Rechazo("El segundo cliente se desconectó. Repite la prueba.") from None
        with self.cambios:
            if self.prueba is not p or p.fase != "lista":
                raise Rechazo("La prueba ha caducado.")
            try:
                self._reservar(cliente, "B4")
                ganado = True
            except Rechazo:
                ganado = False
            p.resultados[cliente] = ganado
            if len(p.resultados) == 2:
                p.fase = "terminada"
            self._avisar()
            return ganado
