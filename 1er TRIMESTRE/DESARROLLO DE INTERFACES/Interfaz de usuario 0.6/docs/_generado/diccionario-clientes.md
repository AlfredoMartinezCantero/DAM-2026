<!-- Generado por scripts/generar-ayuda.mjs: no editar. -->
| Campo | Tipo JSON | Obligatorio | Restricciones | Descripción |
|---|---|---|---|---|
| `id` | entero | Sí | Clave primaria, única, mayor que 0 | Identificador |
| `nombre` | texto | Sí | — | Nombre. Obligatorio. Nombre de pila; los apellidos van en su propio campo. |
| `apellidos` | texto | No | — | Apellidos |
| `email` | texto | Sí | formato email | Correo electrónico. Obligatorio. Formato nombre@dominio.es; se comprueba al guardar. |
| `telefono` | texto | No | — | Teléfono. Los números españoles de 9 cifras se agrupan solos (612 345 678). Admite el prefijo +34. |
| `empresa` | texto | No | — | Empresa. Opcional. Se usa como filtro en la lista de clientes. |
| `fecha_nacimiento` | texto `AAAA-MM-DD` | No | — | Fecha de nacimiento |
| `numero_empleados` | entero | No | mín. 0; entero | Número de empleados |
| `facturacion` | número | No | mín. 0; paso 0,01 | Facturación anual. Importe en euros, con hasta dos decimales. |
| `web` | texto | No | http:// o https:// | Página web. Dirección completa que empiece por http:// o https://. |
| `tipo_cliente` | texto | No | Particular / Autónomo / Empresa / Administración | Tipo de cliente |
| `activo` | booleano | No | por defecto: sí | Cliente activo. Desmárcalo para conservar el historial de un cliente con el que ya no trabajas. |
| `observaciones` | texto | No | — | Observaciones |
