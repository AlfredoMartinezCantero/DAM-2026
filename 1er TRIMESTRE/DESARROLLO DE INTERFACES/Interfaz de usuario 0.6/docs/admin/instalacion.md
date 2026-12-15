# Instalación

Alfredo es una aplicación web que se ejecuta en tu propio equipo. Un pequeño servidor de Node.js sirve las páginas y hace de puente con el asistente. No necesita base de datos ni conexión a Internet.

## Requisitos

| Componente | Versión | Para qué |
|---|---|---|
| [Node.js](https://nodejs.org/) | 20.19 o posterior, 22.13 o posterior, o 24 y siguientes | Servidor local (`npm start`) y pruebas |
| Navegador | Chrome, Edge, Firefox o Safari actuales | Usar la aplicación |
| [Ollama](https://ollama.com/) *(opcional)* | Cualquiera reciente, con el modelo `phi4-mini:latest` | Asistente IA |
| [Python](https://www.python.org/) *(solo para regenerar la ayuda)* | 3.10 o posterior | MkDocs |

Espacio en disco: unos 5 MB para la aplicación; unos 200 MB si instalas las dependencias de desarrollo (`node_modules`).

## Instalar y arrancar

1. Copia la carpeta `Interfaz de usuario 0.6` en tu equipo (o clona el repositorio).
2. Abre una terminal **en esa carpeta**.
3. Arranca el servidor:

    ```powershell
    npm start
    ```

    Debe aparecer `Alfredo: http://127.0.0.1:8766`.

4. Abre **<http://127.0.0.1:8766>** en el navegador. Verás la pantalla **Resumen**.

!!! tip "PowerShell bloquea npm"
    Si aparece un error sobre `npm.ps1` y la ejecución de scripts, usa `npm.cmd start` en lugar de `npm start`.

Para usar la aplicación **no hace falta** `npm install`: el servidor no tiene dependencias y las librerías de informes ya están copiadas en `lib/`. Esta ayuda ya está generada en `ayuda/`.

!!! warning "No abras `index.html` con doble clic"
    La aplicación carga sus datos con `fetch`, que no funciona con direcciones `file://`. Ábrela siempre a través del servidor.

## Comprobar la instalación

| Comprobación | Resultado esperado |
|---|---|
| Abrir <http://127.0.0.1:8766> | Pantalla Resumen con indicadores |
| Abrir <http://127.0.0.1:8766/ayuda/> | Esta documentación |
| Pulsar ++f1++ en la aplicación | Panel de ayuda de la pantalla actual |
| **Informes → Generar informe** | Vista previa del PDF |
| **Asistente IA → escribir «hola»** | Respuesta del modelo (solo con Ollama en marcha) |

## Instalación para desarrollo

Necesaria solo para ejecutar las pruebas, actualizar las librerías o regenerar la documentación.

```powershell
npm ci                      # dependencias exactas de package-lock.json
npm test                    # pruebas automáticas
npm run lib                 # copia pdfmake, Chart.js, SheetJS y Swagger UI a lib/
```

Para regenerar la documentación también necesitas el entorno de Python:

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements-docs.txt
npm run docs
```

El proceso completo se explica en [Cómo se genera esta documentación](../desarrollo/documentacion.md).

## Instalar en un servidor web

Alfredo puede publicarse como sitio estático (Apache de XAMPP, Nginx, GitHub Pages…) copiando la carpeta completa. La gestión de clientes, productos, pedidos e informes funciona igual. El asistente necesita además:

- PHP 8 con la extensión **cURL** activada, que ejecuta `api/chat.php`, y
- Ollama en el mismo servidor.

Detalles en [Configuración](configuracion.md#servidor-web-con-php).

## Desinstalar

1. Detén el servidor con ++ctrl+c++ en la terminal.
2. Si quieres conservar los datos, descarga antes una [copia de seguridad](administracion.md#hacer-una-copia-de-seguridad).
3. Borra la carpeta de la aplicación.
4. Borra los datos del navegador: **Configuración → Restablecer datos iniciales**, o elimina los datos del sitio `127.0.0.1:8766` en la configuración de privacidad del navegador.
