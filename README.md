# 🌱 Almanaque de la granja

Guía de juego en español para Stardew Valley (versión 1.6), pensada para tenerla en el móvil mientras juegas. Le dices en qué día estás y te dice **qué hacer hoy, qué plantar, qué hacer con cada objeto y a quién regalar**. Herramienta de aficionado, sin relación con ConcernedApe.

**Abrir e instalar:** https://carlosmera10.github.io/valley/
- **Android (Chrome):** menú ⋮ → *Añadir a pantalla de inicio* → *Instalar*.
- **Ordenador (Chrome o Edge):** icono de instalar, a la derecha de la barra de direcciones.

## Qué hace
- **Hoy:** tareas del día según fecha, tiempo, dinero y lo que has apuntado. **Dormir ▶** pasa al día siguiente (con opción de deshacer).
- **Objetos:** busca cualquier cosa y mira si conviene guardarla, venderla, transformarla, regalarla o donarla.
- **Vecinos:** con quién compensa hacerse amigo, qué dan, qué les gusta y cuándo cumplen años. Lleva la cuenta de corazones y regalos.
- **Guía:** consejos del momento, ruta de la partida, en qué gastar, máquinas, animales, profesiones y errores.
- **Cultivos, Pesca, Lotes y Mi granja** (en «Más»): beneficio por día, avisos de cosecha, peces que salen hoy, centro cívico, metas y lista de la compra.
- **Dónde mirar** (en «Más» y en los enlaces «¿Dónde lo veo?»): en qué menú del juego está cada dato que se apunta.
- **Nombres en inglés:** cada objeto, pez, animal, máquina, edificio, lugar y lote lleva al lado su nombre en el juego. Objetos busca en los dos idiomas y la Guía tiene un Diccionario.
- **Atajos del icono:** mantén pulsado el icono para ir directo a Objetos, Vecinos, Cultivos o Pesca.
- Funciona sin conexión. El botón Atrás de Android cierra la ficha abierta, vuelve a Hoy y después sale.

## Datos
- Se guardan en el dispositivo (localStorage, clave `valley_v1`).
- **Sincronización opcional** entre móvil y ordenador en Ajustes, con un Gist secreto cifrado (AES-256), como en Hábitos y Vacaciones. Vale el mismo token (permiso *Gists: Read and write*). Gana la copia más reciente; si los dos dispositivos cambiaron a la vez, la otra se puede recuperar en Ajustes.
- **Copia de seguridad** en archivo, también en Ajustes.

## Seguridad
- **Nada de fuera se pinta como HTML.** Todo lo que entra (partida, copia, GitHub, almacenamiento, dirección) pasa por `limpia.js`, que solo deja campos conocidos y textos sin `< > " &`.
- **Política de seguridad (CSP)** en `index.html`: solo se ejecutan scripts de la carpeta `/valley/` (ni siquiera los de tus otras apps del mismo dominio) y solo se conecta con `api.github.com` y `gist.githubusercontent.com`. Si algún día cambias la dirección de la app, cambia también esa línea.
- **Almacenamiento:** solo usa claves que empiezan por `valley_` y la base de datos `valley_llave`. Para el botón «Usar ese token» mira el nombre de las claves de tus otras apps y, solo al pulsarlo, toma el token de GitHub de su configuración de sincronización. Nunca lee nada más de otras apps.
- **Contraseña de sincronización:** no se guarda. Se convierte en una llave que el navegador usa pero no deja copiar.
- **Huellas SHA-256:** cada script y la hoja de estilos llevan su huella (`integrity`). Después de cambiar cualquier `.js` o `estilos.css`, ejecuta `python3 pruebas/huellas.py` y sube el número de `CACHE` en `sw.js`; si no, el navegador no carga el archivo.
- **Marcos:** `marco.js`, el primer script de la cabecera, oculta la app si otra web la mete dentro de un marco.
- **Pruebas automáticas:** `python3 pruebas/seguridad.py` (ataques, con y sin CSP) y `python3 pruebas/uso.py` (uso diario, lotes y sincronización). Necesitan `pip install playwright` y `python -m playwright install chromium`. GitHub las pasa solas en cada cambio (pestaña *Actions*).

## Archivos
- `index.html`, `estilos.css`: página y diseño (el diseño de móvil está al final de `estilos.css`).
- `app.js`: estado, consejos, vistas y eventos. `inicio.js`: Ajustes, menú «Más», instalación y arranque. `sync.js`: sincronización.
- `limpia.js`: limpieza de todo lo que llega de fuera.
- `datos.js`: datos del juego. `guia.js`: textos de los consejos. `escena.js`: la granja pixelada de la cabecera (dibujo propio).
- `ingles.js`: diccionario y función que añade el inglés a los textos. `donde.js`: sección «Dónde mirar».
- `sw.js`: funcionamiento sin conexión. Si cambias archivos, sube el número de `CACHE`.
- `fuentes/`: Jersey 15 y Nunito Sans (licencia SIL OFL, en `LICENCIAS.txt`).

Parte de los datos procede del paquete [`stardew-valley-data`](https://www.npmjs.com/package/stardew-valley-data) (MIT, © 2026 Christopher Pezza).
