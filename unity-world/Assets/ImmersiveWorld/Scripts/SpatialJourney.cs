using System;
using System.Runtime.InteropServices;
using UnityEngine;
using UnityEngine.Scripting;

[DisallowMultipleComponent]
public sealed class SpatialJourney : MonoBehaviour
{
    [Serializable] public class Chapter
    {
        public string label;
        public Transform cameraPose;
        public Transform focus;
        [Range(25,75)] public float fieldOfView=42;
        [Range(0,1)] public float energy=0;
        [Range(0,1)] public float fracture=0;
    }
    [Serializable] public class Fragment
    {
        public Transform pivot;
        public Vector3 expansion;
        public Vector3 rotation;
        [NonSerialized] public Vector3 origin;
        [NonSerialized] public Quaternion originalRotation;
    }
    public Camera worldCamera;
    public Chapter[] chapters;
    public Fragment[] fragments;
    public Renderer[] energySurfaces;
    public Light violetLight, cyanLight;
    public Transform core;
    [Min(.01f)] public float damping=.16f;
    [Range(0,7)] public float editorPreview;
    public bool browserControls=true;
    float desired,current,velocity;
    Vector2 pointer, pointerSmooth;
    MaterialPropertyBlock properties;
    static readonly int EmissionColor=Shader.PropertyToID("_EmissionColor");
    static readonly Color Violet=new Color32(137,34,110,255);
    static readonly Color Blue=new Color32(28,180,239,255);
    bool initialized;
#if UNITY_WEBGL && !UNITY_EDITOR
    [DllImport("__Internal")] static extern void WorldReady();
#endif
    void Awake()
    {
        if(!worldCamera) worldCamera=Camera.main;
        if(!worldCamera||chapters==null||chapters.Length<2) { Debug.LogError("SpatialJourney: configure camera and chapters."); enabled=false; return; }
        foreach(var chapter in chapters) if(chapter==null||!chapter.cameraPose||!chapter.focus) { Debug.LogError("SpatialJourney: missing camera anchor."); enabled=false; return; }
        properties=new MaterialPropertyBlock();
        if(fragments!=null) foreach(var f in fragments) if(f!=null&&f.pivot) { f.origin=f.pivot.localPosition; f.originalRotation=f.pivot.localRotation; }
        current=desired=0;initialized=true;Apply(0);
#if UNITY_WEBGL && !UNITY_EDITOR
        WorldReady();
#endif
    }
    [Preserve] public void SetScroll(float value) { if(float.IsNaN(value)||float.IsInfinity(value)||chapters==null)return; desired=Mathf.Clamp(value,0,chapters.Length-1); }
    [Preserve] public void SetPointer(string value)
    {
        if(string.IsNullOrEmpty(value))return;
        var v=value.Split(',');
        if(v.Length==2&&float.TryParse(v[0],System.Globalization.NumberStyles.Float,System.Globalization.CultureInfo.InvariantCulture,out float x)&&float.TryParse(v[1],System.Globalization.NumberStyles.Float,System.Globalization.CultureInfo.InvariantCulture,out float y))
            pointer=new Vector2(Mathf.Clamp(x,-1,1),Mathf.Clamp(y,-1,1));
    }
    void LateUpdate()
    {
        if(!initialized)return;
#if UNITY_EDITOR
        if(!browserControls)desired=Mathf.Clamp(editorPreview,0,chapters.Length-1);
#endif
        current=Mathf.SmoothDamp(current,desired,ref velocity,damping,Mathf.Infinity,Time.unscaledDeltaTime);
        pointerSmooth=Vector2.Lerp(pointerSmooth,pointer,1-Mathf.Exp(-4*Time.unscaledDeltaTime));Apply(current);
    }
    static Vector3 Curve(Vector3 p0,Vector3 p1,Vector3 p2,Vector3 p3,float t)
    {return .5f*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t);}
    void Apply(float progress)
    {
        int last=chapters.Length-1,i=Mathf.Min(last-1,Mathf.FloorToInt(progress));
        float t=Mathf.Clamp01(progress-i);var a=chapters[i];var b=chapters[i+1];
        var prev=chapters[Mathf.Max(0,i-1)];var next=chapters[Mathf.Min(last,i+2)];
        Vector3 p=Curve(prev.cameraPose.position,a.cameraPose.position,b.cameraPose.position,next.cameraPose.position,t);
        Vector3 target=Curve(prev.focus.position,a.focus.position,b.focus.position,next.focus.position,t);
        Quaternion q=Quaternion.LookRotation((target-p).normalized,Vector3.up);
        worldCamera.transform.SetPositionAndRotation(p+q*new Vector3(pointerSmooth.x*.18f,-pointerSmooth.y*.12f,0),q);
        worldCamera.fieldOfView=Mathf.Lerp(a.fieldOfView,b.fieldOfView,t);
        float energy=Mathf.SmoothStep(a.energy,b.energy,t), fracture=Mathf.SmoothStep(a.fracture,b.fracture,t);
        float pulse=1+.035f*Mathf.Sin(Time.unscaledTime*1.2f);
        if(fragments!=null)foreach(var f in fragments)if(f!=null&&f.pivot)
        { f.pivot.localPosition=f.origin+f.expansion*fracture; f.pivot.localRotation=f.originalRotation*Quaternion.Euler(f.rotation*fracture); }
        if(core){core.localRotation=Quaternion.Euler(0,Time.unscaledTime*8,0);core.localScale=Vector3.one*Mathf.Lerp(1,.04f,fracture);}
        Color emission=Color.Lerp(Violet,Blue,energy)*(1.2f+energy*2.2f)*pulse;
        if(energySurfaces!=null)foreach(var r in energySurfaces)if(r){r.GetPropertyBlock(properties);properties.SetColor(EmissionColor,emission);r.SetPropertyBlock(properties);}
        if(violetLight)violetLight.intensity=Mathf.Lerp(2.0f,.3f,energy);
        if(cyanLight)cyanLight.intensity=Mathf.Lerp(.4f,3.2f,energy);
    }
}
