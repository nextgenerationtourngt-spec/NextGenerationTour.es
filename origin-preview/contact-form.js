// Static hosting: prepare a message without sending private data to a broken form service.
const form=document.getElementById('ngt-form'),msg=document.getElementById('form-confirm');
const lang=document.documentElement.lang.slice(0,2);
const copy={
es:['Enviar por correo','Enviar por WhatsApp','Tu consulta está preparada. Pulsa Enviar en tu aplicación de correo o utiliza WhatsApp.','Nombre','Correo','Tipo de consulta','Mensaje'],
en:['Send by email','Send via WhatsApp','Your enquiry is ready. Press Send in your email app or use WhatsApp.','Name','Email','Enquiry type','Message'],
de:['Per E-Mail senden','Per WhatsApp senden','Deine Anfrage ist vorbereitet. Sende sie in deiner E-Mail-App oder per WhatsApp.','Name','E-Mail','Anfrageart','Nachricht'],
fr:['Envoyer par e-mail','Envoyer via WhatsApp','Votre demande est prête. Envoyez-la depuis votre application de messagerie ou WhatsApp.','Nom','E-mail','Type de demande','Message']
}[lang]||['Send by email','Send via WhatsApp','Your enquiry is ready. Send it using your email app or WhatsApp.','Name','Email','Type','Message'];
if(form){
form.removeAttribute('onsubmit');form.removeAttribute('target');form.removeAttribute('rel');form.action='mailto:info@nextgenerationtour.es';
const btn=form.querySelector('button[type="submit"]');if(btn)btn.textContent=copy[0]+' →';
const wa=document.createElement('button');wa.type='button';wa.className='ngt-wa-submit';wa.textContent=copy[1]+' ↗';btn?.after(wa);
document.getElementById('business-contact')?.addEventListener('click',()=>{const f=document.getElementById('f-exp');if(f)f.selectedIndex=1;});
function links(){if(!form.reportValidity()||form.elements.namedItem('_honey')?.value.trim())return null;const d=new FormData(form);const body=['NGT — '+copy[2].split('.')[0],copy[3]+': '+d.get('nombre'),copy[4]+': '+d.get('email'),copy[5]+': '+d.get('tipo'),copy[6]+': '+(d.get('mensaje')||'')].slice(1).join('\n\n');const email='mailto:info@nextgenerationtour.es?subject='+encodeURIComponent('NGT — '+d.get('tipo'))+'&body='+encodeURIComponent(body);const whatsapp='https://wa.me/34677164668?text='+encodeURIComponent(body);if(msg){msg.hidden=false;msg.style.display='block';msg.dataset.state='pending';msg.textContent=copy[2]+' ';for(const [label,href] of [[copy[0],email],[copy[1],whatsapp]]){const a=document.createElement('a');a.href=href;a.textContent=label;a.style.marginRight='12px';if(href.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}msg.append(a);}}return {email,whatsapp};}
form.addEventListener('submit',e=>{e.preventDefault();const l=links();if(l)location.href=l.email;});
wa.addEventListener('click',()=>{const l=links();if(l)window.open(l.whatsapp,'_blank','noopener,noreferrer');});
}
