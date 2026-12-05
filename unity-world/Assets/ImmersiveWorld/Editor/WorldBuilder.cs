using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.SceneManagement;
using Random=UnityEngine.Random;

public sealed class WorldBuilder : EditorWindow
{
    GameObject scannedRock;
    Material rockMaterial, engravedMaterial;
    Texture2D[] exhibitImages=new Texture2D[7];
    string output="Assets/ImmersiveWorld/Scenes/ImmersiveWorld.unity";
    [MenuItem("Immersive World/01 - Build spatial scene")]
    static void Open()=>GetWindow<WorldBuilder>("Immersive World");
    void OnGUI()
    {
        EditorGUILayout.HelpBox("Requires a genuine scanned rock prefab and two URP materials. The engraved surface should use the approved mineral reference as a guide and a separate emission mask. This creates a NEW scene, not an existing XR scene.",MessageType.Info);
        scannedRock=(GameObject)EditorGUILayout.ObjectField("Scanned rock prefab",scannedRock,typeof(GameObject),false);
        rockMaterial=(Material)EditorGUILayout.ObjectField("Rock PBR",rockMaterial,typeof(Material),false);
        engravedMaterial=(Material)EditorGUILayout.ObjectField("Engraved stone PBR",engravedMaterial,typeof(Material),false);
        for(int i=0;i<7;i++)exhibitImages[i]=(Texture2D)EditorGUILayout.ObjectField("Experience "+(i+1),exhibitImages[i],typeof(Texture2D),false);
        output=EditorGUILayout.TextField("Scene path",output);
        using(new EditorGUI.DisabledScope(!scannedRock||!rockMaterial||!engravedMaterial))
            if(GUILayout.Button("Generate spatial scene"))Generate();
    }
    static Transform Point(string n,Transform p,Vector3 pos)
    {var g=new GameObject(n);g.transform.SetParent(p,false);g.transform.localPosition=pos;return g.transform;}
    static GameObject Model(GameObject prefab,Transform p,string n,Vector3 at,Vector3 size,Quaternion rotation)
    {
        var wrapper=Point(n,p,at);wrapper.localRotation=rotation;
        var g=(GameObject)PrefabUtility.InstantiatePrefab(prefab);
        if(!g)throw new InvalidOperationException("Rock must be an imported prefab or model.");
        g.transform.SetParent(wrapper,false);
        var rs=g.GetComponentsInChildren<Renderer>();
        if(rs.Length==0)throw new InvalidOperationException("Rock has no renderers.");
        Bounds b=rs[0].bounds;foreach(var r in rs)b.Encapsulate(r.bounds);
        var localCenter=wrapper.InverseTransformPoint(b.center);
        g.transform.localPosition-=localCenter;
        // Uniform normalization maintains the proportions of the source scan.
        float extent=Mathf.Max(b.size.x,b.size.y,b.size.z);
        if(extent<.0001f)throw new InvalidOperationException("Rock bounds are invalid.");
        wrapper.localScale=size/extent;
        return wrapper.gameObject;
    }
    static Mesh Sector(int index,int total,Texture2D motif)
    {
        // A thin sculpted mineral segment. Front UVs share one global planar atlas
        // so a continuous pattern can cross seams between adjacent fragments.
        const int angular=96,radial=32;
        float start=index*Mathf.PI*2/total+.021f,end=(index+1)*Mathf.PI*2/total-.021f;
        var verts=new System.Collections.Generic.List<Vector3>();
        var uvs=new System.Collections.Generic.List<Vector2>();
        var tris=new System.Collections.Generic.List<int>();
        int sideCount=(angular+1)*(radial+1);
        for(int side=0;side<2;side++)for(int j=0;j<=angular;j++)for(int k=0;k<=radial;k++)
        {
            float a=Mathf.Lerp(start,end,j/(float)angular),u=k/(float)radial;
            float outer=2.45f+.105f*Mathf.Sin(a*11.7f)+.04f*Mathf.Sin(a*43);
            float inner=1.34f+.075f*Mathf.Sin(a*9.2f+.8f);
            float r=Mathf.Lerp(inner,outer,u);
            float x=Mathf.Cos(a)*r,y=Mathf.Sin(a)*r;
            float relief=(Mathf.PerlinNoise(x*2.5f+12,y*2.5f+3)-.5f)*.13f+
                         (Mathf.PerlinNoise(x*15+42,y*15+7)-.5f)*.035f;
            float bevel=.085f*Mathf.Pow(Mathf.Abs(u*2-1),4);
            float mask=motif&&motif.isReadable?motif.GetPixelBilinear(x/5.1f+.5f,y/5.1f+.5f).r:0;
            // Recess the lit motif into both faces; not floating decorative lines.
            float carve=Mathf.SmoothStep(0,.047f,mask);
            float z=(side==0?-.39f+bevel+carve:.39f-bevel-carve)+relief;
            verts.Add(new Vector3(x,y,z));uvs.Add(new Vector2(x/5.1f+.5f,y/5.1f+.5f));
        }
        void Quad(int a,int b,int c,int d,bool reverse)
        {if(reverse)tris.AddRange(new[]{a,c,b,a,d,c});else tris.AddRange(new[]{a,b,c,a,c,d});}
        int W=radial+1;
        for(int s=0;s<2;s++)for(int j=0;j<angular;j++)for(int k=0;k<radial;k++)
        {int a=s*sideCount+j*W+k;Quad(a,a+1,a+W+1,a+W,s==0);}
        for(int j=0;j<angular;j++)
        {int a=j*W;Quad(a,a+W,a+W+sideCount,a+sideCount,true);int b=a+radial;Quad(b,b+sideCount,b+W+sideCount,b+W,true);}
        for(int k=0;k<radial;k++)
        {int a=k;Quad(a,a+sideCount,a+1+sideCount,a+1,true);int b=angular*W+k;Quad(b,b+1,b+1+sideCount,b+sideCount,true);}
        var m=new Mesh{name="Mineral sector "+index};m.SetVertices(verts);m.SetUVs(0,uvs);m.SetTriangles(tris,0);m.RecalculateNormals();m.RecalculateTangents();m.RecalculateBounds();return m;
    }
    void Generate()
    {
        if(!output.StartsWith("Assets/")||!output.EndsWith(".unity"))throw new InvalidOperationException("Scene path must be under Assets.");
        if(File.Exists(output)&&!EditorUtility.DisplayDialog("Scene exists","Replace only the generated spatial scene?","Replace","Cancel"))return;
        if(!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())return;
        var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
        Directory.CreateDirectory(Path.GetDirectoryName(output));Directory.CreateDirectory("Assets/ImmersiveWorld/Generated");AssetDatabase.Refresh();
        var world=new GameObject("Spatial World").transform;
        var journey=new GameObject("WorldDirector").AddComponent<SpatialJourney>();
        var camera=new GameObject("Journey Camera").AddComponent<Camera>();camera.tag="MainCamera";
        camera.clearFlags=CameraClearFlags.SolidColor;camera.backgroundColor=new Color(.025f,.031f,.05f);camera.nearClipPlane=.12f;camera.farClipPlane=140;camera.allowHDR=true;
        journey.worldCamera=camera;journey.browserControls=false;
        RenderSettings.ambientMode=AmbientMode.Trilight;RenderSettings.ambientSkyColor=new Color(.33f,.36f,.43f);RenderSettings.ambientEquatorColor=new Color(.14f,.16f,.21f);RenderSettings.ambientGroundColor=new Color(.07f,.06f,.08f);
        RenderSettings.fog=true;RenderSettings.fogMode=FogMode.ExponentialSquared;RenderSettings.fogColor=new Color(.055f,.064f,.085f);RenderSettings.fogDensity=.035f;
        var key=new GameObject("Cool daylight").AddComponent<Light>();key.type=LightType.Directional;key.transform.rotation=Quaternion.Euler(42,-35,0);key.color=new Color(.78f,.88f,1);key.intensity=2.1f;key.shadows=LightShadows.Soft;
        Light LocalLight(string n,Vector3 pos,Color col){var l=Point(n,world,pos).gameObject.AddComponent<Light>();l.type=LightType.Point;l.color=col;l.range=11;l.intensity=2;return l;}
        journey.violetLight=LocalLight("Latent energy",new Vector3(2,2.8f,-1.6f),new Color32(137,34,110,255));
        journey.cyanLight=LocalLight("Manifestation",new Vector3(-2,2.8f,1.4f),new Color32(28,180,239,255));
        var artifact=Point("Origin - mineral threshold",world,new Vector3(0,2.7f,0));
        journey.fragments=new SpatialJourney.Fragment[8];
        journey.energySurfaces=new Renderer[8];
        for(int i=0;i<8;i++)
        {
            var pivot=Point("Fragment "+i,artifact,Vector3.zero);
            var f=pivot.gameObject.AddComponent<MeshFilter>();var renderer=pivot.gameObject.AddComponent<MeshRenderer>();
            string meshPath=AssetDatabase.GenerateUniqueAssetPath("Assets/ImmersiveWorld/Generated/Sector_"+i+".asset");
            Mesh m=Sector(i,8,engravedMaterial.GetTexture("_EmissionMap") as Texture2D);AssetDatabase.CreateAsset(m,meshPath);f.sharedMesh=m;renderer.sharedMaterial=engravedMaterial;
            float a=(i+.5f)*Mathf.PI/4;
            journey.fragments[i]=new SpatialJourney.Fragment{pivot=pivot,expansion=new Vector3(Mathf.Cos(a)*1.25f,Mathf.Sin(a)*1.25f,.45f*Mathf.Sin(a*3)),rotation=new Vector3(8*Mathf.Sin(a),12*Mathf.Cos(a),5*Mathf.Sin(a))};
            journey.energySurfaces[i]=renderer;
        }
        var corePivot=Point("Mineral heart",artifact,Vector3.zero);
        Model(scannedRock,corePivot,"Mineral nucleus",Vector3.zero,Vector3.one*1.65f,Quaternion.Euler(0,15,0));
        journey.core=corePivot;
        var landscape=Point("Continuous mineral landscape",world,Vector3.zero);
        Random.State state=Random.state;Random.InitState(20261201);
        try
        {
            for(int i=0;i<44;i++)
            {
                float z=-7+i*1.7f,x=(i%2==0?-1:1)*(4.0f+Random.value*3.2f);
                float size=2.2f+Random.value*3.0f;
                Model(scannedRock,landscape,"Scanned stone "+i,new Vector3(x,.3f+Random.value*.5f,z),Vector3.one*size,Quaternion.Euler(Random.Range(-15,15),Random.Range(0,360),Random.Range(-12,12)));
            }
        }finally{Random.state=state;}
        var floor=GameObject.CreatePrimitive(PrimitiveType.Plane);floor.name="Continuous ground";floor.transform.SetParent(world,false);floor.transform.localPosition=new Vector3(0,-.12f,32);floor.transform.localScale=new Vector3(3,1,10);floor.GetComponent<Renderer>().sharedMaterial=rockMaterial;
        // Real objects live in separate locations, all visible in one scene.
        var exhibitRoot=Point("Gallery of seven experiences",world,new Vector3(0,0,36));
        for(int i=0;i<7;i++)
        {
            int side=i%2==0?1:-1;float z=i*2.8f;
            Model(scannedRock,exhibitRoot,"Exhibit plinth "+i,new Vector3(side*2.7f,.65f,z),Vector3.one*1.65f,Quaternion.Euler(0,i*41,0));
            if(!exhibitImages[i])continue;
            var panel=GameObject.CreatePrimitive(PrimitiveType.Quad);panel.name="Exhibit image "+i;panel.transform.SetParent(exhibitRoot,false);panel.transform.localPosition=new Vector3(side*2.7f,2.1f,z);panel.transform.localScale=new Vector3(2.1f,1.18f,1);
            panel.transform.rotation=Quaternion.Euler(0,side*23,0);
            var shader=Shader.Find("Universal Render Pipeline/Unlit");if(!shader)shader=Shader.Find("Unlit/Texture");
            var mat=new Material(shader);mat.mainTexture=exhibitImages[i];
            AssetDatabase.CreateAsset(mat,AssetDatabase.GenerateUniqueAssetPath("Assets/ImmersiveWorld/Generated/Exhibit_"+i+".mat"));panel.GetComponent<Renderer>().sharedMaterial=mat;
        }
        // Deliberately distinct spatial compositions, not a reused backdrop.
        void StoneGate(string name,float z,float width,float height)
        {
            var gate=Point(name,world,new Vector3(0,0,z));
            for(int i=0;i<5;i++){
                float a=Mathf.PI*i/4;
                Model(scannedRock,gate,"Structural stone "+i,new Vector3(Mathf.Cos(a)*width,.9f+Mathf.Sin(a)*height,0),new Vector3(1.65f,2.2f,1.35f),Quaternion.Euler(0,20*i,90-i*45));
            }
        }
        StoneGate("Passage - expanding reality",10,3.6f,4.0f);
        var interaction=Point("Interaction - three chambers",world,new Vector3(0,0,20));
        for(int i=0;i<3;i++)
        {
            float x=(i-1)*3.4f;
            Model(scannedRock,interaction,"Interaction pedestal "+i,new Vector3(x,.42f,0),new Vector3(1.7f,1.1f,1.7f),Quaternion.Euler(0,i*55,0));
        }
        StoneGate("Gallery entrance",32,4.3f,4.7f);
        var creation=Point("Creation - customizable space",world,new Vector3(0,0,58));
        for(int i=0;i<6;i++)
        {
            float a=i*Mathf.PI*2/6;
            Model(scannedRock,creation,"Creation column "+i,new Vector3(Mathf.Cos(a)*4,1.8f,Mathf.Sin(a)*3.2f),new Vector3(1.2f,4.2f,1.25f),Quaternion.Euler(0,30*i,0));
        }
        StoneGate("Connection chamber",68,3.5f,4.0f);
        StoneGate("Discovery - horizon",81,5.4f,5.6f);
        var points=Point("Camera rail",world,Vector3.zero);
        string[] names={"Origin","Mission","Interaction","Threshold","Gallery","Creation","Contact","Discovery"};
        Vector3[] poses={new Vector3(-2.3f,2.8f,-9),new Vector3(-1.6f,2.6f,-5.3f),new Vector3(0,2.7f,15),new Vector3(0,2.7f,26),new Vector3(0,2.1f,32),new Vector3(-1.8f,2.6f,55),new Vector3(0,2.0f,63),new Vector3(0,3.0f,70)};
        Vector3[] focuses={new Vector3(-2.0f,2.6f,0),new Vector3(-.8f,2.6f,1),new Vector3(0,2.7f,20),new Vector3(0,2.4f,32),new Vector3(.6f,2.0f,42),new Vector3(1.0f,2.4f,61),new Vector3(0,2.2f,72),new Vector3(0,2.6f,85)};
        float[] energies={.06f,.36f,.72f,1,.8f,.45f,.22f,.95f};
        float[] fractures={0,.42f,1,1,.65f,.24f,0,0};
        journey.chapters=new SpatialJourney.Chapter[8];
        for(int i=0;i<8;i++)journey.chapters[i]=new SpatialJourney.Chapter{label=names[i],cameraPose=Point(names[i]+" camera",points,poses[i]),focus=Point(names[i]+" focus",points,focuses[i]),fieldOfView=i==2?48:42,energy=energies[i],fracture=fractures[i]};
        camera.transform.SetPositionAndRotation(poses[0],Quaternion.LookRotation(focuses[0]-poses[0]));
        EditorSceneManager.MarkSceneDirty(scene);EditorSceneManager.SaveScene(scene,output);AssetDatabase.SaveAssets();Selection.activeGameObject=journey.gameObject;
        Debug.Log("Spatial world created. Review all eight chapter poses, materials, lighting and collision-free travel before Web build.");
    }

