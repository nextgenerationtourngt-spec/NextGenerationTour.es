#!/usr/bin/env python3
"""Offline build step: download only one CC0 asset, keep its native material maps.
No runtime calls to Poly Haven. Source files are kept outside the published tree."""
import json, pathlib, urllib.request, sys, subprocess, tempfile
from urllib.parse import urlparse
from PIL import Image
slug='island_tree_02'
dest=pathlib.Path('assets/immersive/media/island_tree_02-web.glb')
if dest.exists() and dest.stat().st_size>1024:
    print('Already built:',dest); sys.exit(0)
def get(url):
    req=urllib.request.Request(url,headers={'User-Agent':'NextGenerationTour-OfflineArtPipeline/1.0'})
    with urllib.request.urlopen(req,timeout=120) as r: return r.read()
manifest=json.loads(get('https://api.polyhaven.com/files/'+slug))
with tempfile.TemporaryDirectory() as tmp:
    base=pathlib.Path(tmp)
    fm=manifest['gltf']; resolution='1k' if '1k' in fm else '2k'
    entry=fm[resolution]['gltf']
    main=base/pathlib.Path(urlparse(entry['url']).path).name
    main.write_bytes(get(entry['url']))
    for rel,meta in entry.get('include',{}).items():
        target=(base/rel).resolve()
        if not target.is_relative_to(base.resolve()): raise RuntimeError('unsafe path')
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_bytes(get(meta['url']))
    doc=json.loads(main.read_text())
    # Repair foliage alpha where the glTF exporter stores the mask separately.
    def find_alpha(obj,parts=()):
        if isinstance(obj,dict):
            if 'url' in obj and any('alpha' in p.lower() for p in parts) and resolution in parts and ('jpg' in parts or 'png' in parts): yield obj['url']
            for k,v in obj.items(): yield from find_alpha(v,parts+(k,))
    alpha_urls=list(dict.fromkeys(find_alpha(manifest)))
    for mat in doc.get('materials',[]):
        pbr=mat.get('pbrMetallicRoughness',{})
        if 'baseColorTexture' not in pbr: continue
        tex=doc['textures'][pbr['baseColorTexture']['index']]
        image=doc['images'][tex['source']]
        uri=image.get('uri','')
        if not any(word in (mat.get('name','')+' '+uri).lower() for word in ('leaf','leaves','foliage')): continue
        path=base/uri
        if not path.is_file(): continue
        im=Image.open(path).convert('RGBA')
        if im.getchannel('A').getextrema()==(255,255):
            candidates=[p for p in base.rglob('*') if p.is_file() and 'alpha' in p.name.lower() and 'lea' in p.name.lower()]
            if not candidates and alpha_urls:
                p=base/'leaf-mask.png';p.write_bytes(get(alpha_urls[0]));candidates=[p]
            if not candidates: raise RuntimeError('Missing foliage mask; refusing to export opaque leaves')
            mask=Image.open(candidates[0]).convert('L').resize(im.size,Image.Resampling.LANCZOS);im.putalpha(mask)
        out=path.with_name(path.stem+'_rgba.png');im.save(out)
        image['uri']=out.relative_to(base).as_posix();image.pop('mimeType',None)
        mat['alphaMode']='MASK';mat['alphaCutoff']=.45;mat['doubleSided']=True
    main.write_text(json.dumps(doc))
    # glTF Transform keeps texture seams and UVs during simplification and packs the result.
    subprocess.run(['npx','--yes','@gltf-transform/cli@4.2.1','optimize',str(main),str(dest.resolve()),'--compress','meshopt','--texture-compress','webp','--texture-size','1024','--simplify','true','--simplify-ratio','0.18','--simplify-error','0.02'],check=True)
    blob=dest.read_bytes()
    if blob[:4]!=b'glTF' or len(blob)>25_000_000: raise RuntimeError('GLB invalid or above 25 MB budget')
    print('Optimized tree:',len(blob),'bytes')
