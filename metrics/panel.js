
const $=s=>document.querySelector(s),pages={metrics:'Resumen',live:'En vivo',performance:'Rendimiento',memory:'Memoria',cpu:'CPU',gpu:'GPU',network:'Red',energy:'Energía',stability:'Estabilidad',benchmarks:'Pruebas',compare:'Comparar',history:'Historial',versions:'Versiones',reports:'Informes',methodology:'Metodología'},p=location.pathname.split('/').filter(Boolean).pop(),lab=p==='benchmarks'||p==='compare',base='/aero-web/metrics/',api='https://aero-metrics-tylerpro09.onrender.com/api/v1/',fmt=x=>Number.isFinite(x)?x.toLocaleString('es-EC',{maximumFractionDigits:3}):'—',escapeText=x=>String(x??'—').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
$('nav').innerHTML=Object.entries(pages).map(([k,v])=>'<a class="'+(k===p?'on':'')+'" href="'+base+(k==='metrics'?'':k+'/')+'">'+v+'</a>').join('');
$('h1').textContent=pages[p]||'Resumen';$('#source').textContent=lab?'ENSAYOS CONTROLADOS · LABORATORIO':'AERO · PARTICIPACIÓN VOLUNTARIA';
let rows=[],visible=[],units={},last='',fields=[];
function select(id,values,any){let el=$(id),v=el.value;el.replaceChildren();if(any)el.add(new Option('Todos',''));for(let a of [...new Set(values)])el.add(new Option(a,a));if(v&&values.map(String).includes(v))el.value=v}
const extra=document.createElement('section');
if(lab){
 $('#after').parentNode.hidden=true;$('#before').parentNode.hidden=true;
 extra.innerHTML='<b>Comparador · hasta 10 navegadores</b><div id="choices"></div><div class="tools"><label>Protocolo<select id="protocol"></select></label><label>Estadístico<select id="stat"><option value="median">Mediana</option><option value="mean">Media</option><option value="sd">Desviación estándar</option></select></label><label>Gráfico<select id="kind"><option>Barras</option><option>Tabla</option></select></label></div><p>Se muestran solo combinaciones exactas. La instalación se mide por separado de la navegación. Aero requiere WebView2, que se contabiliza como dependencia compartida.</p>';
 $('#stats').before(extra);
}
const byChannel=document.createElement('section');
if(!lab && ['metrics','versions','stability','performance'].includes(p))$('#stats').after(byChannel);
function compareChannels(data){
 if(!byChannel.isConnected)return;
 const series=data.filter(x=>/\+(stable|beta|dev|canary)$/.test(x.version));
 const metric=$('#metric').value||'update.participant';
 const tabs=$('#tabs').value,after=$('#after').value,before=$('#before').value;
 const eligible=series.filter(x=>x.metric===metric&&(!tabs||String(x.tabs)===tabs)&&(!after||x.date>=after)&&(!before||x.date<=before));
 const ref=eligible.sort((a,b)=>b.date.localeCompare(a.date)||a.tabs-b.tabs)[0];
 let html='<h2>Comparar canales</h2>';
 if(!ref){byChannel.innerHTML=html+'<p>Sin grupos suficientes para esta métrica. Se requieren 10 muestras por versión, día y grupo de pestañas.</p>';return}
 html+='<p>'+escapeText(metric)+' · '+escapeText(ref.date)+' UTC · '+ref.tabs+' pestañas · participación voluntaria</p><table><tr><th>Canal</th><th>Versión</th><th>Muestras</th><th>Media</th><th>P95</th></tr>';
 for(const k of ['stable','beta','dev','canary']){
  const matches=eligible.filter(x=>x.tabs===ref.tabs&&x.date===ref.date&&x.version.endsWith('+'+k));
  if(!matches.length)html+='<tr><td>'+k+'</td><td colspan="4">Sin datos</td></tr>';
  for(const r of matches)html+='<tr><td>'+k+'</td><td>'+escapeText(r.version.split('+')[0])+'</td><td>'+fmt(r.n)+'</td><td>'+fmt(r.mean)+'</td><td>'+fmt(r.p95)+'</td></tr>';
 }
 byChannel.innerHTML=html+'</table>';
}
function saveGraph(){
 const svg=$('#plot svg');if(!svg)return;let link=document.createElement('a');
 let xml=new XMLSerializer().serializeToString(svg);
 link.href=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));link.download='aero.svg';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
