# Adivina el número: juego multijugador con sockets

Proyecto de Programación de Servicios y Procesos, resultado de aprendizaje 3.
Varios jugadores compiten por adivinar el mismo número secreto, entre 1 y 100.
El servidor da pistas privadas y anuncia el ganador a todos. Cada acierto inicia
automáticamente otra ronda, manteniendo las conexiones.

## Requisitos y archivos

Python 3.9 o posterior. Solo se usa la biblioteca estándar; no hay que instalar
paquetes con pip. Interfaz de consola, sin navegador ni servicios externos.

| Archivo | Responsabilidad |
| --- | --- |
| `servidor.py` | Conexiones, hilos de jugadores, número secreto y rondas |
| `cliente.py` | Entrada por teclado y recepción simultánea de avisos |
| `protocolo.py` | Codificación, delimitación de mensajes y cierre de sockets |
| `test_juego.py` | Pruebas de integración sobre TCP real |

## Ejecutar en el mismo ordenador

Abre tres terminales PowerShell y entra en esta carpeta en cada una:

```powershell
cd "C:\Users\alfre\Documents\GitHub\DAM-2026\1er TRIMESTRE\PROGRAMACIÓN DE SERVICIOS Y PROCESOS\Adivina el número"
```

En la primera terminal:

```powershell
python servidor.py
```

En la segunda y en la tercera:

```powershell
python cliente.py
```

Si tu instalación utiliza el lanzador de Windows, sustituye `python` por `py -3`.
Si ninguno se reconoce, instala Python 3 o usa la ruta completa a `python.exe`.
Los valores predeterminados son `127.0.0.1` y puerto `5555`.

Cada cliente recibe un identificador, como `Jugador 1`. Escribe un entero y pulsa
Intro. Si recibes «Más alto», aumenta tu propuesta; si recibes «Más bajo», redúcela.
Al acertar, todos reciben el nombre del ganador y comienza la siguiente ronda.
Los identificadores se asignan por conexión; no se conservan al reconectar.

Para salir de un cliente, escribe `salir`. También se admite Ctrl+C o fin de entrada.
Para apagar el servidor, pulsa Ctrl+C en su terminal. Los clientes reciben el aviso
de cierre. Si uno está esperando teclado, debe pulsar Intro para terminar: `input()`
es bloqueante y el hilo receptor no cancela la lectura de consola.

## Ejecutar en dos ordenadores de la misma red

En el ordenador servidor:

```powershell
python servidor.py --host 0.0.0.0 --puerto 5555
ipconfig
```

Localiza la dirección IPv4 del adaptador de la red local. Si, por ejemplo, es
`192.168.1.50`, en cada ordenador cliente ejecuta:

```powershell
python cliente.py --host 192.168.1.50 --puerto 5555
```

`0.0.0.0` significa escuchar en todas las interfaces IPv4; los clientes deben usar
la dirección real del servidor. `127.0.0.1` siempre representa el propio equipo.
Si Windows solicita acceso de red, permite Python en la red privada de la práctica.
Si no conecta, comprueba que ambos equipos comparten red y que el cortafuegos
permite el puerto TCP elegido.

## Arquitectura y concurrencia

El modelo es cliente-servidor centralizado. Los clientes solicitan la evaluación
de sus intentos y el servidor mantiene el estado autorizado. Solo el servidor
genera y conoce el número secreto; únicamente lo publica al terminar la ronda.

El servidor usa `socket(AF_INET, SOCK_STREAM)`: IPv4 y transporte TCP orientado a
conexión. `bind()` asocia dirección y puerto, `listen()` habilita la escucha y
`accept()` devuelve un socket distinto para comunicarse con cada jugador.
El cliente abre la conexión mediante `create_connection()`. Ambos extremos usan
`sendall()` para enviar y `recv()` para recibir bytes.

El hilo principal del servidor acepta conexiones. Un hilo por jugador recibe sus
peticiones. Un `threading.RLock` protege el diccionario de clientes, la evaluación,
el cambio de ronda y el envío de respuestas. Así, dos aciertos de una misma ronda
solo producen una victoria. También impide mezclar bytes de envíos concurrentes.
Las operaciones de red tienen timeout: un envío bloqueado termina con la retirada
del cliente; un timeout de recepción permite seguir esperando a un jugador inactivo.

El cliente tiene un hilo receptor y utiliza el hilo principal para `input()`.
Por eso puede recibir la victoria de otro jugador mientras está escribiendo.
El estado local de ronda también se protege con un bloqueo. `Event` señala la
bienvenida y el fin de conexión. Se utiliza `shutdown()` antes de `close()` para
despertar las lecturas pendientes y permitir terminar los hilos.

Los mensajes de victoria se envían recorriendo las conexiones TCP: es una difusión
de la aplicación, no un broadcast IP. Los envíos se realizan bajo el bloqueo para
preservar su orden. Este diseño facilita una práctica de pocos jugadores; un
servidor de gran escala necesitaría colas de salida y límites de conexiones para
que muchos clientes lentos no retrasaran el resto.

## Protocolo de aplicación

Cada mensaje es un objeto JSON codificado en UTF-8, terminado con `\n`. El tamaño
máximo es 4096 bytes, incluido el delimitador. TCP transporta un flujo de bytes:
un `recv()` puede contener parte de un mensaje o varios mensajes juntos.
`protocolo.recibir()` acumula bytes, separa por saltos de línea y después decodifica
UTF-8, incluso cuando un carácter ocupa varios bytes repartidos entre lecturas.

Ejemplo de intento del cliente:

```json
{"tipo": "intento", "numero": 50, "ronda": 1}
```

Ejemplo de pista privada:

