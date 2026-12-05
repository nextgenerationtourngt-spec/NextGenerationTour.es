using System.IO;
using UnityEditor;
using UnityEngine;

public sealed class StoneMaterialBuilder : EditorWindow
{
    Texture2D albedo,normal,roughness,emission;
    [MenuItem("Immersive World/00 - Create mineral materials")]
    static void Open()=>GetWindow<StoneMaterialBuilder>("Mineral PBR");
    void OnGUI()
    {
        EditorGUILayout.HelpBox("Use actual scanned stone maps (albedo, normal, roughness) and the separate Primordial emission mask. Do not use the lit reference image as albedo. Import normal as Normal Map; roughness and emission as linear textures. Enable Read/Write on the emission mask for the physical relief.",MessageType.Info);
        albedo=(Texture2D)EditorGUILayout.ObjectField("Scanned albedo",albedo,typeof(Texture2D),false);
        normal=(Texture2D)EditorGUILayout.ObjectField("Scanned normal",normal,typeof(Texture2D),false);
        roughness=(Texture2D)EditorGUILayout.ObjectField("Scanned roughness",roughness,typeof(Texture2D),false);
        emission=(Texture2D)EditorGUILayout.ObjectField("Primordial emission",emission,typeof(Texture2D),false);
        using(new EditorGUI.DisabledScope(!albedo||!normal||!roughness||!emission))if(GUILayout.Button("Create materials"))Create();
    }
    static Texture2D Read(Texture2D source,int size)
    {
        var previous=RenderTexture.active;var rt=RenderTexture.GetTemporary(size,size,0,RenderTextureFormat.ARGB32,RenderTextureReadWrite.Linear);
        try{Graphics.Blit(source,rt);RenderTexture.active=rt;var t=new Texture2D(size,size,TextureFormat.RGBA32,false,true);t.ReadPixels(new Rect(0,0,size,size),0,0);t.Apply();return t;}
        finally{RenderTexture.active=previous;RenderTexture.ReleaseTemporary(rt);}
    }
    void Create()
    {
        var shader=Shader.Find("Universal Render Pipeline/Lit");
        if(!shader){EditorUtility.DisplayDialog("URP required","Create a separate Universal 3D project first.","OK");return;}
        const string directory="Assets/ImmersiveWorld/Materials";Directory.CreateDirectory(directory);
        var rough=Read(roughness,1024);var pixels=rough.GetPixels32();for(int i=0;i<pixels.Length;i++){byte smoothness=(byte)(255-pixels[i].r);pixels[i]=new Color32(0,0,0,smoothness);}rough.SetPixels32(pixels);rough.Apply();
        string packed=AssetDatabase.GenerateUniqueAssetPath(directory+"/StoneMetalSmooth.png");File.WriteAllBytes(packed,rough.EncodeToPNG());DestroyImmediate(rough);
        AssetDatabase.ImportAsset(packed);
        var imp=(TextureImporter)AssetImporter.GetAtPath(packed);imp.sRGBTexture=false;imp.alphaSource=TextureImporterAlphaSource.FromInput;imp.SaveAndReimport();
        string maskPath=AssetDatabase.GetAssetPath(emission);var mask=(TextureImporter)AssetImporter.GetAtPath(maskPath);if(mask){mask.sRGBTexture=false;mask.isReadable=true;mask.SaveAndReimport();emission=AssetDatabase.LoadAssetAtPath<Texture2D>(maskPath);}
        var stone=new Material(shader);stone.SetTexture("_BaseMap",albedo);stone.SetTexture("_BumpMap",normal);stone.EnableKeyword("_NORMALMAP");stone.SetFloat("_BumpScale",1.15f);stone.SetFloat("_Metallic",0);stone.SetFloat("_Smoothness",1);stone.SetTexture("_MetallicGlossMap",AssetDatabase.LoadAssetAtPath<Texture2D>(packed));stone.EnableKeyword("_METALLICSPECGLOSSMAP");
        var engraved=new Material(stone);engraved.SetTexture("_EmissionMap",emission);engraved.SetColor("_EmissionColor",new Color32(137,34,110,255));engraved.EnableKeyword("_EMISSION");engraved.globalIlluminationFlags=MaterialGlobalIlluminationFlags.RealtimeEmissive;
        AssetDatabase.CreateAsset(stone,AssetDatabase.GenerateUniqueAssetPath(directory+"/ScannedStone.mat"));
        AssetDatabase.CreateAsset(engraved,AssetDatabase.GenerateUniqueAssetPath(directory+"/PrimordialStone.mat"));
        AssetDatabase.SaveAssets();Selection.activeObject=engraved;Debug.Log("Created scanned stone and Primordial material. Inspect emission and relief under neutral lighting.");
    }
}
