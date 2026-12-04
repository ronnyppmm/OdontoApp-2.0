/* ═══ CÉDULA — completa el nombre del paciente (fichas locales → Worker propio → Datacil) ═══
   • La clave de Datacil vive solo en el Worker. El APP_TOKEN se pide una vez por sesión y queda SOLO en memoria
     (no va a localStorage, IndexedDB, respaldos ni a la nube).
   • La cédula solo sale del equipo después de validar el dígito, descartar fichas existentes y confirmar la autorización. */
const Cedula=(function(){
  'use strict';
  var URL_WORKER='https://odontoapp-cedula.ronnyppmm.workers.dev';
  var token='',busy=false;
  var $=function(id){return document.getElementById(id);};

  function isValid(c){
    if(!/^\d{10}$/.test(c))return false;
    var p=Number(c.slice(0,2));
    if(!((p>=1&&p<=24)||p===30)||Number(c.charAt(2))>5)return false;
    var s=0,i,n;
    for(i=0;i<9;i++){n=Number(c.charAt(i))*(i%2?1:2);s+=n>9?n-9:n;}
    return (10-(s%10))%10===Number(c.charAt(9));
  }
  function askToken(){
    var box=$('cedTokenBox');
    if(box){box.style.display='block';$('cedToken').focus();}
  }
  async function search(){
    var input=$('f_ced'),nom=$('f_name');
    if(!input||!nom||busy)return;
    var ced=input.value.trim();
    if(!isValid(ced)){alert('Cédula no válida. Revisa los 10 dígitos.');return;}
    var editing=!!document.querySelector('#modalContent [data-action="patients.saveEdit"]'),own=editing?Patients.current():null;
    var dup=Patients.all().find(function(p){return p!==own&&String(p.cedula||'').trim()===ced;});
    if(dup){alert('Ya existe una ficha con esta cédula: '+dup.name);return;}
    var field=$('cedToken');
    if(!token&&field&&field.value.trim())token=field.value.trim();
    if(!token){askToken();return;}
    if(!confirm('¿El paciente autoriza consultar su nombre con su número de cédula?'))return;
    busy=true;
    try{
      var r=await fetch(URL_WORKER+'/nombre/'+ced,{headers:{Authorization:'Bearer '+token},cache:'no-store'});
      if(r.status===401){token='';if(field)field.value='';askToken();alert('APP_TOKEN incorrecto.');return;}
      var d=await r.json();
      if(!r.ok||!d.nombre){alert((d.error||'Sin resultados')+(d.codigo?' (código '+d.codigo+')':''));return;}
      if(!nom.isConnected||input.value.trim()!==ced)return;   // se cerró o cambió el formulario mientras llegaba la respuesta
      if(!nom.value.trim()||confirm('¿Reemplazar el nombre actual por «'+d.nombre+'»?'))nom.value=String(d.nombre).slice(0,120);
      var box=$('cedTokenBox');if(box){box.style.display='none';field.value='';}
    }catch(e){
      alert('No se pudo consultar. Revisa tu conexión a internet.');
    }finally{busy=false;}
  }
  function key(c){if(c.event.key==='Enter'){c.event.preventDefault();search();}}
  function controls(){
    return '<button type="button" class="btn-sm" style="margin-top:6px" data-action="cedula.search">🔎 Buscar cédula</button>'+
      '<div id="cedTokenBox" style="display:none;margin-top:6px"><label>APP_TOKEN (luego pulsa Buscar)</label><input id="cedToken" type="password" autocomplete="off" data-on-keydown="cedula.key"></div>';
  }
  App.actions({'cedula.search':function(){search();},'cedula.key':key});
  return {isValid:isValid,search:search,controls:controls};
})();
