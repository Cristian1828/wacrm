---
version: 1
slug: "src-components-inbox-conversation-list-tsx"
primary_target: "src/components/inbox/conversation-list.tsx"
related_targets: ["src/app/(dashboard)/inbox/page.tsx","src/app/globals.css"]
---

# Surface brief: Bandeja (inbox) y armazón de wacrm

Mode: Operate. Visitor: el dueño, solo, en el celular (390 px), en ráfagas de segundos. Task: ver quién escribió y no ha sido atendido; responder si hace falta. Constraints: no tocar datos ni funciones; conservar negrita/cursiva de WhatsApp, enlaces clicables, respuestas rápidas con imagen. Claro y oscuro son iguales en rango. Unresolved: ninguna.

## Direction contract

THESIS: La bandeja es un tablero de salidas: filas en columnas fijas ordenadas por quién espera, y lo que espera se enciende. Rechaza la lista de chat genérica donde un punto azul pequeño es todo lo que distingue un no leído.

OWN-WORLD: Placas negras mate con tipo blanco, marco de acero como suelo, lámpara ámbar para lo que espera, rojo apagado para lo fallido. Display en condensada (Barlow Condensed, mayúsculas con tracking) para nombres, encabezados y placas de tiempo; cuerpo en Inter. Modo claro: la estación a plena luz, suelo gris acero cálido y papel, las placas de tiempo siguen siendo negras y la lámpara ámbar se mantiene; el texto de acento ámbar usa un tono oscuro para cumplir contraste.

STORY: El dueño abre la app y sin leer nada entiende cuántos esperan (cabecera y pestaña), quién (nombre y mensaje), cuánto llevan (placas de tiempo) y toca la fila. Lo respondido baja y se calla.

FIRST VIEWPORT: En 390x844: cabecera de la app con el título y el contador lámpara "N esperan"; buscador; fila de filtros desplazable con "Todas" activo por defecto (los no leídos van siempre arriba de todos modos, así que no hace falta que "Sin leer" sea el filtro inicial) y contadores vivos en "Sin leer" y "Esperan respuesta"; encabezado fijo "SIN LEER n"; filas sin leer con punto-lámpara, avatar, nombre en condensada y mensaje, placas de tiempo ámbar y contador; encabezado "LEÍDOS" con filas apagadas (placas con contorno); barra inferior de 4 pestañas (Bandeja con contador y barra lámpara activa, Avisos, Contactos, Más). Toda la fila es el botón (mínimo 76 px). Adaptado respecto al boceto: no hay columnas rotuladas "Cliente / Espera" ni reloj de placas en la cabecera.

FORM: Tablero de Salidas (signals-instruments-split-flap-concourse), challenger competitivo elegido por el usuario; seed: f53898d94171c6ea.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