let exportSvg=document.createElement('button');exportSvg.textContent='SVG';exportSvg.onclick=saveGraph;$('#csv').after(exportSvg);
function render(){
if(!lab)compareChannels(rows);
const stat=lab?$('#stat').value:'median',selected=lab?[...document.querySelectorAll('#choices input:checked')].map(x=>x.value):[];
let m=$('#metric').value,t=$('#tabs').value,v=$('#version').value,a=$('#after').value,b=$('#before').value;
visible=rows.filter(x=>(!lab||(selected.includes(x.browser)&&x.method===$('#protocol').value))&&(!m||m===x.metric)&&(!v||x.version===v)&&(!t||String(x.tabs)===t)&&(!a||!x.date||x.date>=a)&&(!b||!x.date||x.date<=b)).sort((x,y)=>String(y.date).localeCompare(String(x.date)));
let r=visible[0],card=(k,x)=>'<article><small>'+k+'</small><strong>'+escapeText(x)+'</strong></article>';
$('#stats').innerHTML=r?card(lab?'Navegador':'Fecha UTC',lab?r.browser:r.date)+card('Versión · Pestañas',r.version+' · '+(r.tabs||'Instalación'))+card(lab?$('#stat').selectedOptions[0].text:'Mediana',fmt(r[stat])+' '+(r.unit||units[m]||''))+card(lab?'Repeticiones':'IDs temporales',r.n):'';
let chart=visible.filter(x=>r&&(lab||x.version===r.version)&&x.tabs===r.tabs&&x.method===r.method&&x.unit===r.unit).slice(0,30).reverse(),max=Math.max(0,...chart.map(x=>x[stat]));
$('#plot').innerHTML=!r?'<b>Sin muestras publicables</b><p>Las métricas ausentes se dejan sin valor. Consulta las pruebas de laboratorio para ver mediciones disponibles.</p>':'<b>'+escapeText(lab?$('#stat').selectedOptions[0].text:'Mediana')+' · '+escapeText(r.metric)+' · '+escapeText(r.method||r.date)+'</b><svg viewBox="0 0 700 218">'+chart.map((x,i)=>{let w=680/chart.length,h=max>0?155*Math.max(0,x[stat])/max:0;return '<rect rx="4" fill="#2563eb" x="'+(10+(i+.13)*w)+'" y="'+(180-h)+'" width="'+w*.74+'" height="'+h+'"><title>'+escapeText(x.browser||x.date)+' · '+fmt(x[stat])+'</title></rect><text font-size="11" text-anchor="middle" x="'+(10+(i+.5)*w)+'" y="201">'+(chart.length<9?escapeText(x.browser||x.date):'')+'</text>'}).join('')+'</svg>';
if(lab&&r&&$('#kind').selectedIndex===1)$('#plot').innerHTML='<b>'+visible.length+' series seleccionadas</b>';
fields=lab?['browser','version','method','metric','tabs','unit','n','mean','median','sd']:['date','version','metric','tabs','n','mean','median','sd','iqr','p05','p95','p99'];
$('#results').innerHTML=r?'<table><tr>'+fields.map(k=>'<th>'+k+'</th>').join('')+'</tr>'+visible.map(x=>'<tr>'+fields.map(k=>'<td>'+escapeText(typeof x[k]==='number'?fmt(x[k]):x[k])+'</td>').join('')+'</tr>').join('')+'</table>':'Sin filas para estos filtros.';
}
async function refresh(){
try{let res=await fetch(api+(lab?'benchmarks':'metrics/live'),{cache:'no-store',signal:AbortSignal.timeout(90000)});if(!res.ok)throw Error();let data=await res.json();if(data.source!==(lab?'controlled':'voluntary'))throw Error();
let group=['memory','cpu','gpu','network','energy','stability'].includes(p)?p+'.':'';
rows=data.rows.filter(x=>x.metric.startsWith(group));units={'update.duration':'ms','cpu.total':'%','memory.private':'MiB','memory.resident':'MiB'};
if(lab){
 select('#protocol',rows.map(x=>x.method),false);
 if(!$('#choices').children.length){
 for(let name of [...new Set(['Aero','Google Chrome','Microsoft Edge','Mozilla Firefox','Brave','Opera',...rows.map(x=>x.browser)])].slice(0,10)){
 let input=document.createElement('input'),label=document.createElement('label');input.type='checkbox';input.checked=true;input.value=name;input.onchange=render;input.style.display='inline';label.append(input,' '+name+'  ');$('#choices').append(label)
 }
 }
}
select('#metric',rows.map(x=>x.metric).sort(),false);select('#version',rows.map(x=>x.version),true);select('#tabs',rows.map(x=>x.tabs).sort((a,b)=>a-b),true);
if(lab&&!last){last='loaded';$('#metric').value='disk';$('#protocol').value='directory-v1'}$('#status').textContent='API conectada · Consulta '+new Date().toLocaleString('es-EC')+(lab?' · Cantidades exactas. 0 = instalación, sin pestañas.':' · Grupos por límite superior. 501 = más de 500.');render()
}catch{$('#status').textContent='API sin conexión. '+(rows.length?'Se conserva la última consulta.':'No hay datos cargados.')}}refresh();setInterval(()=>{if(!document.hidden)refresh()},60000);
document.querySelectorAll('select,input').forEach(x=>x.onchange=()=>{if(lab&&x.id==='metric'){let opt=rows.find(i=>i.metric===x.value);if(opt)$('#protocol').value=opt.method;}render()});
for(let ext of ['json','csv'])$('#'+ext).onclick=()=>{let a=document.createElement('a');a.download='aero-'+p+'.'+ext;a.href=URL.createObjectURL(new Blob([ext==='json'?JSON.stringify(visible,null,2):[fields.join(','),...visible.map(x=>fields.map(k=>JSON.stringify(x[k])).join(','))].join('\n')]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
