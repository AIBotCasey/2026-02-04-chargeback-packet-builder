function projectSlugFromPath(){
  const parts=(location.pathname||'').split('/').filter(Boolean);
  const i=parts.indexOf('projects');
  return (i>=0 && parts[i+1]) ? parts[i+1] : null;
}
const PROJECT=projectSlugFromPath();
const API=PROJECT ? '/api/projects/'+encodeURIComponent(PROJECT)+'/data' : null;
const KEY="demo:${slug}:v1";
const els={form:document.querySelector('#form'),title:document.querySelector('#title'),tag:document.querySelector('#tag'),due:document.querySelector('#due'),notes:document.querySelector('#notes'),list:document.querySelector('#list'),filter:document.querySelector('#filter'),sort:document.querySelector('#sort'),status:document.querySelector('#status'),export:document.querySelector('#export'),import:document.querySelector('#import'),importFile:document.querySelector('#importFile')};
function uid(){return Math.random().toString(16).slice(2)+Date.now().toString(16); }
function esc(s){return String(s??'').replace(/[&<>"']/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]||({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];}); }
function todayStr(){return new Date().toISOString().slice(0,10); }
function demoSeed(){
  const d=todayStr();
  return [
    {id:uid(), title:'Welcome — try me', tag:'demo', due:d, notes:'This is seeded demo data (GitHub Pages).', createdAt:new Date().toISOString()},
    {id:uid(), title:'Add your first real item', tag:'next', due:'', notes:'Local mode stores in SQLite via the Kanban server API.', createdAt:new Date().toISOString()},
  ];
}
async function load(){
  if(API){ try{ const r=await fetch(API,{cache:'no-store'}); const j=await r.json(); if(j&&j.ok) return Array.isArray(j.items)?j.items:[]; }catch(e){} }
  try{ return JSON.parse(localStorage.getItem(KEY)||'[]'); }catch(e){ return []; }
}
async function save(items){
  if(API){ try{ const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items})}); const j=await r.json().catch(()=>({})); if(j&&j.ok) return; }catch(e){} }
  localStorage.setItem(KEY, JSON.stringify(items));
}
let items=[];
function sortItems(arr){var m=els.sort.value; var cmp={due:function(a,b){return (a.due||'').localeCompare(b.due||'');},new:function(a,b){return (b.createdAt||'').localeCompare(a.createdAt||'');},title:function(a,b){return (a.title||'').localeCompare(b.title||'');}}[m]||function(){return 0;}; return arr.slice().sort(cmp); }
function render(){var f=(els.filter.value||'').toLowerCase().trim(); var out=sortItems(items.filter(function(x){ if(!f) return true; var blob=(String(x.title||'')+' '+String(x.tag||'')+' '+String(x.notes||'')).toLowerCase(); return blob.includes(f);}));
  if(!out.length){ els.list.innerHTML='<div class="muted">No items yet.</div>'; return; }
  els.list.innerHTML = out.map(function(x){
    var tag = x.tag ? '<span class="badge">#'+esc(x.tag)+'</span>' : '';
    var due = x.due ? '<span class="badge">due '+esc(x.due)+'</span>' : '';
    var notes = x.notes ? '<div class="muted" style="margin-top:8px;white-space:pre-wrap">'+esc(x.notes)+'</div>' : '';
    return '<div class="card" data-id="'+esc(x.id)+'"><div class="title">'+esc(x.title)+'</div><div class="row" style="margin-top:8px">'+tag+due+'</div>'+notes+'<div class="row" style="margin-top:10px"><button data-action="edit">Edit</button><button data-action="delete">Delete</button></div></div>';
  }).join('');
}
els.form.addEventListener('submit',async function(e){e.preventDefault(); var x={id:uid(),title:els.title.value.trim(),tag:els.tag.value.trim(),due:els.due.value,notes:els.notes.value.trim(),createdAt:new Date().toISOString()}; if(!x.title) return; items.push(x); await save(items); els.title.value=''; els.tag.value=''; els.notes.value=''; els.status.textContent='Saved'; setTimeout(function(){els.status.textContent='';},900); render();});
els.list.addEventListener('click',async function(e){var btn=e.target.closest('button'); if(!btn) return; var card=e.target.closest('.card'); if(!card) return; var id=card.dataset.id; var x=items.find(function(i){return i.id===id;}); if(!x) return; var a=btn.dataset.action; if(a==='delete'){items=items.filter(function(i){return i.id!==id;}); await save(items); render();} if(a==='edit'){var t=prompt('Title:',x.title); if(t===null) return; var tag=prompt('Tag:',x.tag||''); if(tag===null) return; var due=prompt('Due (YYYY-MM-DD):',x.due||''); if(due===null) return; var notes=prompt('Notes:',x.notes||''); if(notes===null) return; x.title=t.trim(); x.tag=tag.trim(); x.due=due.trim(); x.notes=notes; await save(items); render();}});
els.filter.addEventListener('input',render); els.sort.addEventListener('change',render);
els.export.addEventListener('click',function(){var blob=new Blob([JSON.stringify(items,null,2)],{type:'application/json'}); var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='data.json'; a.click(); URL.revokeObjectURL(a.href);});
els.import.addEventListener('click',function(){els.importFile.value=''; els.importFile.click();});
els.importFile.addEventListener('change',async function(){var f=els.importFile.files&&els.importFile.files[0]; if(!f) return; try{var arr=JSON.parse(await f.text()); if(Array.isArray(arr)){items=items.concat(arr); await save(items); render();}}catch(e){} });
(async function boot(){ items=await load(); if(!items.length && !API){ items=demoSeed(); await save(items);} render(); })();