```json
{"tipo": "pista", "texto": "Más bajo", "ronda": 1}
```

Ejemplo de victoria global, con la nueva ronda en `ronda`:

```json
{"tipo": "victoria", "texto": "¡Jugador 1 ha ganado! El número era 42. Comienza la ronda 2 (1 a 100).", "ronda": 2, "ganador": "Jugador 1", "numero": 42, "ronda_ganada": 1}
```

| Dirección | Tipo | Uso |
| --- | --- | --- |
| Servidor → cliente | `bienvenida` | Reglas, identificador `jugador` y ronda actual |
| Cliente → servidor | `intento` | `numero` entero de 1 a 100 y `ronda` entera |
| Servidor → cliente | `pista` | Más alto o más bajo, solo al autor del intento |
| Servidor → todos | `victoria` | Ganador, número descubierto y nueva ronda |
| Servidor → cliente | `error` | Petición inválida o intento de una ronda anterior |
| Cliente → servidor | `salir` | Solicitud de desconexión |
| Servidor → cliente | `despedida` | Confirmación de salida |
| Servidor → cliente | `cierre` | Apagado del servidor |

Todas las respuestas incluyen `tipo`, `texto` y `ronda`. El servidor rechaza
números fuera del intervalo, valores no enteros, tipos desconocidos y rondas
obsoletas sin detener el juego. Una petición con una ronda antigua recibe la
ronda actual para que el siguiente intento se pueda corregir. Un mensaje que no
sea JSON válido, exceda el límite o no sea un objeto provoca error y desconexión.
Una desconexión abrupta elimina la conexión sin detener las de los demás jugadores.

## Conceptos del resultado de aprendizaje 3

Un socket es un extremo de comunicación. En esta práctica se identifica por una
dirección IP y un puerto. El socket de escucha acepta conexiones; los sockets de
sesión intercambian datos. Se ha elegido TCP porque interesa recibir los mensajes
en orden y detectar la pérdida de una conexión. Una conexión TCP no sustituye
la validación de los mensajes ni confirma por sí sola que la aplicación los procesó.

Otros tipos son los sockets de datagramas (`SOCK_DGRAM`, normalmente UDP), que
preservan datagramas pero no garantizan entrega ni orden, y los sockets locales
(`AF_UNIX`), para comunicación entre procesos del mismo equipo cuando el sistema
los admite. El juego no necesita UDP ni sockets locales.

Entre los modelos distribuidos habituales están cliente-servidor, entre iguales
(P2P) y publicación/suscripción. Aquí se aplica cliente-servidor con peticiones y
respuestas privadas, además de notificaciones iniciadas por el servidor a todos
los participantes. No hay un intermediario de publicación/suscripción ni clientes
que asuman el papel de árbitro.

| Criterio | Evidencia en el proyecto |
| --- | --- |
| a) Escenarios de red | Jugadores en procesos o equipos distintos comparten una partida |
| b) Roles | Servidor árbitro; clientes reciben avisos y envían intentos |
| c) Librerías y mecanismos | `socket`, `threading`, `json`; `argparse`, `random` y `logging` como apoyo |
| d) Socket, tipos y características | Explicación de IPv4, TCP, UDP, sockets locales y flujo de bytes |
| e) Cliente con sockets | `cliente.py`: conexión, envío y recepción |
| f) Servidor y verificación | `servidor.py` y pruebas de integración en `test_juego.py` |
| g)–h) Intercambio de información | Protocolo JSON UTF-8 con intentos, pistas y avisos globales |
| i) Simultaneidad con hilos | Hilo por cliente, hilo receptor, bloqueo y prueba de aciertos simultáneos |
| j) Modelos distribuidos | Comparación y justificación del modelo cliente-servidor |
| k) Depuración y documentación | Logs, validación, pruebas automatizadas y esta guía |

En el enunciado, g) y h) son las dos partes de «Se han desarrollado aplicaciones
que utilizan sockets para intercambiar información»; se tratan como un criterio.

## Verificar y depurar

Desde esta carpeta:

```powershell
python -B -m unittest -v test_juego
```

Las pruebas levantan un servidor en un puerto local libre y conectan clientes TCP
reales. Sustituyen el generador aleatorio por el número 42 exclusivamente durante
la prueba. Comprueban pistas privadas, victoria global, continuidad de rondas,
rechazo de entradas inválidas, fragmentación y agrupación de mensajes, aciertos
simultáneos, salida voluntaria, desconexión abrupta, mensajes malformados y apagado.
No necesitan un servidor abierto previamente y cierran sockets e hilos al terminar.

Para una demostración manual, abre dos clientes, envía valores bajos y altos,
acota el número con las pistas y observa la victoria en ambas terminales. Cierra
uno de golpe y sigue jugando desde el otro. Apaga el servidor y observa el aviso.
Repite desde otro equipo para verificar el escenario de red local: las pruebas
automatizadas comprueban loopback, no el cortafuegos ni la red física.

Verificación realizada el 29/11/2026 en Windows con Python 3.13.13: **8 pruebas
superadas**, incluida la ejecución del cliente de consola como proceso independiente
contra el servidor real. Para repetirla, utiliza el comando de pruebas indicado arriba.

El servidor registra conexiones, desconexiones, errores de protocolo y ganadores
en consola, sin mostrar el secreto de una ronda activa. Si el puerto está ocupado,
cierra el servidor anterior o usa otro `--puerto` en ambos programas. Un error de
conexión suele indicar servidor apagado, IP/puerto incorrectos o bloqueo de red.

El alcance es una práctica en una red de confianza: no implementa cifrado,
autenticación, persistencia ni protección frente a abuso. Al reiniciar el servidor,
se pierde la partida y los clientes deben volver a conectarse.
