# Materia Primordial — NGT (web experimental)
Rama independiente: immersive-experience. No Unity, no cambios en producción.
## Abrir
Descargar ZIP de esta rama, descomprimir y ejecutar ABRIR-WEB.cmd. Usa Python (py/python) o npx y el puerto 8011, enlazado únicamente a 127.0.0.1. Alternativamente: py -m http.server 8011 --bind 127.0.0.1 y http://127.0.0.1:8011/?motion=1.
## Arquitectura
Three.js r170, GLTFLoader y MeshoptDecoder incluidos localmente. WebGL renderiza un único paisaje mineral; la cámara recorre ocho anclajes interpolados desde la portada hasta el horizonte. El visitante puede desplazarse libremente y volver atrás. Las cuatro portadas originales conservan sus textos, SEO, catálogo, enlaces y formulario. Los siete paneles espaciales reutilizan sus imágenes conceptuales; no son demostraciones de clientes reales.
## Carta Magna
Materia Primordial 01 inspira un atlas original con simetría bilateral, rombos anidados, ramificaciones curvas y angulares. El relieve está integrado en los fragmentos de la escultura. Púrpura #89226E representa energía latente; #1CB4EF su manifestación. El documento original no se publica.
## Recursos
Modelos GLB fotogramétricos optimizados: Namaqualand Boulder 03 y 06. Mapas de roca PBR Dark Rock 02 y Seaside Rock. Archivos locales y procedencia en assets/immersive/media/SOURCES.md.
## Validación y límites
El modelo principal está esculpido mediante geometría procedural y mapas PBR; no es un escaneo de un artefacto real. Las rocas del paisaje son modelos escaneados simplificados, no los originales de máxima resolución. Se necesitan calibración visual y pruebas de GPU real antes de publicar. Las pruebas automatizadas verifican carga local, progreso de cámara, catálogo, formulario y movimiento reducido; no envían consultas. Los cuatro idiomas siguen disponibles. El motor depende de WebGL 2; en ausencia de soporte permanece el sitio HTML funcional.
No fusionar con main ni cambiar GitHub Pages hasta aprobación.
