
const $=s=>document.querySelector(s),pages={metrics:'Resumen',live:'En vivo',performance:'Rendimiento',memory:'Memoria',cpu:'CPU',gpu:'GPU',network:'Red',energy:'Energía',stability:'Estabilidad',benchmarks:'Pruebas',compare:'Comparar',history:'Historial',versions:'Versiones',reports:'Informes',methodology:'Metodología'},p=location.pathname.split('/').filter(Boolean).pop(),lab=p==='benchmarks'||p==='compare',base='/aero-web/metrics/',api='https://aero-metrics-tylerpro09.onrender.com/api/v1/',fmt=x=>Number.isFinite(x)?x.toLocaleString('es-EC',{maximumFractionDigits:3}):'—',escapeText=x=>String(x??'—').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
$('nav').innerHTML=Object.entries(pages).map(([k,v])=>'<a class="'+(k===p?'on':'')+'" href="'+base+(k==='metrics'?'':k+'/')+'">'+v+'</a>').join('');
$('h1').textContent=pages[p]||'Resumen';$('#source').textContent=lab?'ENSAYOS CONTROLADOS · LABORATORIO':'AERO · PARTICIPACIÓN VOLUNTARIA';
let rows=[],visible=[],units={},last='',fields=[];
function select(id,values,any){let el=$(id),v=el.value;el.replaceChildren();if(any)el.add(new Option('Todos',''));for(let a of [...new Set(values)])el.add(new Option(a,a));if(v&&values.map(String).includes(v))el.value=v}
function render(){
let m=$('#metric').value,t=$('#tabs').value,v=$('#version').value,a=$('#after').value,b=$('#before').value;
visible=rows.filter(x=>(!m||m===x.metric)&&(!v||x.version===v)&&(!t||String(x.tabs)===t)&&(!a||x.date>=a)&&(!b||x.date<=b)).sort((x,y)=>String(y.date).localeCompare(String(x.date)));
let r=visible[0],card=(k,x)=>'<article><small>'+k+'</small><strong>'+escapeText(x)+'</strong></article>';
$('#stats').innerHTML=r?card(lab?'Navegador':'Fecha UTC',lab?r.browser:r.date)+card('Versión · Pestañas',r.version+' · '+(r.tabs||'Instalación'))+card('Mediana',fmt(r.median)+' '+(r.unit||units[m]||''))+card(lab?'Repeticiones':'IDs temporales',r.n):'';
let chart=visible.filter(x=>r&&x.version===r.version&&x.tabs===r.tabs&&x.method===r.method&&x.unit===r.unit).slice(0,30).reverse(),max=Math.max(0,...chart.map(x=>x.median));
$('#plot').innerHTML=!r?'<b>Sin muestras publicables</b><p>Las métricas ausentes se dejan sin valor. Consulta las pruebas de laboratorio para ver mediciones disponibles.</p>':'<b>Mediana · '+escapeText(r.metric)+' · '+escapeText(r.method||r.date)+'</b><svg viewBox="0 0 700 218">'+chart.map((x,i)=>{let w=680/chart.length,h=max>0?155*Math.max(0,x.median)/max:0;return '<rect rx="4" fill="#2563eb" x="'+(10+(i+.13)*w)+'" y="'+(180-h)+'" width="'+w*.74+'" height="'+h+'"><title>'+escapeText(x.browser||x.date)+' · '+fmt(x.median)+'</title></rect><text font-size="11" text-anchor="middle" x="'+(10+(i+.5)*w)+'" y="201">'+(chart.length<9?escapeText(x.browser||x.date):'')+'</text>'}).join('')+'</svg>';
fields=lab?['browser','version','method','metric','tabs','unit','n','mean','median','sd']:['date','version','metric','tabs','n','mean','median','sd','iqr','p05','p95','p99'];
$('#results').innerHTML=r?'<table><tr>'+fields.map(k=>'<th>'+k+'</th>').join('')+'</tr>'+visible.map(x=>'<tr>'+fields.map(k=>'<td>'+escapeText(typeof x[k]==='number'?fmt(x[k]):x[k])+'</td>').join('')+'</tr>').join('')+'</table>':'Sin filas para estos filtros.';
}
async function refresh(){
try{let res=await fetch(api+(lab?'benchmarks':'metrics/live'),{cache:'no-store',signal:AbortSignal.timeout(90000)});if(!res.ok)throw Error();let data=await res.json();if(data.source!==(lab?'controlled':'voluntary'))throw Error();
let group=['memory','cpu','gpu','network','energy','stability'].includes(p)?p+'.':'';
rows=data.rows.filter(x=>x.metric.startsWith(group));units={'cpu.total':'%','memory.private':'MiB','memory.resident':'MiB'};
select('#metric',rows.map(x=>x.metric).sort(),false);select('#version',rows.map(x=>x.version),true);select('#tabs',rows.map(x=>x.tabs).sort((a,b)=>a-b),true);
$('#status').textContent='API conectada · Consulta '+new Date().toLocaleString('es-EC')+(lab?' · Cantidades exactas. 0 = instalación, sin pestañas.':' · Grupos por límite superior. 501 = más de 500.');render()
}catch{$('#status').textContent='API sin conexión. '+(rows.length?'Se conserva la última consulta.':'No hay datos cargados.')}}refresh();setInterval(()=>{if(!document.hidden)refresh()},60000);
document.querySelectorAll('select,input').forEach(x=>x.onchange=render);
for(let ext of ['json','csv'])$('#'+ext).onclick=()=>{let a=document.createElement('a');a.download='aero-'+p+'.'+ext;a.href=URL.createObjectURL(new Blob([ext==='json'?JSON.stringify(visible,null,2):[fields.join(','),...visible.map(x=>fields.map(k=>JSON.stringify(x[k])).join(','))].join('\n')]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
