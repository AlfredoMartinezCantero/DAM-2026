# jocarsa | plantillas

PHP 8+ con PDO SQLite. El frontend lee plantillas.json mediante fetch. La base incluye las 48 plantillas originales. Administración protegida por contraseña de entorno y CSRF. SQLite es la fuente de verdad; Regenerar JSON permite recuperar una publicación fallida. No editar el JSON manualmente.

## Apache Ubuntu

Instalar `sudo apt install apache2 php libapache2-mod-php php-sqlite3`.
Copiar la carpeta a /var/www/html/biblioteca. Configurar en /etc/apache2/conf-available/biblioteca.conf (sin VirtualHost):

```apache
<Directory /var/www/html/biblioteca>
    SetEnv BIBLIOTECA_ADMIN_PASSWORD "CAMBIAR_POR_CLAVE_LARGA"
</Directory>
<Directory /var/www/html/biblioteca/datos>
    Require all denied
</Directory>
```

Ejecutar `sudo a2enmod env`, `sudo a2enconf biblioteca`, `sudo apache2ctl configtest`, `sudo systemctl reload apache2`.
Dar permisos de escritura al usuario Apache sobre la carpeta de publicación y datos: `sudo chown www-data:www-data /var/www/html/biblioteca /var/www/html/biblioteca/datos /var/www/html/biblioteca/datos/biblioteca.sqlite`. Mantener los archivos PHP/JS/CSS propiedad de root. Para producción, es preferible separar la carpeta de publicación escribible y situar SQLite fuera del document root. Usar HTTPS y una contraseña fuerte.

Abrir http://localhost/biblioteca/ y http://localhost/biblioteca/admin.php. El frontend necesita HTTP, no file://. No hay dependencias JS externas. La publicación es atómica a nivel de archivo mediante rename, no una transacción distribuida entre SQLite y el JSON.

Los controles de Animaciones permiten ajustar la duración del dibujo (ms) y la velocidad write-on (caracteres/s). El administrador sigue accesible directamente en admin.php, sin enlace público.
