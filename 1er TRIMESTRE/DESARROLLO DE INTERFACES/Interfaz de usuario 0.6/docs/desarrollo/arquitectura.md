# Arquitectura

Alfredo es una aplicación de **una sola página** escrita en HTML, CSS y JavaScript sin *frameworks* ni paso de compilación. Un servidor de Node.js sin dependencias sirve los archivos y hace de puente con Ollama.

```text
┌──────────────────────── Navegador ────────────────────────┐
│ index.html                                                 │
│  ├─ js/componentes.js  núcleo: datos, formularios, foco,   │
│  │                     modal, panel lateral, AplicacionIU  │
│  ├─ js/pedidos.js      pedidos, líneas y preparación       │
│  ├─ js/vistas.js       tablas, resumen, tablero,           │
│  │                     configuración y copias              │
│  ├─ js/informes.js     informes (pdfmake, Chart.js, SheetJS)│
│  ├─ js/ayuda.js        ayuda contextual y recorridos       │
│  └─ js/chat.js         asistente y dictado de voz          │
│        │ fetch data/*.json         │ localStorage          │
└────────┼───────────────────────────┼──────────────────────┘
         ▼                           ▼
   servidor.cjs (127.0.0.1:8766)   Alfredo.iu.*.v1
         │ POST /api/chat.php
         ▼
   api/chat.cjs ──► Ollama (127.0.0.1:11434)
```

## Organización del código

Todos los scripts añaden sus clases al espacio de nombres global **`window.Alfredo.iu`** y se cargan en este orden: cada uno usa las clases de los anteriores.

| Archivo | Responsabilidad | Clases principales |
|---|---|---|
| `js/componentes.js` | Utilidades del DOM, carga de JSON, validación y guardado, componentes reutilizables y la aplicación | `OrigenDatos`, `ModuloDatos`, `AyudaCampos`, `FocoIU`, `ModalIU`, `DrawerIU`, `ToastIU`, `AplicacionIU` |
| `js/pedidos.js` | Reglas de pedidos: stock, reservas, totales y preparación | `ModuloPedidos`, `FormularioPedido`, `PanelPreparacionPedido` |
| `js/vistas.js` | Pantallas | `TablaIU`, `Analitica`, `TableroPreparacion`, `ConfiguracionIU`, `CopiaSeguridad` |
| `js/informes.js` | Informes | `DatosInforme`, `PlantillaPDF`, `GraficaInforme`, `ExportarInforme`, `InformesIU` |
| `js/ayuda.js` | Ayuda | `AyudaIU`, `RecorridoIU`, `BuscadorAyuda` |
| `js/chat.js` | Asistente | `ChatIU`, `DictadoIU` |
| `servidor.cjs` | Servidor estático y ruta del chat | — |
| `api/chat.cjs` · `api/chat.php` | Puente con Ollama (Node o PHP) | `crearChat` |

La referencia completa de cada clase y método está en [Referencia del código](codigo.md).

## Flujo de datos

1. `AplicacionIU.iniciar()` carga `data/*.json` con `OrigenDatos` y crea un `ModuloDatos` por colección.
2. Cada módulo lee su clave de `localStorage`; si existe y es válida, sustituye a los datos iniciales.
3. Las pantallas leen los registros de los módulos y nunca escriben en `localStorage` directamente.
4. Al guardar, el módulo valida **toda** la colección, la escribe y solo entonces actualiza la memoria. Si falla, no cambia nada.
5. `ModuloPedidos` amplía la validación: comprueba stock, disponibilidad y referencias, y calcula las reservas.

## Navegación y accesibilidad

- Cada pantalla es un fragmento de la URL (`#clientes`, `#informes`…). `cambiarModulo()` dibuja la pantalla en `#escenario`.
- `FocoIU` gestiona las capas: recorrido > ayuda > modal > panel lateral. La capa activa atrapa el foco con ++tab++ y el resto se marca `inert`.
- Al cerrar una capa, el foco vuelve al control que la abrió.

## Ayuda integrada

La ayuda de la aplicación sale de esta misma documentación ([fuente única](documentacion.md#fuente-unica-varios-formatos)):

| Archivo | Lo usa | Lo genera |
|---|---|---|
| `data/ayuda.json` | Panel de ayuda (++f1++): texto de cada pantalla y temas del buscador | `scripts/generar-ayuda.mjs` desde `docs/` |
| `data/ayuda-campos.json` | Notas bajo los campos y ayuda del campo activo | Se edita a mano; también genera las tablas de [Campos](../referencia/campos.md) |
| `data/recorridos.json` | Recorridos guiados | Se edita a mano; también genera [Recorridos](../tutoriales/recorridos.md) |

Los tres son **opcionales**: si faltan, la aplicación funciona y el panel indica que no hay ayuda específica.

## Pruebas

```powershell
npm test
```

Las pruebas (`tests/*.test.cjs`) usan el ejecutor de Node y jsdom. Cargan los scripts reales en un DOM simulado y comprueban reglas de datos, formularios, foco, informes, ayuda contextual, copias de seguridad, el API del chat y que la documentación cubre todas las pantallas y campos.
