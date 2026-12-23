# Catálogo de Hot Wheels de Teo y Nico

App web instalable (PWA) en HTML, CSS y JavaScript, sin compilación.

| Archivo | Para qué sirve |
|---|---|
| `catalogo.json` | Los 107 coches iniciales |
| `img/` | Fotos cuadradas con fondo (`cNNN-1.webp` es la portada) y pegatinas sin fondo (`-m`) |
| `config.js` | Claves del proyecto de Firebase. Vacío: modo de prueba en un solo dispositivo |
| `firestore.rules` | Reglas de seguridad: solo entra quien tiene el código de la familia |
| `datos.js` | Guardar, leer y sincronizar |
| `pegatina.js` | Prepara las fotos nuevas en el propio móvil: cuadrada con fondo y pegatina para la portada |
| `sw.js` | Uso sin conexión. Al cambiar archivos, sube la versión de `V` |

Firebase guarda solo los cambios y los coches nuevos; el catálogo inicial va con la app.
