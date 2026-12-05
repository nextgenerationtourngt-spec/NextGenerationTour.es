# Materia Primordial — Unity spatial world (development branch)

## Intent
The web prototype showed the same dark object behind conventional sections. This branch introduces a continuous Unity scene with an eight-anchor spatial camera path. The artifact opens and the camera moves into other locations. The existing homepages retain their texts, catalogue, contact and language routes as semantic HTML; Unity renders the visual world.

The creative framework is the user's Carta Magna, version 1.0, especially articles 5–9, 15–21, 27 and 32. The approved Materia Primordial 01 artwork is a private reference supplied separately; it is not embedded in this public repository. No literal ancient religious symbols or unrelated decorative runes. Color meaning: #89226E latent energy; #A952AA transformation; #1CB4EF manifestation; #93DDED resonance.

## Unity setup (6.3 LTS / URP)
This is an importable source folder, NOT a compiled Unity project or validated Web build.
1. Create a separate Universal 3D (URP) Unity 6.3 LTS project. Do not import into the existing Quest production project. Install Web Build Support from Unity Hub.
2. Copy unity-world/Assets/ImmersiveWorld into your new project's Assets folder.
3. Import a real rock scan as a model or prefab (e.g. Poly Haven's Boulder 01 or Rock Face 01, CC0; FBX if provided). Prefer a decimated/LOD mesh, not full scan density for 60 instances. Suggested sources:
   - https://polyhaven.com/a/boulder_01
   - https://polyhaven.com/a/rock_face_01
   - https://polyhaven.com/a/dark_rock (separate albedo, normal GL, roughness maps, 2K)
   These are references to downloadable assets, not included assets. Ensure material assignments on the prefab.
4. Import Primordial_emission_mask.png from the separately provided reference ZIP. This is an artistic extraction from the approved image, not a measured PBR map; inspect it and refine if necessary. Import roughness and emission as linear; import normal as Normal Map. Use scanned albedo (NOT the pre-lit reference image as albedo).
5. Open Immersive World > 00 - Create mineral materials. Assign maps. Create ScannedStone and PrimordialStone.
6. Open Immersive World > 01 - Build spatial scene. Assign scan prefab and both materials. Optionally import the original seven catalogue images as PNG/JPG and assign in the same order as the website. The editor builds the scene, real model instances, eight carved ring pieces, gallery and camera anchors. Optional image fields are intentionally blank until actual images are supplied.
7. In Play mode select WorldDirector; change editorPreview from 0 to 7. Tune each chapter camera pose, look-at point, energy and fracture. Scene generation is a first composition pass, not final production art. Inspect camera clearance and every view before building.
8. Open Immersive World > 02 - Export Web build to website; choose this branch's local website root. The build uses uncompressed files to avoid static-host server compression header errors. Expected folder assets/immersive/unity-build/Build with unity-build.loader.js, .data, .framework.js and .wasm. If Unity changes output file names, adjust unity-bridge.js accordingly.
9. Serve repository root via py -m http.server 8000 (or npx http-server . -p 8000 -c-1). Open http://localhost:8000/?renderer=unity&motion=1. The original Three.js version remains the default until this build is approved; all four homepage languages support the opt-in renderer.

## Camera storyboard
0 Origin: mineral ring, violet latent energy; preserve existing headline.
1 Mission: camera approaches, seams open and glyphs light progressively.
2 Interaction: travel through opening to three physical plinths (select, wear, experience).
3 Threshold: advance through the passage; statement appears within the world.
4 Gallery: distinct plinths and seven optional physical display planes; original HTML carousel remains functional.
5 Creation: six-stone assembly area for company/custom installations.
6 Connection: calmer chamber with accessible real contact form.
7 Discovery: open horizon, existing links and legal footer.

## Acceptance criteria / not yet met
- Unity compile and Web build must succeed in Unity 6.3 URP (not available to the authoring environment).
- Rendered comparison: realistic rock at close range with coherent UVs, roughness, normal maps and geometry; no decorative neon.
- Final art: custom sculpted and fractured hero ring replacing the generated segment topology if needed; separate original geometry for each exhibit, not just plinths/photos. Add physically plausible lighting, baked lighting where applicable, calibrated material parameters, scene-specific assets, and restrained postprocessing.
- Camera continuity, no clipping, no scroll jump, no repeated static backdrop; validate both forward and backward movement.
- Check actual Web build size, initial loading, desktop/mobile frame rates, accessibility, reduced motion, fallback and original form. No production deployment until explicit approval.
