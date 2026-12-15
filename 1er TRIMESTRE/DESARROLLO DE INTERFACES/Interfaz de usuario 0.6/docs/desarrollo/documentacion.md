# Cómo se genera esta documentación

## Herramienta elegida: MkDocs con Material

La documentación de usuario se escribe en **Markdown** y se genera con **[MkDocs](https://www.mkdocs.org/)** y el tema **[Material for MkDocs](https://squidfunk.github.io/mkdocs-material/)**.

| Necesidad | Cómo la cubre MkDocs Material |
|---|---|
| Ayuda HTML navegable con índice | Menú lateral, índice de cada página, enlaces internos comprobados al generar |
| Buscador | Búsqueda en el navegador, sin servidor, con soporte de español |
| Funciona sin Internet junto a la app | Sitio estático en `ayuda/`; fuentes del sistema (`font: false`) y sin CDN |
| Accesibilidad | Tema con navegación por teclado, enlace «saltar al contenido», modo claro/oscuro y contraste adecuado |
| PDF del manual | Complemento `print-site`: una página imprimible con portada e índice que se convierte en PDF |
| Fácil de mantener | Markdown en el mismo repositorio que el código; revisión con Git |
| Publicación automática | Se genera con un comando y se publica con GitHub Actions en GitHub Pages |

### Alternativas consideradas

| Herramienta | Por qué no |
|---|---|
| **JSDoc** solo | Es para código, no para manuales de usuario. Se usa para la [referencia del código](codigo.md) |
| **Docusaurus** | Necesita React y una compilación pesada para un proyecto sin *frameworks* |
| **Sphinx** | Pensado para reStructuredText y Python; más configuración para el mismo resultado |
| **HelpNDoc / Help+Manual** | Editores visuales con licencia y formato propio, difíciles de versionar en Git |
| **Páginas HTML a mano** | Sin buscador, índice ni comprobación de enlaces; muy costoso de mantener |

## Fuente única, varios formatos

Todo se escribe **una sola vez** en `docs/` y se generan cinco salidas:

```text
                     ┌──► ayuda/                 sitio HTML (MkDocs)
docs/*.md ───────────┼──► ayuda/print_page/ ──► docs/descargas/manual-alfredo.pdf
                     └──► data/ayuda.json        ayuda contextual de la app (F1)
data/ayuda-campos.json ──► notas de los formularios + tablas de «Campos y validaciones»
data/recorridos.json   ──► recorridos guiados + página «Recorridos guiados»
js/*.js (JSDoc)        ──► docs/codigo/          referencia del código
docs/api/openapi.yaml  ──► Swagger UI            referencia de la API
```

### Ayuda contextual desde el manual

Cada página del manual de usuario indica en su cabecera la pantalla a la que corresponde, y marca el fragmento que se mostrará en el panel de ayuda:

```markdown
---
pantalla: clientes
---
# Clientes

<!-- ayuda:inicio -->
Guarda los datos de contacto y facturación de tus clientes…
<!-- ayuda:fin -->
```

`scripts/generar-ayuda.mjs` convierte ese fragmento a HTML, añade el enlace a la página completa y lo guarda en `data/ayuda.json`. También extrae los apartados de todas las páginas para el **buscador del panel de ayuda**. Así, el texto de la ayuda dentro de la aplicación y el del manual nunca se contradicen.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run docs` | Todo lo siguiente, en orden |
| `npm run docs:ayuda` | `data/ayuda.json` y las tablas generadas de `docs/_generado/` |
| `npm run docs:codigo` | Referencia JSDoc en `docs/codigo/` |
| `npm run docs:diagramas` | `docs/img/modelo-er.svg` desde el código Mermaid |
| `npm run docs:sitio` | Sitio en `ayuda/` (MkDocs en modo estricto: un enlace roto detiene la generación) |
| `npm run docs:pdf` | `manual-alfredo.pdf` con Chrome sin interfaz |
| `npm run docs:capturas` | Vuelve a hacer todas las capturas de pantalla con datos de ejemplo |
| `npm run docs:servir` | Vista previa con recarga automática en `http://127.0.0.1:8000` |

Las capturas no se incluyen en `npm run docs` porque solo hay que repetirlas cuando cambia la interfaz.

Requisitos: Node.js, Python con `requirements-docs.txt` en `.venv` y Google Chrome o Microsoft Edge (para el PDF, las capturas y el diagrama).

## Publicación automática

El flujo `.github/workflows/documentacion-alfredo.yml` del repositorio:

1. Se ejecuta al subir cambios en la carpeta de la aplicación.
2. Instala Node.js y Python, ejecuta las pruebas y genera la ayuda, la referencia JSDoc y el sitio.
3. Publica `ayuda/` en **GitHub Pages**.

Para activarlo, en GitHub: **Settings → Pages → Source: GitHub Actions**.

## Estructura de `docs/`

```text
docs/
├── index.md, guia-rapida.md, faq.md, accesibilidad.md, descargas.md
├── tutoriales/      tutorial paso a paso y recorridos guiados
├── usuario/         manual de usuario (una página por pantalla)
├── referencia/      pantallas, campos, atajos y mensajes
├── datos/           modelo entidad-relación y almacenamiento
├── admin/           instalación, configuración, administración y problemas
├── desarrollo/      arquitectura, API, código y esta página
├── api/             openapi.yaml y Swagger UI
├── img/             logotipo, diagrama y capturas
├── codigo/          (generado) referencia JSDoc
├── _generado/       (generado) tablas incluidas en las páginas
└── _plantillas/     portada del PDF
```

## Guía de estilo

- Segunda persona y tono directo: «Pulsa **Guardar**».
- Los nombres de botones y campos, en **negrita** y tal como aparecen en pantalla.
- Las teclas con la sintaxis `++f1++`, que se ve como ++f1++.
- Procedimientos en **pasos numerados** y con el **resultado esperado** al final.
- Cada captura lleva un texto alternativo que describe lo que muestra.
