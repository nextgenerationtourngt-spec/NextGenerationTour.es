"""Conservative offline optimization: original GLBs remain untouched."""
from pathlib import Path
import json, subprocess, struct, tempfile, shutil
root=Path(__file__).resolve().parents[1]
media=root/'assets/immersive/media'
out=media/'optimized-v75';out.mkdir(exist_ok=True)
def glb(path):
    with path.open('rb') as f:
        magic,ver,total,n,kind=struct.unpack('<5I',f.read(20))
        assert magic==0x46546c67 and ver==2 and kind==0x4e4f534a
        return json.loads(f.read(n))
def names(doc,key):
    return sorted(x.get('name','') for x in doc.get(key,[]))
manifest={}
report=[]
for name in ['gafas-desmontables.glb','Temple_Arena_Texturizada.glb']:
    src=media/name;original=glb(src)
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp);a=tmp/'dedup.glb';b=tmp/'mesh.glb';dst=tmp/'color.glb'
        subprocess.run(['gltf-transform','dedup',str(src),str(a)],check=True)
        subprocess.run(['gltf-transform','meshopt',str(a),str(b),'--level','medium'],check=True)
        # No simplification or resizing. Only color textures may be re-encoded.
        try:
            subprocess.run(['gltf-transform','webp',str(b),str(dst),'--slots','{baseColorTexture,emissiveTexture}','--quality','96'],check=True)
        except subprocess.CalledProcessError:
            dst=b
        valid=[]
        for candidate in [b,dst]:
            if not candidate.exists(): continue
            d=glb(candidate)
            if names(d,'nodes')!=names(original,'nodes') or names(d,'meshes')!=names(original,'meshes') or names(d,'materials')!=names(original,'materials'):continue
            if candidate.stat().st_size<src.stat().st_size:valid.append(candidate)
        if valid:
            best=min(valid,key=lambda p:p.stat().st_size)
            final=out/name;shutil.copyfile(best,final)
            manifest[name]='optimized-v75/'+name
            report.append({'asset':name,'original':src.stat().st_size,'optimized':final.stat().st_size})
        else: report.append({'asset':name,'original':src.stat().st_size,'optimized':None})
(root/'origin-preview/asset-manifest-v75.json').write_text(json.dumps(manifest,indent=2)+'\n')
(root/'artifacts').mkdir(exist_ok=True)
(root/'artifacts/assets-v75.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report),flush=True)
