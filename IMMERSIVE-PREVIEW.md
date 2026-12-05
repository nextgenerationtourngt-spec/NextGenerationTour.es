# NGT — Immersive Experience / laboratorio

Esta rama es una propuesta independiente de la web de producción. No fusionar en main ni cambiar el origen de GitHub Pages sin revisar y aprobar la dirección visual.

## Dirección artística
- Material principal: basalto oscuro, metal mate e incrustaciones geométricas.
- Paleta de marca: #89226E (morado oscuro), #A952AA (morado secundario), #1CB4EF (cian), #93DDED (luz fría). No se utiliza rosa neón.
- Narrativa: Origen → expansión → interacción → umbral → universos → creación → conexión.
- Un mundo 3D persistente se transforma con el scroll natural, sin bloquear el desplazamiento ni sustituir el contenido HTML. La escena es procedural y no pretende representar un monumento real.

## Código
- assets/immersive/experience.css — dirección visual, responsive, microinteracciones y accesibilidad.
- assets/immersive/experience.js — Three.js 0.170.0, materiales PBR procedurales, sombras, iluminación, partículas, shader de portal y cámara con ocho fotogramas clave.
- index.html y en/, de/, fr/ — portadas originales con la capa adicional. Se conservan formularios, catálogo, imágenes, enlaces, traducciones y metadatos. Las páginas secundarias mantienen su estilo anterior.
- tools/validate-immersive.mjs — comprobaciones de navegador y capturas.
- .github/workflows/immersive-preview.yml — pruebas en GitHub Actions; no despliega producción.

## Abrir localmente
Clonar esta rama, o descargar su ZIP y descomprimir. Desde la raíz del sitio ejecutar:
```sh
python -m http.server 8000
```
Abrir http://localhost:8000/ en Chrome/Edge. Three.js se incluye localmente en assets/immersive/vendor; la escena 3D no necesita CDN. Las fuentes web pueden requerir conexión. No abrir con file:// porque los recursos del sitio usan rutas absolutas. No introducir información personal ni enviar consultas durante las pruebas: el formulario conserva el destinatario y servicio reales.

## Validación
La acción de GitHub genera capturas de portada, umbral y catálogo para escritorio y móvil si consigue inicializar WebGL. También verifica las otras tres portadas con movimiento reducido. Se puede descargar el artefacto desde la ejecución. No sustituye mediciones de FPS en hardware real.

## Antes de publicar
- Revisar visualmente escritorio y móvil, velocidad, contraste y navegación completa.
- Sustituir la escultura procedural por un modelo GLB y texturas fotográficas/PBR propias si se requiere fidelidad cinematográfica comparable a Igloo.
- Three.js ya está empaquetado localmente; verificar fallos de WebGL y rendimiento en dispositivos reales.
- Revisar consistencia visual de páginas secundarias y probar el formulario con permiso.
- Fusionar solamente tras aprobación explícita.
