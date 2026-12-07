// Web3Forms direct delivery. The dashboard controls the verified recipient.
const form=document.getElementById('ngt-form'),msg=document.getElementById('form-confirm');
const lang=document.documentElement.lang.slice(0,2);
const copy={
 es:['Enviar consulta','Enviando…','Consulta enviada correctamente.','No hemos podido confirmar el envío. Tus datos siguen aquí; inténtalo de nuevo más tarde.'],
 en:['Send enquiry','Sending…','Enquiry sent successfully.','We could not confirm delivery. Your details are still here; please try again later.'],
 de:['Anfrage senden','Wird gesendet…','Anfrage erfolgreich gesendet.','Der Versand konnte nicht bestätigt werden. Deine Angaben bleiben erhalten. Bitte versuche es später erneut.'],
 fr:['Envoyer la demande','Envoi en cours…','Demande envoyée avec succès.','Nous n’avons pas pu confirmer l’envoi. Vos données sont conservées ; réessayez plus tard.']
}[lang]||['Send enquiry','Sending…','Enquiry sent successfully.','Delivery could not be confirmed. Please try again later.'];
if(form){
 const endpoint='https://api.web3forms.com/submit';
 const accessKey='668ce073-6306-48c9-8354-03731a9eb4da'; // Public Web3Forms form identifier; recipient configured in dashboard.
 const notConfigured={es:'El envío de consultas está temporalmente en mantenimiento. No se han enviado tus datos.',en:'Enquiry delivery is temporarily under maintenance. Your data has not been sent.',de:'Der Anfrageversand wird vorübergehend gewartet. Deine Daten wurden nicht gesendet.',fr:'L’envoi des demandes est temporairement en maintenance. Vos données n’ont pas été envoyées.'}[lang]||'Enquiry delivery is temporarily unavailable.';
 form.removeAttribute('onsubmit');form.removeAttribute('target');form.removeAttribute('rel');form.action=endpoint;form.method='POST';
 const btn=form.querySelector('button[type="submit"]');let pending=false;
 if(btn)btn.textContent=copy[0]+' →';
 function message(state,content){if(!msg)return;msg.hidden=false;msg.style.display='block';msg.dataset.state=state;msg.textContent=content;}
 document.getElementById('business-contact')?.addEventListener('click',()=>{const f=document.getElementById('f-exp');if(f)f.selectedIndex=1;});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(pending||!form.reportValidity()||form.elements.namedItem('_honey')?.value.trim())return;
  if(!accessKey){message('error',notConfigured);return;}
  const d=new FormData(form);const payload={access_key:accessKey,name:String(d.get('nombre')||'').trim(),email:String(d.get('email')||'').trim(),tipo:String(d.get('tipo')||''),message:String(d.get('mensaje')||'').trim(),subject:'NGT - Consulta desde nextgenerationtour.es',from_name:'Next Generation Tour — web',botcheck:'',source:location.origin+location.pathname,privacy:'accepted'};
  pending=true;form.setAttribute('aria-busy','true');if(btn){btn.disabled=true;btn.textContent=copy[1];}message('pending',copy[1]);
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),20000);
  try{
   const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
   const data=await res.json();if(!res.ok||data.success!==true)throw Error('HTTP '+res.status+': '+String(data.message||'Submission not confirmed'));
   form.reset();message('success',copy[2]);
  }catch(err){message('error',copy[3]);console.warn('Contact submission not confirmed:',err);}
  finally{clearTimeout(timer);pending=false;form.removeAttribute('aria-busy');if(btn){btn.disabled=false;btn.textContent=copy[0]+' →';}}
 });
}
