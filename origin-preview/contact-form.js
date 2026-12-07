// Native HTTPS POST avoids AJAX/CORS failures and supports provider verification.
// The provider, not the client, confirms delivery.
const form=document.getElementById('ngt-form'),msg=document.getElementById('form-confirm');
const lang=document.documentElement.lang.slice(0,2);
const copy={
 es:['Continúa en la pestaña de confirmación. Completa la verificación si se solicita.','Si el envío falla, escribe a NGT por correo.','Enviar por correo'],
 en:['Continue in the confirmation tab. Complete verification if requested.','If submission fails, email NGT directly.','Send by email'],
 de:['Fahre im Bestätigungs-Tab fort. Schließe die Prüfung ab, falls erforderlich.','Falls das Senden fehlschlägt, schreibe NGT direkt.','Per E-Mail senden'],
 fr:['Continuez dans l’onglet de confirmation. Terminez la vérification si nécessaire.','Si l’envoi échoue, écrivez directement à NGT.','Envoyer par e-mail']
}[lang]||['Continue in the confirmation tab.','If submission fails, email NGT directly.','Send by email'];
if(form){
 form.removeAttribute('onsubmit');form.method='POST';form.action='https://formsubmit.co/info@nextgenerationtour.es';form.target='_blank';form.setAttribute('rel','noopener');
 document.getElementById('business-contact')?.addEventListener('click',()=>{const field=document.getElementById('f-exp');if(field)field.selectedIndex=1;});
 form.addEventListener('submit',e=>{
  if(!form.reportValidity()||form.elements.namedItem('_honey')?.value.trim()){e.preventDefault();return;}
  const url=form.elements.namedItem('_url');if(url)url.value=location.origin+location.pathname;
  if(!msg)return;
  msg.hidden=false;msg.style.display='block';msg.dataset.state='pending';msg.textContent=copy[0]+' '+copy[1]+' ';
  const link=document.createElement('a'),data=new FormData(form);link.textContent=copy[2];link.href='mailto:info@nextgenerationtour.es?subject='+encodeURIComponent('NGT — '+(data.get('tipo')||'Consulta'))+'&body='+encodeURIComponent([data.get('nombre'),data.get('email'),data.get('mensaje')].filter(Boolean).join('\n\n'));msg.append(link);
 });
}
