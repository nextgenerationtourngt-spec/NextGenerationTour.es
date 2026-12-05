using UnityEngine;
public sealed class ExhibitLook : MonoBehaviour
{
    public Transform subject;
    public Camera cameraToFace;
    public float response=5;
    public bool faceCamera=true;
    void LateUpdate()
    {
        if(!subject||!cameraToFace||!faceCamera)return;
        Vector3 direction=cameraToFace.transform.position-subject.position;
        if(direction.sqrMagnitude<.001f)return;
        subject.rotation=Quaternion.Slerp(subject.rotation,Quaternion.LookRotation(direction,Vector3.up),1-Mathf.Exp(-response*Time.unscaledDeltaTime));
    }
}
