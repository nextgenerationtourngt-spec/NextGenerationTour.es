# Origen — Runas fundacionales

Ejecutar `ABRIR-ORIGEN.cmd` desde la raíz. Puerto 8020.

- Nueve sectores del portal de misión, cada uno con una runa fundacional distinta reconstruida en curvas, surco geométrico y emisión interior. No hay texto ni definiciones añadidas al portal.
- Cuatro círculos del suelo tallados en una superficie continua; profundidad de surco 0,072 unidades de escena, emisión localizada en el fondo. No hay anillos superpuestos.
- Roca principal elevada 0,50 unidades; título más bajo en escritorio y CTA alineado a la izquierda. Arcos sueltos sobre las columnas eliminados; seis piedras distribuidas en arcos laterales del portal.
- La superficie superior de la isla se reconstruye provisionalmente con los modelos locales Rock Face 01 y Rock Face 02, de Poly Haven (CC0). La geometría de soporte se ha estrechado para retirar las repisas negras.

## Modelo seleccionado pendiente de incorporación
El archivo de Rocky Coastal Cliff Photoscan (Blendkit) no se pudo descargar en el entorno de edición. No está incluido en el ZIP. Fuente: https://www.blenderkit.com/asset-gallery-detail/3ca9c4c1-e174-4a83-beec-5bf9e3e56988/.
Para probar el modelo seleccionado, exportar desde Blender como GLB con materiales y texturas incrustados, previamente optimizados; guardar en `assets/immersive/media/rocky-coastal-cliff.glb` y abrir `http://127.0.0.1:8020/origin-preview/?motion=1&cliff=1`. Se ajusta automáticamente a la base superior, pero puede necesitar ajuste de orientación y escala según la exportación. Si falla la carga se conservan los escaneos provisionales. Revisar los términos de licencia antes de distribuir el recurso.

## Validación
`node validate-art.mjs` y `node validate-runes.mjs` verifican atributos finitos, índices, nueve motivos distintos, profundidad y emisión de los cuatro círculos en escritorio y móvil. Sintaxis JS verificada. Cámara, fragmentación y HTML de la versión anterior comparados sin cambios. No se ha validado visualmente el render WebGL ni el rendimiento final.

## Ampliación: viaje al museo (puerto 8020)
El recorrido anterior se mantiene. Tras la misión: giro del anillo al avanzar, aproximación al portal, vórtice procedural, ensamblaje de las gafas en piezas 3D, acercamiento a la cámara y salto cósmico hacia una galería tridimensional. Las siete experiencias proceden del catálogo web existente. Las tarjetas tienen áreas seleccionables mediante teclado o puntero; en pantallas pequeñas hay navegación lateral. Al seguir bajando sin seleccionar se elige una experiencia al azar evitando la última elección; al regresar al catálogo se puede seleccionar otra. Las transformaciones son visualizaciones conceptuales (no ejecutan las aplicaciones Unity). La galería, las gafas y las texturas de mármol son reconstrucciones 3D procedurales, no escaneos de un museo o un dispositivo específico. El modelo Rocky Coastal Cliff sigue pendiente. Los recursos del catálogo existentes se reutilizan.

Validación: `node origin-preview/validate-journey.mjs`, `node origin-preview/validate-runes.mjs`, `node origin-preview/validate-art.mjs`, sintaxis de módulos y verificación de recursos. El test del viaje simula el DOM, no ejecuta WebGL. Chromium impide abrir el servidor local (ERR_BLOCKED_BY_ADMINISTRATOR), por lo que el resultado visual y FPS no se han comprobado.

## Viaje revisado (8021)
- Vórtice procedural compartido entre el portal y la transición, sin destello de color; zoom hasta atravesar el centro.
- Visor recreado en 3D inspirado en Meta Quest 3 (no es CAD oficial): piezas animadas por scroll, frontal con tres sensores, ópticas, tejido, interfaz facial y correas. No necesita servicios externos.
- Museo y siete variantes: imágenes conceptuales fotorrealistas generadas para esta revisión, recortadas de una composición común; versión batalla compuesta con figuras de piratas. No son fotografías de un museo existente. Resolución nativa de cada recorte aproximadamente 590 × 332, reescalada para distribución. Las tarjetas utilizan el catálogo original.
- Validación: `node validate-journey.mjs`. El render WebGL no pudo verificarse en el navegador del entorno (ERR_BLOCKED_BY_ADMINISTRATOR).

## Revisión 3 (8022) — módulo activo corregido
- `origin-preview/journey-extension.js` sustituye la Quest 3 por siete componentes fotográficos independientes del visor negro Meta VR Glasses de la referencia facilitada. Son superficies texturizadas con profundidad (2.5D), no un CAD oficial ni un modelo completo de 360°. Animación reversible de ensamblaje y aproximación al rostro.
- Ocho fondos del museo reescalados a 3840 × 2155 desde las imágenes originales de la revisión cinematográfica, con realce de nitidez. No son imágenes de resolución nativa 4K.
- Los clics de selección y regreso se dirigen al tramo activo, sincronizan el progreso y evitan la reselección involuntaria. El test de DOM simulado verifica la selección manual, el regreso y la selección aleatoria.
- El lanzador usa el puerto 8022 y la URL v=3. La vista WebGL sigue sin comprobarse: Chromium devuelve ERR_BLOCKED_BY_ADMINISTRATOR.
