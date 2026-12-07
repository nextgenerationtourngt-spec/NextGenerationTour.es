# Local rock assets
All six map files and two models below were copied byte-for-byte from the public repository marginsystems/the-lost-storm, whose ASSETS.md identifies their original CC0 sources and conversions: https://github.com/marginsystems/the-lost-storm/blob/main/ASSETS.md
- dark_stone_color/normal/orm.webp: Dark Rock 02, Amal Kumar, Poly Haven, CC0 1.0, https://polyhaven.com/a/dark_rock_02
- wet_rock_color/normal/orm.webp: Seaside Rock, Dimitrios Savva, Poly Haven, CC0 1.0, https://polyhaven.com/a/seaside_rock
- standing_stone_broad.glb: Namaqualand Boulder 03, Dario Barresi and Jenelle van Heerden, CC0 1.0, https://polyhaven.com/a/namaqualand_boulder_03
- standing_stone_slender.glb: Namaqualand Boulder 06, Greg Zaal and Jenelle van Heerden, CC0 1.0, https://polyhaven.com/a/namaqualand_boulder_06
License: https://creativecommons.org/publicdomain/zero/1.0/
These are optimized derivatives (WebP / meshopt GLB), not full-resolution originals. The scans do not include UVs; the renderer supplies projected texture coordinates.
Three.js and its addons r170 from https://github.com/mrdoob/three.js/tree/r170, MIT, with local import paths adapted. Meshopt decoder from the r170 examples distribution, copyright Arseny Kapoulkine, MIT. No copied Igloo source or models.

Origin refinement additional CC0 optimized maps from the same source repository: Bark Brown 02 (Rob Tuytel, https://polyhaven.com/a/bark_brown_02), Monastery Stone Floor (Amal Kumar, https://polyhaven.com/a/monastery_stone_floor), Mossy Rock (Rob Tuytel, https://polyhaven.com/a/mossy_rock). Three.js postprocessing and RoomEnvironment addons r170 are MIT.

### Origin environment reconstruction
Additional optimized CC0 models from marginsystems/the-lost-storm (source attribution in its ASSETS.md):
- rock_face_a.glb: Rock Face 01, Dario Barresi, https://polyhaven.com/a/rock_face_01
- rock_face_b.glb: Rock Face 02, Dario Barresi and Rico Cilliers, https://polyhaven.com/a/rock_face_02
- earth_roots_a.glb: Root Cluster 01, Jenelle van Heerden and Rico Cilliers, https://polyhaven.com/a/root_cluster_01
- earth_roots_b.glb: Root Cluster 02, Jenelle van Heerden, https://polyhaven.com/a/root_cluster_02
- dead_tree_a.glb: Dead Tree Trunk 02, Jenelle van Heerden and Rico Cilliers, https://polyhaven.com/a/dead_tree_trunk_02
These models retain their original baked photographic materials. The island landforms, flagstones and canopy are custom procedural meshes; the cloud and water effects are procedural approximations, not photographs or reference images.

### Further origin art refinement
Oak foliage alpha texture: Daniel Greenheck, EZ-Tree (MIT), retrieved from VictorZakharov/threejs-nanites/public/textures/oak_color.png. Source: https://github.com/dgreenheck/ez-tree ; redistributed copy: https://github.com/VictorZakharov/threejs-nanites . Existing bark and scan assets retain their previous licenses. Portal motifs are custom vector approximations of the approved concept illustration (branching tree, twin loops, star), not exact digitizations. The front stone mesh contains recessed grooves; emission is restricted to the bottom of each groove.

### Photographic art pipeline
Spruit Sunrise HDRI (Greg Zaal, CC0, https://polyhaven.com/a/spruit_sunrise), 1K copy from Three.js r170 examples. The offline build script acquires Island Tree 02 (Rob Tuytel and Rico Cilliers, CC0, https://polyhaven.com/a/island_tree_02), preserves leaf masks, and simplifies the model into a local meshopt/WebP GLB. The procedural canopy remains an explicit fallback if the optional optimized model is not present. No remote assets are fetched at runtime. The new atmospheric effect raymarches a local fog volume; it is not a full volumetric lighting renderer.

### Runas fundacionales
Nueve motivos vectoriales reconstruidos a partir de la referencia suministrada por el usuario. No se incluyen definiciones. Rocky Coastal Cliff Photoscan de Blendkit no se incluye; el sustituto provisional reutiliza Rock Face 01 y 02 (CC0), citados arriba.
