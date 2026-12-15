<!-- Generado por scripts/generar-ayuda.mjs: no editar. -->
| Campo | Control | Obligatorio | Restricciones | Ayuda en pantalla |
|---|---|---|---|---|
| **ID** | Automático | — | mín. 0; entero | Lo asigna la aplicación |
| Nombre | Texto | Sí | — | Obligatorio. Nombre de pila; los apellidos van en su propio campo. |
| Apellidos | Texto | No | — |  |
| Correo electrónico | Email | Sí | formato email | Obligatorio. Formato nombre@dominio.es; se comprueba al guardar. |
| Teléfono | Teléfono | No | — | Los números españoles de 9 cifras se agrupan solos (612 345 678). Admite el prefijo +34. |
| Empresa | Texto | No | — | Opcional. Se usa como filtro en la lista de clientes. |
| Fecha de nacimiento | Fecha | No | — |  |
| Número de empleados | Número | No | mín. 0; entero |  |
| Facturación anual | Número | No | mín. 0; paso 0,01 | Importe en euros, con hasta dos decimales. |
| Página web | URL | No | http:// o https:// | Dirección completa que empiece por http:// o https://. |
| Tipo de cliente | Desplegable | No | Particular / Autónomo / Empresa / Administración |  |
| Cliente activo | Casilla | No | por defecto: sí | Desmárcalo para conservar el historial de un cliente con el que ya no trabajas. |
| Observaciones | Texto largo | No | — |  |