    [MenuItem("Immersive World/02 - Export Web build to website")]
    static void BuildWeb()
    {
        var scene=SceneManager.GetActiveScene();
        if(string.IsNullOrEmpty(scene.path)||!GameObject.Find("WorldDirector")){EditorUtility.DisplayDialog("Spatial world","Open the generated spatial scene first.","OK");return;}
        if(!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())return;
        string dir=EditorUtility.OpenFolderPanel("Select repository root (contains index.html and assets)","","");
        if(string.IsNullOrEmpty(dir))return;
        if(!File.Exists(Path.Combine(dir,"index.html"))||!Directory.Exists(Path.Combine(dir,"assets/immersive"))){EditorUtility.DisplayDialog("Invalid folder","Select the website repository root.","OK");return;}
        if(!BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.WebGL,BuildTarget.WebGL)){EditorUtility.DisplayDialog("Web Build Support","Install Web Build Support for this Unity version using Unity Hub.","OK");return;}
        string dest=Path.Combine(dir,"assets/immersive/unity-build");
        // Unity uses this folder name for the loader/data/framework/wasm names.
        Directory.CreateDirectory(dest);
        var oldCompression=PlayerSettings.WebGL.compressionFormat;
        var oldDecompression=PlayerSettings.WebGL.decompressionFallback;
        try{
            PlayerSettings.WebGL.compressionFormat=WebGLCompressionFormat.Disabled;
            PlayerSettings.WebGL.decompressionFallback=false;
            var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{scenes=new[]{scene.path},locationPathName=dest,target=BuildTarget.WebGL,options=BuildOptions.None});
            if(report.summary.result!=BuildResult.Succeeded){Debug.LogError("Web build failed: "+report.summary.result);return;}
            Debug.Log("Web build exported to "+dest+". Test with the website server and ?renderer=unity.");
        }finally{PlayerSettings.WebGL.compressionFormat=oldCompression;PlayerSettings.WebGL.decompressionFallback=oldDecompression;}
    }
}
